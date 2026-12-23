using Ardalis.Result;
using System.Text.Json;
using backend.Data;
using backend.Dtos;
using backend.Extensions;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace backend.Services
{
    public class AuditLogService : IAuditLogService
    {
        private static readonly TimeSpan MaximumRange = TimeSpan.FromDays(31);
        private static readonly string[] ValidActions =
        {
            AuditAction.Create,
            AuditAction.Read,
            AuditAction.Update,
            AuditAction.Delete,
            AuditAction.Login,
            AuditAction.LoginFailed,
            AuditAction.Export
        };
        private static readonly string[] ValidOutcomes =
        {
            AuditOutcome.Success,
            AuditOutcome.Denied,
            AuditOutcome.Error
        };

        private readonly AppDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly bool _hideIpAddresses;

        public AuditLogService(
            AppDbContext context,
            IHttpContextAccessor httpContextAccessor,
            IConfiguration configuration)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
            // The demo admin account is public, so visitors must not see each other's IP addresses.
            _hideIpAddresses = configuration.GetValue<bool>("Demo:Enabled");
        }

        public async Task<Result<IEnumerable<AuditLogResponse>>> GetAuditLogsAsync(
            DateTimeOffset from,
            DateTimeOffset to,
            long? actorUserId,
            long? patientId,
            string? action,
            string? outcome,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<AuditLogResponse>> result = await LoadAuditLogsAsync(
                from,
                to,
                actorUserId,
                patientId,
                action,
                outcome,
                1000,
                cancellationToken);

            if (!result.IsSuccess)
            {
                return result;
            }

            var httpContext = _httpContextAccessor.HttpContext
                ?? throw new InvalidOperationException("An HTTP context is required to create an audit log.");

            _context.AddAuditLog(httpContext, AuditAction.Read, "audit_log");
            await _context.SaveChangesAsync(cancellationToken);

            return result;
        }

        public async Task<Result<IEnumerable<AuditLogResponse>>> ExportAuditLogsAsync(
            DateTimeOffset from,
            DateTimeOffset to,
            long? actorUserId,
            long? patientId,
            string? action,
            string? outcome,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<AuditLogResponse>> result = await LoadAuditLogsAsync(
                from,
                to,
                actorUserId,
                patientId,
                action,
                outcome,
                null,
                cancellationToken);

            if (!result.IsSuccess)
            {
                return result;
            }

            var httpContext = _httpContextAccessor.HttpContext
                ?? throw new InvalidOperationException("An HTTP context is required to create an audit log.");
            var responses = result.Value.ToList();

            _context.AddAuditLog(
                httpContext,
                AuditAction.Export,
                "audit_log",
                patientId: patientId,
                detail: new
                {
                    count = responses.Count,
                    from = from.ToUniversalTime(),
                    to = to.ToUniversalTime(),
                    actor_user_id = actorUserId,
                    patient_id = patientId,
                    action,
                    outcome
                });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IEnumerable<AuditLogResponse>>.Success(responses);
        }

        private async Task<Result<IEnumerable<AuditLogResponse>>> LoadAuditLogsAsync(
            DateTimeOffset from,
            DateTimeOffset to,
            long? actorUserId,
            long? patientId,
            string? action,
            string? outcome,
            int? limit,
            CancellationToken cancellationToken)
        {
            from = from.ToUniversalTime();
            to = to.ToUniversalTime();

            if (from >= to || to - from > MaximumRange)
            {
                return Invalid<IEnumerable<AuditLogResponse>>(
                    "from",
                    "The date range must be positive and no longer than 31 days.");
            }

            if (action is not null && !ValidActions.Contains(action))
            {
                return Invalid<IEnumerable<AuditLogResponse>>(
                    "action",
                    "The action is not a valid audit action.");
            }

            if (outcome is not null && !ValidOutcomes.Contains(outcome))
            {
                return Invalid<IEnumerable<AuditLogResponse>>(
                    "outcome",
                    "The outcome is not a valid audit outcome.");
            }

            DateTimeOffset rangeStart = from;
            DateTimeOffset rangeEnd = to;

            var query = from auditLog in _context.AuditLogs.AsNoTracking()
                        join patient in _context.Patients.AsNoTracking()
                            on auditLog.PatientId equals patient.Id into patientGroup
                        from patient in patientGroup.DefaultIfEmpty()
                        where auditLog.OccurredAt >= rangeStart && auditLog.OccurredAt < rangeEnd
                        select new
                        {
                            auditLog.Id,
                            auditLog.OccurredAt,
                            auditLog.ActorUserId,
                            ActorName = auditLog.ActorUser == null
                                ? null
                                : auditLog.ActorUser.GivenName + " " + auditLog.ActorUser.FamilyName,
                            auditLog.ActorRole,
                            auditLog.Action,
                            auditLog.Outcome,
                            auditLog.ResourceType,
                            auditLog.ResourceId,
                            auditLog.PatientId,
                            PatientName = patient == null
                                ? null
                                : patient.GivenName + " " + patient.FamilyName,
                            auditLog.IpAddress,
                            auditLog.Detail
                        };

            if (actorUserId.HasValue)
            {
                query = query.Where(auditLog => auditLog.ActorUserId == actorUserId.Value);
            }

            if (patientId.HasValue)
            {
                query = query.Where(auditLog => auditLog.PatientId == patientId.Value);
            }

            if (action is not null)
            {
                query = query.Where(auditLog => auditLog.Action == action);
            }

            if (outcome is not null)
            {
                query = query.Where(auditLog => auditLog.Outcome == outcome);
            }

            var orderedQuery = query
                .OrderByDescending(auditLog => auditLog.OccurredAt)
                .ThenByDescending(auditLog => auditLog.Id);
            var auditLogsQuery = limit.HasValue
                ? orderedQuery.Take(limit.Value)
                : orderedQuery;
            var auditLogs = await auditLogsQuery.ToListAsync(cancellationToken);

            List<AuditLogResponse> responses = auditLogs
                .Select(auditLog => new AuditLogResponse(
                    auditLog.Id,
                    auditLog.OccurredAt,
                    auditLog.ActorUserId,
                    auditLog.ActorName,
                    auditLog.ActorRole,
                    auditLog.Action,
                    auditLog.Outcome,
                    auditLog.ResourceType,
                    auditLog.ResourceId,
                    auditLog.PatientId,
                    auditLog.PatientName,
                    _hideIpAddresses ? null : auditLog.IpAddress?.ToString(),
                    auditLog.Detail is null
                        ? null
                        : JsonSerializer.Deserialize<JsonElement>(auditLog.Detail)))
                .ToList();

            return Result<IEnumerable<AuditLogResponse>>.Success(responses);
        }

        private static Result<T> Invalid<T>(string identifier, string errorMessage)
        {
            return Result<T>.Invalid(new ValidationError(identifier, errorMessage));
        }
    }
}
