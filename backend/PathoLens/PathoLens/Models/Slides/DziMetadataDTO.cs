namespace PathoLens.Models.Slides
{
    public class DziMetadataDto
    {
        public long Width { get; set; }
        public long Height { get; set; }
        public int TileSize { get; set; }
        public int Overlap { get; set; }
        public int MinLevel { get; set; }
        public int MaxLevel { get; set; }
        public int OpenSlideLevels { get; set; }
        public string TileUrlTemplate { get; set; }
        public double? MppX { get; set; }
        public double? MppY { get; set; }
        public double? ObjectivePower { get; set; }
    }
}