namespace backend.Models
{
    public static class ObservationCategory
    {
        public const string VitalSigns = "vital-signs";
        public const string Laboratory = "laboratory";
        public const string Imaging = "imaging";
    }

    public class ObservationCode
    {
        public short Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string DisplaySk { get; set; } = string.Empty;
        public string Category { get; set; } = ObservationCategory.Laboratory;
        public string? Unit { get; set; }
        public short? Decimals { get; set; }
    }
}
