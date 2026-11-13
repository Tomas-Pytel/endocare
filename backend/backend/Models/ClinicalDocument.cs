namespace backend.Models
{
    public static class ClinicalDocumentStatus
    {
        public const string Draft = "draft";
        public const string Final = "final";
    }

    public class ClinicalDocument
    {
        public long Id { get; set; }
        public string Status { get; set; } = ClinicalDocumentStatus.Draft;
        public string Content { get; set; } = string.Empty;
        public DateTimeOffset? SignedAt { get; set; }
        public int Version { get; set; } = 1;
        public DateTimeOffset CreatedAt { get; set; }

        // FK
        public long PatientId { get; set; }
        public Patient? Patient { get; set; }

        // FK
        public long EncounterId { get; set; }
        public Encounter? Encounter { get; set; }

        // FK
        public long AuthorId { get; set; }
        public AppUser? Author { get; set; }

        // Previous document
        public long? PreviousId { get; set; }
        public ClinicalDocument? Previous { get; set; }
    }
}
