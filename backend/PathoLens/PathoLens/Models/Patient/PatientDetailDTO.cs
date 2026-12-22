using System;
using System.Collections.Generic;

namespace PathoLens.Models.Patient
{
    public class PatientDetailDTO
    {
        public int Id { get; set; }
        public string MRN { get; set; }
        public string FullName { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string Gender { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<SlideSummaryDTO> Slides { get; set; }
    }
}