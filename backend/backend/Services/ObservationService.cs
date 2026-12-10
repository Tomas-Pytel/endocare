using Ardalis.Result;
using backend.Data;
using backend.Dtos;
using backend.Extensions;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace backend.Services
{
    public class ObservationService : IObservationService
    {
        private readonly AppDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public ObservationService(AppDbContext context, IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<Result<IEnumerable<ObservationResponse>>> RecordVitalsAsync(
            long encounterId,
            RecordVitalsRequest request,
            CancellationToken cancellationToken)
        {
            Encounter? encounter = await _context.Encounters
                .FirstOrDefaultAsync(candidate => candidate.Id == encounterId, cancellationToken);
            if (encounter is null)
            {
                return Result<IEnumerable<ObservationResponse>>.NotFound();
            }

            if (encounter.Status != EncounterStatus.Arrived
                && encounter.Status != EncounterStatus.InProgress)
            {
                return Result<IEnumerable<ObservationResponse>>.Conflict(
                    "Vitals can only be recorded for arrived or in-progress encounters.");
            }

            List<RecordObservationItem> items = request.Items ?? [];
            if (items.Count == 0)
            {
                return Invalid("items", "At least one observation item is required.");
            }

            short[] codeIds = items.Select(item => item.CodeId!.Value).Distinct().ToArray();
            if (codeIds.Length != items.Count)
            {
                return Invalid("items", "Observation code IDs must be unique.");
            }

            Dictionary<short, ObservationCode> codes = await _context.ObservationCodes
                .Where(code => codeIds.Contains(code.Id)
                    && code.Category == ObservationCategory.VitalSigns)
                .ToDictionaryAsync(code => code.Id, cancellationToken);
            if (codes.Count != codeIds.Length)
            {
                return Invalid(
                    "items",
                    "One or more codes are not vital-sign observation codes.");
            }

            // Vitály sa zapisujú len ako úplná sada – všetky kódy kategórie vital-signs z DB.
            int vitalCodeCount = await _context.ObservationCodes
                .CountAsync(code => code.Category == ObservationCategory.VitalSigns, cancellationToken);
            if (codeIds.Length != vitalCodeCount)
            {
                return Invalid("items", "All vital-sign observation codes must be recorded.");
            }

            DateTimeOffset effectiveAt = DateTimeOffset.UtcNow;
            long performerId = _httpContextAccessor.HttpContext?.User.GetUserId()
                ?? throw new InvalidOperationException("An HTTP context is required to record observations.");
            List<Observation> observations = items
                .Select(item => new Observation
                {
                    PatientId = encounter.PatientId,
                    EncounterId = encounter.Id,
                    CodeId = item.CodeId!.Value,
                    ValueNum = item.ValueNum,
                    EffectiveAt = effectiveAt,
                    PerformerId = performerId,
                    Status = ObservationStatus.Final
                })
                .ToList();

            _context.Observations.AddRange(observations);
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                AuditAction.Create,
                "observation",
                null,
                encounter.PatientId,
                new
                {
                    encounter_id = encounter.Id,
                    observation_ids = observations.Select(observation => observation.Id).ToArray()
                });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IEnumerable<ObservationResponse>>.Created(
                observations.Select(observation =>
                    ToResponse(observation, codes[observation.CodeId].Code))
                    .ToArray());
        }

        public async Task<Result<IEnumerable<ObservationResponse>>> RecordLabResultsAsync(
            long labOrderId,
            RecordLabResultsRequest request,
            CancellationToken cancellationToken)
        {
            LabOrder? labOrder = await _context.LabOrders
                .Include(order => order.Items)
                    .ThenInclude(item => item.Code)
                .FirstOrDefaultAsync(order => order.Id == labOrderId, cancellationToken);
            if (labOrder is null)
            {
                return Result<IEnumerable<ObservationResponse>>.NotFound();
            }

            if (labOrder.Status != LabOrderStatus.Active || labOrder.CollectedAt is null)
            {
                return Result<IEnumerable<ObservationResponse>>.Conflict(
                    "Results can only be recorded for active lab orders with a collected specimen.");
            }

            List<RecordObservationItem> items = request.Items ?? [];
            if (items.Count == 0)
            {
                return Invalid("items", "At least one observation item is required.");
            }

            short[] requestedCodeIds = items.Select(item => item.CodeId!.Value).ToArray();
            short[] labOrderCodeIds = labOrder.Items.Select(item => item.CodeId).ToArray();
            if (requestedCodeIds.Distinct().Count() != requestedCodeIds.Length
                || requestedCodeIds.Length != labOrderCodeIds.Length
                || !requestedCodeIds.ToHashSet().SetEquals(labOrderCodeIds))
            {
                return Invalid(
                    "items",
                    "Result code IDs must be unique and match the lab order exactly.");
            }

            long performerId = _httpContextAccessor.HttpContext?.User.GetUserId()
                ?? throw new InvalidOperationException("An HTTP context is required to record observations.");
            List<Observation> observations = items
                .Select(item => new Observation
                {
                    PatientId = labOrder.PatientId,
                    EncounterId = labOrder.EncounterId,
                    LabOrderId = labOrder.Id,
                    CodeId = item.CodeId!.Value,
                    ValueNum = item.ValueNum,
                    EffectiveAt = labOrder.CollectedAt.Value,
                    PerformerId = performerId,
                    Status = ObservationStatus.Final
                })
                .ToList();

            _context.Observations.AddRange(observations);
            labOrder.Status = LabOrderStatus.Completed;
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                AuditAction.Create,
                "observation",
                patientId: labOrder.PatientId,
                detail: new
                {
                    lab_order_id = labOrder.Id,
                    observation_ids = observations.Select(observation => observation.Id).ToArray()
                });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IEnumerable<ObservationResponse>>.Created(
                observations.Select(observation =>
                    ToResponse(observation, labOrder.Items
                        .Single(item => item.CodeId == observation.CodeId)
                        .Code!.Code))
                    .ToArray());
        }

        public async Task<Result<IEnumerable<ObservationResponse>>> GetPatientObservationsAsync(
            long patientId,
            string? category,
            CancellationToken cancellationToken)
        {
            bool patientExists = await _context.Patients
                .AnyAsync(patient => patient.Id == patientId, cancellationToken);
            if (!patientExists)
            {
                return Result<IEnumerable<ObservationResponse>>.NotFound();
            }

            IQueryable<Observation> query = _context.Observations
                .AsNoTracking()
                .Where(observation => observation.PatientId == patientId);

            if (category is not null)
            {
                query = query.Where(observation => observation.Code!.Category == category);
            }

            List<ObservationResponse> observations = await query
                .OrderByDescending(observation => observation.EffectiveAt)
                .Select(observation => ToResponse(observation, observation.Code!.Code))
                .ToListAsync(cancellationToken);

            AddAuditLog(AuditAction.Read, "observation", patientId: patientId);
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IEnumerable<ObservationResponse>>.Success(observations);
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

        private static Result<IEnumerable<ObservationResponse>> Invalid(
            string identifier,
            string errorMessage)
        {
            return Result<IEnumerable<ObservationResponse>>.Invalid(
                new ValidationError(identifier, errorMessage));
        }

        private static ObservationResponse ToResponse(Observation observation, string code)
        {
            return new ObservationResponse(
                observation.Id,
                observation.PatientId,
                observation.EncounterId,
                observation.LabOrderId,
                observation.CodeId,
                code,
                observation.ValueNum,
                observation.EffectiveAt,
                observation.IssuedAt,
                observation.Status,
                observation.Interpretation,
                observation.RefLow,
                observation.RefHigh,
                observation.PerformerId);
        }
    }
}
