namespace backend.Models
{
    public class Drug
    {
        public int Id { get; set; }
        public string SuklCode { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? Supplement { get; set; }
        public string? AtcCode { get; set; }
        public string? ActiveSubstance { get; set; }
        public string? Strength { get; set; }
        public bool IsActive { get; set; } = true;
    }
}
