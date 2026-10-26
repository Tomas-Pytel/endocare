namespace backend.Models
{
    public static class ObservationInterpretation
    {
        public const string Low = "L";
        public const string Normal = "N";
        public const string High = "H";

    }
    public static class ObservationStatus
    {
        public const string Preliminary = "preliminary";
        public const string Final = "final";
        public const string Corrected = "corrected";
        public const string EnteredInError = "entered_in_error";
    }

    public class Observation
    {
        public long Id { get; set; }
        public decimal? ValueNum { get; set; }
        public DateTimeOffset EffectiveAt { get; set; }
        public string Status { get; set; } = ObservationStatus.Final;
        public DateTimeOffset IssuedAt { get; set; }

        public string? Interpretation { get; set; }
        public decimal? RefLow { get; set; }
        public decimal? RefHigh { get; set; }

        // FK
        public long PatientId { get; set; }
        public Patient? Patient { get; set; }

        // FK
        public short CodeId { get; set; }
        public ObservationCode? Code { get; set; }

        // FK
        public long? EncounterId { get; set; }
        public Encounter? Encounter { get; set; }

        // FK
        public long? LabOrderId { get; set; }
        public LabOrder? LabOrder { get; set; }

        // FK
        public long? PerformerId { get; set; }
        public AppUser? Performer { get; set; }
    }
}
