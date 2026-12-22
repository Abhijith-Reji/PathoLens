using PathoLens.Data;
using PathoLens.Data.Models;
using PathoLens.Models.Patient;
using PathoLens.Services;
using System;
using System.Collections.Generic;
using System.Configuration;
using System.IO;
using System.Linq;
using System.Web.Http;

namespace PathoLens.Controllers
{
    [Authorize]
    [RoutePrefix("api/patients")]
    public class PatientsController : ApiController
    {
        private readonly PathoLensDbContext _dbContext = new PathoLensDbContext();

        [HttpGet]
        [Route("")]
        public IHttpActionResult GetAll(string search = null)
        {
            var query = _dbContext.Patients.AsQueryable();
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim();
                query =  query.Where(p => p.MRN.Contains(term) || p.FullName.Contains(term));
            }

            var patients = query
                .OrderByDescending(p => p.CreatedAt)
                .Select(p => new PatientListItemDTO
                {
                    Id =  p.Id,
                    MRN = p.MRN,
                    FullName = p.FullName,
                    DateOfBirth = p.DateOfBirth,
                    Gender = p.Gender,
                    CreatedAt = p.CreatedAt,
                    SlideCount = p.Slides.Count
                })
                .ToList();

            return Ok(patients);
        }

        [HttpGet]
        [Route("{id:int}")]
        public IHttpActionResult GetById(int id)
        {
            var patient = _dbContext.Patients
                .Where(p => p.Id == id)
                .Select(p => new PatientDetailDTO
                {
                    Id= p.Id,
                    MRN= p.MRN,
                    FullName = p.FullName,
                    DateOfBirth = p.DateOfBirth,
                    Gender = p.Gender,
                    CreatedAt = p.CreatedAt,
                    Slides =  p.Slides
                        .OrderByDescending(s => s.UploadedAt)
                        .Select(s => new SlideSummaryDTO
                        {
                            Id = s.Id,
                            FileName =  s.FileName,
                            Format = s.Format,
                            Width =  s.Width,
                            Height =  s.Height,
                            UploadedAt =  s.UploadedAt
                        }).ToList()
                })
                .FirstOrDefault();

            if (patient ==  null)
                return NotFound();

            return Ok(patient);
        }

        [HttpPost]
        [Route("")]
        public IHttpActionResult Create([FromBody] PatientRequestsDTO request)
        {
            if (request ==null)
                return BadRequest("request body is required");

            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var mrn = request.MRN.Trim();
            if (_dbContext.Patients.Any(p => p.MRN == mrn))
                return Content(System.Net.HttpStatusCode.Conflict, new { message = "A patient with this MRN already exists." });
            var patient = new Patient
            {
                MRN =  mrn,
                FullName = request.FullName,
                DateOfBirth =  request.DateOfBirth,
                Gender = string.IsNullOrWhiteSpace(request.Gender) ? null : request.Gender.Trim(),
                CreatedAt =  DateTime.UtcNow
            };

            _dbContext.Patients.Add(patient);
            _dbContext.SaveChanges();

            var result = new PatientListItemDTO
            {
                Id = patient.Id,
                MRN = patient.MRN,
                FullName =  patient.FullName,
                DateOfBirth =  patient.DateOfBirth,
                Gender = patient.Gender,
                CreatedAt = patient.CreatedAt,
                SlideCount =  0
            };

            return Created($"api/patients/{patient.Id}", result);
        }

        [HttpPut]
        [Route("{id:int}")]
        public IHttpActionResult Update(int id, [FromBody] PatientRequestsDTO request)
        {
            if (request ==  null)
                return BadRequest("Request body is required");
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var patient = _dbContext.Patients.Find(id);
            if (patient == null)
                return NotFound();

            var mrn = request.MRN.Trim();
            if (_dbContext.Patients.Any(p => p.MRN == mrn && p.Id != id))
                return Content(System.Net.HttpStatusCode.Conflict, new { message = "Another patient already uses this MRN." });

            patient.MRN =  mrn;
            patient.FullName =  request.FullName.Trim();
            patient.DateOfBirth =  request.DateOfBirth;
            patient.Gender =  string.IsNullOrWhiteSpace(request.Gender) ? null : request.Gender;
            _dbContext.SaveChanges();

            return Ok(new PatientListItemDTO
            {
                Id =  patient.Id,
                MRN =  patient.MRN,
                FullName =  patient.FullName,
                DateOfBirth = patient.DateOfBirth,
                Gender = patient.Gender,
                CreatedAt = patient.CreatedAt,
                SlideCount =  _dbContext.Slides.Count(s => s.PatientId == patient.Id)
            });
        }

        [HttpDelete]
        [Route("{id:int}")]
        public IHttpActionResult Delete(int id)
        {
            var patient = _dbContext.Patients.Find(id);

            if (patient == null)
                return NotFound();

            var slidesToDelete = _dbContext.Slides
                .Where(s => s.PatientId == id)
                .ToList();

            var storageRoot = GetStorageRoot() + Path.DirectorySeparatorChar;
            var filesToDelete = new List<string>();

            foreach(var slide in slidesToDelete)
            {
                OpenSlideTileService.Evict(slide.Id);
                if(!string.IsNullOrWhiteSpace(slide.FilePath) 
                    && Path.GetFullPath(slide.FilePath).StartsWith(storageRoot, StringComparison.OrdinalIgnoreCase))
                {
                    filesToDelete.Add(slide.FilePath);
                }
            }

            _dbContext.Slides.RemoveRange(slidesToDelete);
            _dbContext.Patients.Remove(patient);
            _dbContext.SaveChanges();

            foreach (var filePath in filesToDelete)
            {
                if (File.Exists(filePath))
                    File.Delete(filePath);
            }

            return Ok(new { message = " Patient and linked slides deleted." });
        }

        private string GetStorageRoot()
        {
            var configured = ConfigurationManager.AppSettings["SlideStoragePath"];
            if (string.IsNullOrWhiteSpace(configured))
                configured = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "storage");

            var fullPath = Path.GetFullPath(configured);
            Directory.CreateDirectory(fullPath);
            return fullPath;
        }

    }


}