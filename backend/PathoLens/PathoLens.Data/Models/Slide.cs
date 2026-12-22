using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace PathoLens.Data.Models
{
    public class Slide
    {
        public int Id { get; set; }

        public int PatientId { get; set; }

        public virtual Patient Patient { get; set; }

        [Required, MaxLength(255)]
        public string FileName { get; set; }

        [Required, MaxLength(500)]
        public string FilePath { get; set; } // points to local storage.

        [MaxLength(20)]
        public string Format { get; set; } // format such as .svs, .tiff, .ndpi, etc.

        public long Width { get; set; }
        public long Height { get; set; }
        public DateTime UploadedAt { get; set; }
        public virtual ICollection<Annotation> Annotations { get; set; } = new List<Annotation>();

    }
}