using System;

namespace PathoLens.Models.Slides
{
    public class SlideDetailDto
    {
        public int Id { get; set; }
        public int PatientId { get; set; }
        public string FileName { get; set; }
        public string Format { get; set; }
        public long Width { get; set; }
        public long Height { get; set; }
        public int LevelCount { get; set; }
        public int TileSize { get; set; }
        public DateTime UploadedAt { get; set; }
        public double? MppX { get; set; }
        public double? MppY { get; set; }
        public double? ObjectivePower { get; set; }
    }
}