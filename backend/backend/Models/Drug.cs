namespace backend.Models
{
    public class Drug
    {
        public int Id { get; set; }
        public string SuklCode { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string AtcCode { get; set; } = string.Empty;
        public string? ActiveSubstance { get; set; }
        public string? Strength { get; set; }
    }
}
