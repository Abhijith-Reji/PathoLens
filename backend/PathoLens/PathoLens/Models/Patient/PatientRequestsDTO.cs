using System;
using System.ComponentModel.DataAnnotations;

namespace PathoLens.Models.Patient
{
    public class PatientRequestsDTO
    {
        [Required, MaxLength(50)]
        public string MRN { get; set; }
        [Required, MaxLength(150)]
        public string FullName { get; set; }
        public DateTime DateOfBirth { get; set; }
        [MaxLength(20)]
        public string Gender { get; set; }
    }
}