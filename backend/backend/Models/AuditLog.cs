using System.Net;

namespace backend.Models
{
    public static class AuditAction
    {
        public const string Create = "CREATE";
        public const string Read = "READ";
        public const string Update = "UPDATE";
        public const string Delete = "DELETE";
        public const string Login = "LOGIN";
        public const string LoginFailed = "LOGIN_FAILED";
        public const string Export = "EXPORT";
    }

    public static class AuditOutcome
    {
        public const string Success = "SUCCESS";
        public const string Denied = "DENIED";
        public const string Error = "ERROR";
    }

    public class AuditLog
    {
        public long Id { get; set; }
        public DateTimeOffset OccurredAt { get; set; }
        public string? ActorRole { get; set; }
        public string Action { get; set; } = string.Empty;
        public string Outcome { get; set; } = AuditOutcome.Success;
        public string? ResourceType { get; set; }
        public long? ResourceId { get; set; }
        public long? PatientId { get; set; }
        public IPAddress? IpAddress { get; set; }
        public string? Detail { get; set; }

        // FK
        public long? ActorUserId { get; set; }
        public AppUser? ActorUser { get; set; }
    }
}
