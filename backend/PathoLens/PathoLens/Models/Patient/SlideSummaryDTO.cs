using System;

namespace PathoLens.Models.Patient
{
    public class SlideSummaryDTO
    {
        public int Id { get; set; }
        public string FileName { get; set; }
        public string Format { get; set; }
        public long Width { get; set; }
        public long Height { get; set; }
        public DateTime UploadedAt { get; set; }
    }
}