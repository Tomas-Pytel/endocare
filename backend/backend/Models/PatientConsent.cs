namespace backend.Models
{
    public static class ConsentScope
    {
        public const string Treatment = "treatment";
        public const string DataProcessing = "data_processing";
        public const string EzdravieShare = "ezdravie_share";
    }

    public class PatientConsent
    {
        public long Id { get; set; }
        public string Scope { get; set; } = string.Empty;
        public DateTimeOffset GrantedAt { get; set; }
        public DateTimeOffset? WithdrawnAt { get; set; }
        public string? PolicyVersion { get; set; }

        // FK
        public long PatientId { get; set; }
        public Patient? Patient { get; set; }
    }
}
