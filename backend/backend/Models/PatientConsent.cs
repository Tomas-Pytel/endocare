namespace backend.Models
{
    public static class ConsentScope
    {
        public const string Research = "research";
    }

    public class PatientConsent
    {
        public long Id { get; set; }
        public string Scope { get; set; } = string.Empty;
        public DateTimeOffset GrantedAt { get; set; }
        public DateTimeOffset? WithdrawnAt { get; set; }
        // FK
        public long PatientId { get; set; }
        public Patient? Patient { get; set; }
    }
}
