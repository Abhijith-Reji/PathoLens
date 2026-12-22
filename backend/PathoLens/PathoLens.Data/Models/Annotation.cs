using System;
using System.ComponentModel.DataAnnotations;

namespace PathoLens.Data.Models
{
    public class Annotation
    {
        public int Id { get; set; }

        public int SlideId { get; set; }

        public virtual Slide Slide { get; set; }

        [Required, MaxLength(50)]
        public string Type { get; set; } // such as rectangle, polygon, freehand, etc

        [Required]
        public string CoordinatesJson { get; set; } // image pixels coordinates.

        [MaxLength(200)]
        public string Label { get; set; }

        [MaxLength(20)]
        public string Color { get; set; } = "#FF0000";

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}