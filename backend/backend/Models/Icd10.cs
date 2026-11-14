namespace backend.Models
{
    public class Icd10
    {
        public int Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string DisplaySk { get; set; } = string.Empty;
        public string? DualCodingMark { get; set; }
        public bool IsActive { get; set; } = true;
    }
}
