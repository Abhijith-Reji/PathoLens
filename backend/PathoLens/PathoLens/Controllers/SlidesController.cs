using PathoLens.Data;
using PathoLens.Data.Models;
using PathoLens.Models.Slides;
using PathoLens.Services;
using System;
using System.Configuration;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Http;

namespace PathoLens.Controllers
{
    [Authorize]
    [RoutePrefix("api")]
    public class SlidesController : ApiController
    {
        private readonly PathoLensDbContext _db = new PathoLensDbContext();

        /// <summary>
        /// Gets the absolute path to the slide storage directory, creating the directory if it does not exist.
        /// Uses the configured <c>SlideStoragePath</c> application setting, or a <c>storage</c> directory
        /// under the application base directory when no path is configured.
        /// </summary>
        /// <returns>The absolute path to the slide storage directory.</returns>
        private string GetStorageRoot()
        {
            var configured = ConfigurationManager.AppSettings["SlideStoragePath"];
            if (string.IsNullOrWhiteSpace(configured))
                configured = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "storage");

            var fullPath = Path.GetFullPath(configured);
            Directory.CreateDirectory(fullPath);
            return fullPath;
        }

        /// <summary>
        /// Imports a local whole-slide image for the specified patient, optionally copies it
        /// to the configured slide storage location, probes its metadata, and creates a slide record.
        /// </summary>
        /// <param name="patientId">The identifier of the patient associated with the slide.</param>
        /// <param name="req">The request containing the source file path and storage options.</param>
        /// <returns>
        /// The created slide details, or an error response when the patient, source file,
        /// or slide format is invalid.
        /// </returns>
        [HttpPost]
        [Route("patients/{patientId:int}/slides/import")]
        public IHttpActionResult ImportLocal(int patientId, [FromBody] ImportLocalSlideRequestDto req)
        {
            if (req == null || !ModelState.IsValid)
                return BadRequest("A valid sourceFilePath is required.");

            if (_db.Patients.Find(patientId) == null)
                return NotFound();

            var sourcePath = req.SourceFilePath.Trim();
            if (!File.Exists(sourcePath))
                return BadRequest("Source slide file does not exist on disk.");

            var ext = Path.GetExtension(sourcePath);
            if (!OpenSlideTileService.SupportedExtensions.Contains(ext))
                return BadRequest($"Unsupported slide format: {ext}");

            var storageRoot = GetStorageRoot();
            var originalName = Path.GetFileName(sourcePath);
            var storedPath = req.CopyToStorage
                ? Path.Combine(storageRoot, $"{Guid.NewGuid():N}{ext}")
                : Path.GetFullPath(sourcePath);

            try
            {
                if (req.CopyToStorage)
                    File.Copy(sourcePath, storedPath, overwrite: false);

                var info = OpenSlideTileService.ProbeSlide(storedPath);

                var slide = new Slide
                {
                    PatientId = patientId,
                    FileName = originalName,
                    FilePath = storedPath,
                    Format = ext.ToLowerInvariant(),
                    Width = info.Width,
                    Height = info.Height,
                    UploadedAt = DateTime.UtcNow
                };

                _db.Slides.Add(slide);
                _db.SaveChanges();

                return Created($"api/slides/{slide.Id}", new SlideDetailDto
                {
                    Id = slide.Id,
                    PatientId = slide.PatientId,
                    FileName = slide.FileName,
                    Format = slide.Format,
                    Width = slide.Width,
                    Height = slide.Height,
                    LevelCount = info.LevelCount,
                    TileSize = OpenSlideTileService.DefaultTileSize,
                    UploadedAt = slide.UploadedAt
                });
            }
            catch (Exception ex)
            {
                if (req.CopyToStorage && File.Exists(storedPath))
                    File.Delete(storedPath);

                return BadRequest($"OpenSlide could not open this file: {ex.Message}");
            }
        }

        /// <summary>
        /// Uploads a whole-slide image for the specified patient, stores it, probes its metadata,
        /// and creates a slide record.
        /// </summary>
        /// <param name="patientId">The identifier of the patient associated with the slide.</param>
        /// <returns>
        /// The created slide details, or an error response if the patient, upload, or slide format is invalid.
        /// </returns>
        [HttpPost]
        [Route("patients/{patientId:int}/slides/upload")]
        public async Task<IHttpActionResult> Upload(int patientId)
        {
            if (_db.Patients.Find(patientId) == null)
                return NotFound();

            if (!Request.Content.IsMimeMultipartContent())
                return StatusCode(HttpStatusCode.UnsupportedMediaType);

            var storageRoot = GetStorageRoot();
            var provider = new MultipartFormDataStreamProvider(storageRoot);
            string tempFilePath = null;
            string finalPath = null;

            try
            {
                await Request.Content.ReadAsMultipartAsync(provider);
                if (provider.FileData.Count == 0)
                    return BadRequest("No slide file was uploaded.");

                var fileData = provider.FileData[0];
                tempFilePath = fileData.LocalFileName;

                var originalName = Path.GetFileName(
                    fileData.Headers.ContentDisposition.FileName?.Trim('"') ?? "slide.svs");
                var ext = Path.GetExtension(originalName);

                if (!OpenSlideTileService.SupportedExtensions.Contains(ext))
                    return BadRequest($"Unsupported slide format: {ext}");

                finalPath = Path.Combine(storageRoot, $"{Guid.NewGuid():N}{ext}");
                File.Move(tempFilePath, finalPath);
                tempFilePath = null;

                var info = OpenSlideTileService.ProbeSlide(finalPath);

                var slide = new Slide
                {
                    PatientId = patientId,
                    FileName = originalName,
                    FilePath = finalPath,
                    Format = ext.ToLowerInvariant(),
                    Width = info.Width,
                    Height = info.Height,
                    UploadedAt = DateTime.UtcNow
                };

                _db.Slides.Add(slide);
                _db.SaveChanges();

                return Created($"api/slides/{slide.Id}", new SlideDetailDto
                {
                    Id = slide.Id,
                    PatientId = slide.PatientId,
                    FileName = slide.FileName,
                    Format = slide.Format,
                    Width = slide.Width,
                    Height = slide.Height,
                    LevelCount = info.LevelCount,
                    TileSize = OpenSlideTileService.DefaultTileSize,
                    UploadedAt = slide.UploadedAt
                });
            }
            catch (Exception ex)
            {
                if (tempFilePath != null && File.Exists(tempFilePath))
                    File.Delete(tempFilePath);
                if (finalPath != null && File.Exists(finalPath))
                    File.Delete(finalPath);

                return BadRequest($"Slide upload failed: {ex.Message}");
            }
        }

        /// <summary>
        /// Retrieves metadata for a slide.
        /// </summary>
        /// <param name="id">The identifier of the slide.</param>
        /// <returns>The slide metadata, or a not-found response if the slide or its file is missing.</returns>
        [HttpGet]
        [Route("slides/{id:int}")]
        public IHttpActionResult GetMetadata(int id)
        {
            var slide = _db.Slides.Find(id);
            if (slide == null) return NotFound();
            if (!File.Exists(slide.FilePath))
                return Content(HttpStatusCode.NotFound, new { message = "Slide file missing on disk." });

            var dzi = OpenSlideTileService.BuildDziMetadata(slide.Id, slide.FilePath);
            return Ok(new SlideDetailDto
            {
                Id = slide.Id,
                PatientId = slide.PatientId,
                FileName = slide.FileName,
                Format = slide.Format,
                Width = slide.Width,
                Height = slide.Height,
                LevelCount = dzi.OpenSlideLevels,
                TileSize = dzi.TileSize,
                MppX =  dzi.MppX,
                MppY = dzi.MppY,
                ObjectivePower = dzi.ObjectivePower,
                UploadedAt = slide.UploadedAt,
            });
        }

        /// <summary>
        /// Retrieves Deep Zoom Image metadata for a slide.
        /// </summary>
        /// <param name="id">The identifier of the slide.</param>
        /// <returns>The slide's DZI metadata, or a not-found response if the slide or its file is missing.</returns>
        [HttpGet]
        [Route("slides/{id:int}/dzi")]
        public IHttpActionResult GetDzi(int id)
        {
            var slide = _db.Slides.Find(id);
            if (slide == null) return NotFound();
            if (!File.Exists(slide.FilePath)) return NotFound();

            return Ok(OpenSlideTileService.BuildDziMetadata(slide.Id, slide.FilePath));
        }

        /// <summary>
        /// Retrieves a JPEG tile from a slide at the specified pyramid level and tile coordinates.
        /// </summary>
        /// <param name="id">The identifier of the slide.</param>
        /// <param name="level">The pyramid level of the requested tile.</param>
        /// <param name="col">The column index of the requested tile.</param>
        /// <param name="row">The row index of the requested tile.</param>
        /// <returns>The JPEG tile, or a not-found response if the slide, file, or tile is unavailable.</returns>
        [HttpGet]
        [Route("slides/{id:int}/tiles/{level:int}/{col:int}/{row:int}")]
        public HttpResponseMessage GetTile(int id, int level, int col, int row, CancellationToken token)
        {
            if (token.IsCancellationRequested)
                return Request.CreateResponse((HttpStatusCode)449);

            var slide = _db.Slides.Find(id);
            if (slide == null || !File.Exists(slide.FilePath))
                return Request.CreateResponse(HttpStatusCode.NotFound);

            if (token.IsCancellationRequested)
                return Request.CreateResponse((HttpStatusCode)449);

            var bytes = OpenSlideTileService.GetOrRenderJpeg(
                id, slide.FileName, $"tile:{level}:{col}:{row}",
                () => OpenSlideTileService.RenderTileJpeg(
                    id, slide.FileName, level, col, row));

            if (bytes == null)
                return Request.CreateResponse(HttpStatusCode.NotFound);

            var response = new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new ByteArrayContent(bytes)
            };
            response.Content.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
            response.Headers.CacheControl = new CacheControlHeaderValue
            {
                Private = true,
                MaxAge = TimeSpan.FromHours(1)
            };
            response.Headers.Vary.Add("Origin");
            return response;
        }

        /// <summary>
        /// Retrieves a JPEG thumbnail for a slide.
        /// </summary>
        /// <param name="id">The identifier of the slide.</param>
        /// <returns>The slide thumbnail, or a not-found response if the slide or its file is missing.</returns>
        [HttpGet]
        [Route("slides/{id:int}/thumbnail")]
        public HttpResponseMessage GetThumbnail(int id)
        {
            var slide = _db.Slides.Find(id);
            if (slide == null || !File.Exists(slide.FilePath))
                return Request.CreateResponse(HttpStatusCode.NotFound);

            var bytes = OpenSlideTileService.GetOrRenderJpeg(
                id,slide.FilePath,"thumbnail",
                ()=> OpenSlideTileService.RenderThumbnailJpeg(id,slide.FilePath));

            var response = new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new ByteArrayContent(bytes)
            };
            response.Content.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
            return response;
        }

        /// <summary>
        /// Deletes a slide record and removes its file if it is managed in the configured storage location.
        /// </summary>
        /// <param name="id">The identifier of the slide to delete.</param>
        /// <returns>A confirmation response, or a not-found response if the slide does not exist.</returns>
        [HttpDelete]
        [Route("slides/{id:int}")]
        public IHttpActionResult Delete(int id)
        {
            var slide = _db.Slides.Find(id);
            if (slide == null) return NotFound();

            var filePath = slide.FilePath;
            OpenSlideTileService.Evict(id);

            _db.Slides.Remove(slide);
            _db.SaveChanges();

            // Only remove files managed inside SlideStoragePath
            var storageRoot = GetStorageRoot() + Path.DirectorySeparatorChar;
            if (!string.IsNullOrWhiteSpace(filePath) &&
                Path.GetFullPath(filePath).StartsWith(storageRoot, StringComparison.OrdinalIgnoreCase) &&
                File.Exists(filePath))
            {
                File.Delete(filePath);
            }

            return Ok(new { message = "Slide deleted." });
        }

        /// <summary>
        /// Lists all slides linked to the specified patient.
        /// </summary>
        [HttpGet]
        [Route("patients/{patientId:int}/slides")]
        public IHttpActionResult GetSlidesForPatient(int patientId)
        {
            if (_db.Patients.Find(patientId) == null)
                return NotFound();

            var defaultTileSize = OpenSlideTileService.DefaultTileSize;

            var slides = _db.Slides
                .Where(s => s.PatientId == patientId)
                .OrderByDescending(s => s.UploadedAt)
                .Select(s => new SlideDetailDto
                {
                    Id = s.Id,
                    PatientId = s.PatientId,
                    FileName = s.FileName,
                    Format = s.Format,
                    Width = s.Width,
                    Height = s.Height,
                    TileSize = defaultTileSize,
                    UploadedAt = s.UploadedAt
                })
                .ToList();

            return Ok(slides);
        }

        /// <summary>
        /// Releases the resources used by the controller.
        /// </summary>
        /// <param name="disposing">
        /// <see langword="true"/> to dispose managed resources; otherwise, <see langword="false"/>.
        /// </param>
        protected override void Dispose(bool disposing)
        {
            if (disposing) _db.Dispose();
            base.Dispose(disposing);
        }
    }
}
