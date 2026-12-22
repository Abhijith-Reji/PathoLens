using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace PathoLens.Data.Models
{
    public class Patient
    {
        public int Id { get; set; }
        [Required, MaxLength(50)]
        public string MRN { get; set; } //Medical Record Number
        [Required,MaxLength(150)]
        public string FullName { get; set; }
        public DateTime? DateOfBirth { get; set; }
        [MaxLength(20)]
        public string Gender { get; set; }
        public DateTime CreatedAt { get; set; }
        public virtual ICollection<Slide> Slides { get; set; } = new List<Slide>();
    }
}
