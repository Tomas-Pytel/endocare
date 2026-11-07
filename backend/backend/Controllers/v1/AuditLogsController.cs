using Ardalis.Result;
using Ardalis.Result.AspNetCore;
using backend.Dtos;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers.v1
{
    [Route("api/v1/audit-logs")]
    [ApiController]
    public class AuditLogsController : ControllerBase
    {
        private readonly IAuditLogService _auditLogService;

        public AuditLogsController(IAuditLogService auditLogService)
        {
            _auditLogService = auditLogService;
        }

        [HttpGet]
        [Authorize(Roles = RoleCode.Admin)]
        public async Task<ActionResult<IEnumerable<AuditLogResponse>>> GetAuditLogs(
            [FromQuery] DateTimeOffset from,
            [FromQuery] DateTimeOffset to,
            [FromQuery(Name = "actor_user_id")] long? actorUserId,
            [FromQuery(Name = "patient_id")] long? patientId,
            [FromQuery] string? action,
            [FromQuery] string? outcome,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<AuditLogResponse>> result = await _auditLogService.GetAuditLogsAsync(
                from,
                to,
                actorUserId,
                patientId,
                action,
                outcome,
                cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("export")]
        [Authorize(Roles = RoleCode.Admin)]
        public async Task<ActionResult<IEnumerable<AuditLogResponse>>> ExportAuditLogs(
            [FromQuery] DateTimeOffset from,
            [FromQuery] DateTimeOffset to,
            [FromQuery(Name = "actor_user_id")] long? actorUserId,
            [FromQuery(Name = "patient_id")] long? patientId,
            [FromQuery] string? action,
            [FromQuery] string? outcome,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<AuditLogResponse>> result = await _auditLogService.ExportAuditLogsAsync(
                from,
                to,
                actorUserId,
                patientId,
                action,
                outcome,
                cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
