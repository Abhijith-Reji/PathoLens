using System.ComponentModel.DataAnnotations;

namespace PathoLens.Models.Slides
{
    public class ImportLocalSlideRequestDto
    {
        [Required]
        public string SourceFilePath { get; set; }

        // If true, copies the file into SlideStoragePath; if false, links it in place
        public bool CopyToStorage { get; set; } = true;
    }
}