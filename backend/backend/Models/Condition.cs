namespace backend.Models
{
    public static class ConditionStatus
    {
        public const string Active = "active";
        public const string Resolved = "resolved";
    }

    public class Condition
    {
        public long Id { get; set; }
        public string ClinicalStatus { get; set; } = ConditionStatus.Active;
        public DateOnly? OnsetDate { get; set; }
        public string? Note { get; set; }
        public DateTimeOffset RecordedAt { get; set; }
        public DateTimeOffset? ResolvedAt { get; set; }

        // FK
        public long PatientId { get; set; }
        public Patient? Patient { get; set; }

        // FK
        public int Icd10Id { get; set; }
        public Icd10? Icd10 { get; set; }

        // FK
        public long RecordedById { get; set; }
        public AppUser? RecordedBy { get; set; }
    }
}
