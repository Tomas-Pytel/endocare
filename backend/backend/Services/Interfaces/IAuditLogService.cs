using Ardalis.Result;
using backend.Dtos;

namespace backend.Services.Interfaces
{
    public interface IAuditLogService
    {
        Task<Result<IEnumerable<AuditLogResponse>>> GetAuditLogsAsync(
            DateTimeOffset from,
            DateTimeOffset to,
            long? actorUserId,
            long? patientId,
            string? action,
            string? outcome,
            CancellationToken cancellationToken);

        Task<Result<IEnumerable<AuditLogResponse>>> ExportAuditLogsAsync(
            DateTimeOffset from,
            DateTimeOffset to,
            long? actorUserId,
            long? patientId,
            string? action,
            string? outcome,
            CancellationToken cancellationToken);
    }
}
