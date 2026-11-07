using Ardalis.Result;
using backend.Data;
using backend.Dtos;
using backend.Extensions;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace backend.Services
{
    public class LabOrderService : ILabOrderService
    {
        private readonly AppDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public LabOrderService(AppDbContext context, IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<Result<IEnumerable<LabOrderResponse>>> GetLabOrdersAsync(
            string? status,
            long? patientId,
            CancellationToken cancellationToken)
        {
            IQueryable<LabOrder> query = _context.LabOrders
                .AsNoTracking()
                .Include(order => order.Items)
                .Include(order => order.Patient);

            if (status is not null)
            {
                query = query.Where(order => order.Status == status);
            }

            if (patientId.HasValue)
            {
                query = query.Where(order => order.PatientId == patientId.Value);
            }

            List<LabOrderResponse> labOrders = (await query
                    .OrderByDescending(order => order.RequestedAt)
                    .ToListAsync(cancellationToken))
                .Select(order => ToResponse(order, new PatientSummaryResponse(
                    order.Patient!.GivenName,
                    order.Patient.FamilyName,
                    order.Patient.BirthNumber,
                    order.Patient.BirthDate)))
                .ToList();

            AddAuditLog(AuditAction.Read, "lab_order", patientId: patientId);
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IEnumerable<LabOrderResponse>>.Success(labOrders);
        }

        public async Task<Result<LabOrderResponse>> CreateLabOrderAsync(
            CreateLabOrderRequest request,
            CancellationToken cancellationToken)
        {
            if (request.Priority != LabOrderPriority.Routine
                && request.Priority != LabOrderPriority.Urgent)
            {
                return Invalid<LabOrderResponse>("priority", "Priority must be routine or urgent.");
            }

            Encounter? encounter = await _context.Encounters
                .Include(candidate => candidate.Patient)
                .FirstOrDefaultAsync(
                    candidate => candidate.Id == request.EncounterId,
                    cancellationToken);
            if (encounter is null)
            {
                return Result<LabOrderResponse>.NotFound();
            }

            if (encounter.Status != EncounterStatus.Arrived
                && encounter.Status != EncounterStatus.InProgress)
            {
                return Result<LabOrderResponse>.Conflict(
                    "Lab orders can only be created for arrived or in-progress encounters.");
            }

            List<short> requestedCodeIds = request.CodeIds ?? [];
            short[] codeIds = requestedCodeIds.Distinct().ToArray();
            if (codeIds.Length != requestedCodeIds.Count)
            {
                return Invalid<LabOrderResponse>("code_ids", "Observation code IDs must be unique.");
            }

            int laboratoryCodeCount = await _context.ObservationCodes
                .CountAsync(
                    code => codeIds.Contains(code.Id)
                        && code.Category == ObservationCategory.Laboratory,
                    cancellationToken);
            if (laboratoryCodeCount != codeIds.Length)
            {
                return Invalid<LabOrderResponse>(
                    "code_ids",
                    "One or more codes are not laboratory observation codes.");
            }

            long requesterId = GetUserId();
            var labOrder = new LabOrder
            {
                PatientId = encounter.PatientId,
                EncounterId = encounter.Id,
                RequesterId = requesterId,
                Priority = request.Priority!,
                Fasting = request.Fasting,
                Items = codeIds.Select(codeId => new LabOrderItem { CodeId = codeId }).ToList()
            };

            _context.LabOrders.Add(labOrder);
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                AuditAction.Create,
                "lab_order",
                labOrder.Id,
                labOrder.PatientId,
                new
                {
                    encounter_id = labOrder.EncounterId,
                    code_ids = codeIds
                });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<LabOrderResponse>.Success(
                ToResponse(labOrder, new PatientSummaryResponse(
                    encounter.Patient!.GivenName,
                    encounter.Patient.FamilyName,
                    encounter.Patient.BirthNumber,
                    encounter.Patient.BirthDate)));
        }

        public async Task<Result<LabOrderResponse>> CollectSpecimenAsync(
            long id,
            CollectSpecimenRequest request,
            CancellationToken cancellationToken)
        {
            LabOrder? labOrder = await _context.LabOrders
                .Include(order => order.Items)
                .Include(order => order.Patient)
                .FirstOrDefaultAsync(order => order.Id == id, cancellationToken);
            if (labOrder is null)
            {
                return Result<LabOrderResponse>.NotFound();
            }

            if (labOrder.Status != LabOrderStatus.Active || labOrder.CollectedAt is not null)
            {
                return Result<LabOrderResponse>.Conflict(
                    "Only active lab orders without a collected specimen can be collected.");
            }

            string? specimenBarcode = request.SpecimenBarcode?.Trim();
            if (string.IsNullOrEmpty(specimenBarcode))
            {
                return Invalid<LabOrderResponse>(
                    "specimen_barcode",
                    "A specimen barcode is required.");
            }

            labOrder.SpecimenBarcode = specimenBarcode;
            labOrder.CollectedAt = DateTimeOffset.UtcNow;
            labOrder.CollectedById = GetUserId();
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                AuditAction.Update,
                "lab_order",
                labOrder.Id,
                labOrder.PatientId,
                new
                {
                    specimen_barcode = labOrder.SpecimenBarcode,
                    collected_at = labOrder.CollectedAt,
                    collected_by_id = labOrder.CollectedById
                });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<LabOrderResponse>.Success(
                ToResponse(labOrder, new PatientSummaryResponse(
                    labOrder.Patient!.GivenName,
                    labOrder.Patient.FamilyName,
                    labOrder.Patient.BirthNumber,
                    labOrder.Patient.BirthDate)));
        }

        private long GetUserId()
        {
            var httpContext = _httpContextAccessor.HttpContext
                ?? throw new InvalidOperationException("An HTTP context is required to identify the user.");
            return httpContext.User.GetUserId();
        }

        private void AddAuditLog(
            string action,
            string resourceType,
            long? resourceId = null,
            long? patientId = null,
            object? detail = null)
        {
            var httpContext = _httpContextAccessor.HttpContext
                ?? throw new InvalidOperationException("An HTTP context is required to create an audit log.");

            _context.AddAuditLog(httpContext, action, resourceType, resourceId, patientId, detail);
        }

        private static Result<T> Invalid<T>(string identifier, string errorMessage)
        {
            return Result<T>.Invalid(new ValidationError(identifier, errorMessage));
        }

        private static LabOrderResponse ToResponse(
            LabOrder labOrder,
            PatientSummaryResponse patient)
        {
            return new LabOrderResponse(
                labOrder.Id,
                labOrder.PatientId,
                patient,
                labOrder.EncounterId,
                labOrder.RequesterId,
                labOrder.Status,
                labOrder.Priority,
                labOrder.Fasting,
                labOrder.RequestedAt,
                labOrder.SpecimenBarcode,
                labOrder.CollectedAt,
                labOrder.CollectedById,
                labOrder.Items.Select(item => item.CodeId).Order().ToArray());
        }
    }
}
