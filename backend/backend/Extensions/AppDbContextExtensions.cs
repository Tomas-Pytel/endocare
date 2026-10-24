using System.Security.Claims;
using System.Text.Json;
using backend.Data;
using backend.Models;

namespace backend.Extensions
{
    public static class AppDbContextExtensions
    {
        public static void AddAuditLog(
            this AppDbContext db,
            HttpContext httpContext,
            string action,
            string? resourceType = null,
            long? resourceId = null,
            long? patientId = null,
            object? detail = null,
            string outcome = AuditOutcome.Success)
        {
            var user = httpContext.User;

            db.AuditLogs.Add(new AuditLog
            {
                ActorUserId = user.GetUserId(),
                ActorRole = user.FindFirstValue(ClaimTypes.Role),
                Action = action,
                Outcome = outcome,
                ResourceType = resourceType,
                ResourceId = resourceId,
                PatientId = patientId,
                Detail = detail is null ? null : JsonSerializer.Serialize(detail),
                IpAddress = httpContext.Connection.RemoteIpAddress
            });
        }
    }
}
