namespace backend.Models
{
    public static class ObservationInterpretation
    {
        public const string Low = "L";
        public const string Normal = "N";
        public const string High = "H";

    }
    public class Observation
    {
        public long Id { get; set; }
        public decimal? ValueNum { get; set; }
        public DateTimeOffset EffectiveAt { get; set; }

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
    }
}
