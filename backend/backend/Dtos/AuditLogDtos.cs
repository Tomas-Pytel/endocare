using System.Text.Json;

namespace backend.Dtos
{
    public record AuditLogResponse(
        long Id,
        DateTimeOffset OccurredAt,
        long? ActorUserId,
        string? ActorName,
        string? ActorRole,
        string Action,
        string Outcome,
        string? ResourceType,
        long? ResourceId,
        long? PatientId,
        string? PatientName,
        string? IpAddress,
        JsonElement? Detail);
}
