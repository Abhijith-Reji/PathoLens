using OpenSlideSharp;
using PathoLens.Models.Slides;
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Web;
using System.Web.Caching;

namespace PathoLens.Services
{
    public static class OpenSlideTileService
    {
        //Member variables
        public const int DefaultTileSize = 256;
        public static readonly HashSet<string> SupportedExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            ".svs", ".ndpi", ".scn", ".mrxs", ".vms",
            ".vmu", ".bif", ".svslide", ".tif", ".tiff"
        };

        private static readonly object CacheLock = new object();
        private static readonly Dictionary<int, OpenSlideImage> HandleCache = new Dictionary<int, OpenSlideImage>();

        /// <summary>
        /// method for verifying metadata on import/upload without permanently caching an unlinked path
        /// </summary>
        /// <param name="filePath">Represents the file path</param>
        /// <returns></returns>
        public static (long Width, long Height, int LevelCount) ProbeSlide(string filePath)
        {
            using (var slide = OpenSlideImage.Open(filePath))
            {
                var dims = slide.Dimensions;
                return (dims.Width, dims.Height, slide.LevelCount);
            }
        }

        public static DziMetadataDto BuildDziMetadata(int slideId, string filePath)
        {
            var slide = GetOrOpen(slideId, filePath);
            var dims = slide.Dimensions;
            int maxLevel = GetMaxDzLevel(dims.Width, dims.Height);

            return new DziMetadataDto
            {
                Width = dims.Width,
                Height = dims.Height,
                TileSize = DefaultTileSize,
                Overlap = 0,
                MinLevel = 0,
                MaxLevel = maxLevel,
                OpenSlideLevels = slide.LevelCount,
                TileUrlTemplate = $"/api/slides/{slideId}/tiles/{{level}}/{{x}}/{{y}}",
                MppX =  ReadPositiveProperty(slide,"openslide.mpp-x"),
                MppY =  ReadPositiveProperty(slide,"openslide.mpp-y"),
                ObjectivePower = ReadPositiveProperty(slide,"openslide.objective-power")

            };
        }

        public static byte[] RenderTileJpeg(int slideId, string filePath, int dzLevel, int col, int row)
        {
            var slide = GetOrOpen(slideId, filePath);
            long slideW = slide.Dimensions.Width;
            long slideH = slide.Dimensions.Height;
            int maxLevel = GetMaxDzLevel(slideW, slideH);

            if (dzLevel < 0 || dzLevel > maxLevel)
                return null;

            double scale = Math.Pow(2, maxLevel - dzLevel);
            long dzW = (long)Math.Ceiling(slideW / scale);
            long dzH = (long)Math.Ceiling(slideH / scale);

            int cols = (int)Math.Ceiling((double)dzW / DefaultTileSize);
            int rows = (int)Math.Ceiling((double)dzH / DefaultTileSize);
            if (col < 0 || col >= cols || row < 0 || row >= rows)
                return null;

            long tx = (long)col * DefaultTileSize;
            long ty = (long)row * DefaultTileSize;
            int tw = (int)Math.Min(DefaultTileSize, dzW - tx);
            int th = (int)Math.Min(DefaultTileSize, dzH - ty);

            long x0 = (long)Math.Floor(tx * scale);
            long y0 = (long)Math.Floor(ty * scale);
            double w0 = Math.Min(tw * scale, slideW - x0);
            double h0 = Math.Min(th * scale, slideH - y0);

            int osLevel = FindBestLevel(slide, scale);
            double osDownsample = slide.GetLevelDownsample(osLevel);

            int readW = Math.Max(1, (int)Math.Round(w0 / osDownsample));
            int readH = Math.Max(1, (int)Math.Round(h0 / osDownsample));

            byte[] bgra = slide.ReadRegion(osLevel, x0, y0, readW, readH);
            return EncodeBgraToJpeg(bgra, readW, readH, tw, th, 85L);
        }

        public static byte[] RenderThumbnailJpeg(int slideId, string filePath, int maxEdge = 600)
        {
            var slide = GetOrOpen(slideId, filePath);
            int lowestLevel = slide.LevelCount - 1;
            var levelDims = slide.GetLevelDimension(lowestLevel);

            long readW = levelDims.Width;
            long readH = levelDims.Height;

            // Clamp aspect ratio output size
            double factor = Math.Min(1.0, (double)maxEdge / Math.Max(readW, readH));
            int outW = Math.Max(1, (int)Math.Round(readW * factor));
            int outH = Math.Max(1, (int)Math.Round(readH * factor));

            byte[] bgra = slide.ReadRegion(lowestLevel, 0, 0, readW, readH);
            return EncodeBgraToJpeg(bgra, (int)readW, (int)readH, outW, outH, 80L);
        }

        public static byte[] GetOrRenderJpeg(
            int slideId, string filePath, string imageKey, Func<byte[]> render)
        {
            var cache = HttpRuntime.Cache;
            string slideKey = $"PathoLens:Slide:{slideId}";
            string cacheKey = $"{slideKey}:{imageKey}";

            if (cache[cacheKey] is byte[] cached)
                return cached;

            cache.Add(slideKey, new object(), null,
                Cache.NoAbsoluteExpiration, TimeSpan.FromMinutes(15),
                CacheItemPriority.Normal, null);

            CacheDependency dependency;

            try
            {
                string absolutePath = Path.GetFullPath(filePath);
                dependency =  new CacheDependency(
                    new[] { absolutePath }, new[] { slideKey });
            }
            catch (ArgumentException)
            {
                return render();
            }

            try
            {
                var jpeg = render();
                if (jpeg != null && !dependency.HasChanged)
                {
                    cache.Insert(cacheKey, jpeg, dependency,
                        DateTime.UtcNow.AddMinutes(10), Cache.NoSlidingExpiration);
                    dependency = null; // ASP.NET now manages the dependency.
                }

                return jpeg;
            }
            finally
            {
                dependency?.Dispose();
            }
        }

        public static void Evict(int slideId)
        {
            HttpRuntime.Cache.Remove($"PathoLens:Slide:{slideId}");
            lock (CacheLock)
            {
                if (HandleCache.TryGetValue(slideId, out var existing))
                {
                    HandleCache.Remove(slideId);
                    existing.Dispose();
                }
            }
        }
        private static double? ReadPositiveProperty(OpenSlideImage slide, string name)
        {
            if (slide.TryGetProperty(name, out var rawValue)
                && double.TryParse(rawValue, NumberStyles.Float, CultureInfo.InvariantCulture, out var value)
                && value > 0
                && !double.IsInfinity(value))
            {
                return value;
            }

            return null;
        }

        private static OpenSlideImage GetOrOpen(int slideId, string filePath)
        {
            lock (CacheLock)
            {
                if (!HandleCache.TryGetValue(slideId, out var slide))
                {
                    slide = OpenSlideImage.Open(filePath);
                    HandleCache[slideId] = slide;
                }
                return slide;
            }
        }

        private static int GetMaxDzLevel(long width, long height)
        {
            long maxDim = Math.Max(width, height);
            return maxDim <= 1 ? 0 : (int)Math.Ceiling(Math.Log(maxDim, 2));
        }

        private static int FindBestLevel(OpenSlideImage slide, double targetDownsample)
        {
            int best = 0;
            for (int i = 0; i < slide.LevelCount; i++)
            {
                if (slide.GetLevelDownsample(i) <= targetDownsample * 1.001)
                    best = i;
            }
            return best;
        }

        private static byte[] EncodeBgraToJpeg(
            byte[] bgra, int srcW, int srcH, int dstW, int dstH, long quality)
        {
            using (var srcBmp = new Bitmap(srcW, srcH, PixelFormat.Format32bppPArgb))
            {
                var rect = new Rectangle(0, 0, srcW, srcH);
                var data = srcBmp.LockBits(rect, ImageLockMode.WriteOnly, PixelFormat.Format32bppPArgb);
                try
                {
                    Marshal.Copy(bgra, 0, data.Scan0, srcW * srcH * 4);
                }
                finally
                {
                    srcBmp.UnlockBits(data);
                }

                // JPEG has no alpha channel; composite onto white (standard brightfield slide backdrop)
                using (var dstBmp = new Bitmap(dstW, dstH, PixelFormat.Format24bppRgb))
                using (var g = Graphics.FromImage(dstBmp))
                {
                    g.Clear(Color.White);
                    g.InterpolationMode = InterpolationMode.HighQualityBilinear;
                    g.DrawImage(srcBmp, 0, 0, dstW, dstH);

                    using (var ms = new MemoryStream())
                    {
                        var codec = GetJpegCodec();
                        using (var encoderParams = new EncoderParameters(1))
                        {
                            encoderParams.Param[0] = new EncoderParameter(Encoder.Quality, quality);
                            dstBmp.Save(ms, codec, encoderParams);
                        }
                        return ms.ToArray();
                    }
                }
            }
        }
        private static ImageCodecInfo GetJpegCodec()
        {
            foreach (var c in ImageCodecInfo.GetImageEncoders())
            {
                if (c.FormatID == ImageFormat.Jpeg.Guid)
                    return c;
            }
            throw new InvalidOperationException("JPEG encoder not found.");
        }

    }
}