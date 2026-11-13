namespace backend.Models
{
    public static class MedicationStatus
    {
        public const string Active = "active";
        public const string Stopped = "stopped";
        public const string Completed = "completed";
        public const string EnteredInError = "entered_in_error";
    }

    public class MedicationRequest
    {
        public long Id { get; set; }
        public string Status { get; set; } = MedicationStatus.Active;
        public string DosageText { get; set; } = string.Empty;
        public short Packs { get; set; } = 1;
        public bool IsChronic { get; set; }
        public DateTimeOffset CreatedAt { get; set; }

        // FK
        public long PatientId { get; set; }
        public Patient? Patient { get; set; }

        // FK
        public long EncounterId { get; set; }
        public Encounter? Encounter { get; set; }

        // FK
        public long PrescriberId { get; set; }
        public AppUser? Prescriber { get; set; }

        // FK
        public int DrugId { get; set; }
        public Drug? Drug { get; set; }

        // Recurring
        public long? PreviousRequestId { get; set; }
        public MedicationRequest? PreviousRequest { get; set; }
    }
}
