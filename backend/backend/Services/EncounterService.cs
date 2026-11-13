using Ardalis.Result;
using backend.Data;
using backend.Dtos;
using backend.Extensions;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace backend.Services
{
    public class EncounterService : IEncounterService
    {
        private static readonly TimeSpan MaximumRange = TimeSpan.FromDays(31);

        private readonly AppDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public EncounterService(AppDbContext context, IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<Result<IEnumerable<EncounterResponse>>> GetEncountersAsync(
            DateTimeOffset from,
            DateTimeOffset to,
            long? doctorId,
            CancellationToken cancellationToken)
        {
            from = from.ToUniversalTime();
            to = to.ToUniversalTime();

            if (!IsValidRange(from, to))
            {
                return Invalid<IEnumerable<EncounterResponse>>(
                    "from",
                    "The date range must be positive and no longer than 31 days.");
            }

            IQueryable<Encounter> query = _context.Encounters
                .AsNoTracking()
                .Where(encounter => encounter.ArrivedAt >= from && encounter.ArrivedAt < to);

            if (doctorId.HasValue)
            {
                query = query.Where(encounter => encounter.DoctorId == doctorId.Value);
            }

            List<EncounterResponse> encounters = await query
                .OrderBy(encounter => encounter.ArrivedAt)
                .Select(encounter => ToResponse(
                    encounter,
                    new PatientSummaryResponse(
                        encounter.Patient!.GivenName,
                        encounter.Patient.FamilyName,
                        encounter.Patient.BirthNumber,
                        encounter.Patient.BirthDate)))
                .ToListAsync(cancellationToken);

            AddAuditLog(AuditAction.Read, "encounter");
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IEnumerable<EncounterResponse>>.Success(encounters);
        }

        public async Task<Result<IEnumerable<EncounterResponse>>> GetPatientEncountersAsync(
            long patientId,
            CancellationToken cancellationToken)
        {
            bool patientExists = await _context.Patients
                .AnyAsync(patient => patient.Id == patientId, cancellationToken);
            if (!patientExists)
            {
                return Result<IEnumerable<EncounterResponse>>.NotFound();
            }

            List<EncounterResponse> encounters = await _context.Encounters
                .AsNoTracking()
                .Where(encounter => encounter.PatientId == patientId)
                .OrderByDescending(encounter => encounter.ArrivedAt)
                .Select(encounter => ToResponse(
                    encounter,
                    new PatientSummaryResponse(
                        encounter.Patient!.GivenName,
                        encounter.Patient.FamilyName,
                        encounter.Patient.BirthNumber,
                        encounter.Patient.BirthDate)))
                .ToListAsync(cancellationToken);

            AddAuditLog(AuditAction.Read, "encounter", patientId: patientId);
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IEnumerable<EncounterResponse>>.Success(encounters);
        }

        public async Task<Result<EncounterResponse>> CreateEncounterAsync(
            CreateEncounterRequest request,
            CancellationToken cancellationToken)
        {
            Patient? patient = await _context.Patients
                .FirstOrDefaultAsync(candidate => candidate.Id == request.PatientId, cancellationToken);
            if (patient is null)
            {
                return Result<EncounterResponse>.NotFound();
            }

            if (!patient.Active)
            {
                return Invalid<EncounterResponse>("patient_id", "The patient is not active.");
            }

            bool doctorIsActive = await _context.Users
                .AnyAsync(user => user.Id == request.DoctorId
                    && user.Role!.Code == RoleCode.Doctor
                    && user.Status == UserStatus.Active, cancellationToken);
            if (!doctorIsActive)
            {
                return Invalid<EncounterResponse>("doctor_id", "The doctor is not active or does not exist.");
            }

            bool hasActiveEncounter = await _context.Encounters
                .AnyAsync(encounter => encounter.PatientId == patient.Id
                    && (encounter.Status == EncounterStatus.Arrived
                        || encounter.Status == EncounterStatus.InProgress), cancellationToken);
            if (hasActiveEncounter)
            {
                return Result<EncounterResponse>.Conflict("The patient already has an active encounter.");
            }

            Appointment? appointment = null;
            if (request.AppointmentId.HasValue)
            {
                appointment = await _context.Appointments
                    .Include(candidate => candidate.Slot)
                    .FirstOrDefaultAsync(
                        candidate => candidate.Id == request.AppointmentId.Value,
                        cancellationToken);
                if (appointment is null)
                {
                    return Result<EncounterResponse>.NotFound();
                }

                if (appointment.Status != AppointmentStatus.Booked)
                {
                    return Result<EncounterResponse>.Conflict("Only booked appointments can start an encounter.");
                }

                if (appointment.PatientId != patient.Id)
                {
                    return Invalid<EncounterResponse>("appointment_id", "The appointment belongs to another patient.");
                }

                if (appointment.Slot!.DoctorId != request.DoctorId)
                {
                    return Invalid<EncounterResponse>("doctor_id", "The doctor does not match the appointment.");
                }

                appointment.Status = AppointmentStatus.Arrived;
            }

            var encounter = new Encounter
            {
                PatientId = patient.Id,
                DoctorId = request.DoctorId,
                AppointmentId = appointment?.Id,
                Reason = TrimToNull(request.Reason),
                EncounterClass = EncounterClassCode.Consultation,
                Status = EncounterStatus.Arrived
            };

            _context.Encounters.Add(encounter);
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                AuditAction.Create,
                "encounter",
                encounter.Id,
                encounter.PatientId);

            if (appointment is not null)
            {
                AddAuditLog(
                    AuditAction.Update,
                    "appointment",
                    appointment.Id,
                    appointment.PatientId,
                    new { status = appointment.Status });
            }

            await _context.SaveChangesAsync(cancellationToken);

            return Result<EncounterResponse>.Success(
                ToResponse(encounter, new PatientSummaryResponse(
                    patient.GivenName,
                    patient.FamilyName,
                    patient.BirthNumber,
                    patient.BirthDate)));
        }

        public async Task<Result<EncounterResponse>> StartEncounterAsync(
            long id,
            CancellationToken cancellationToken)
        {
            Encounter? encounter = await _context.Encounters
                .Include(candidate => candidate.Patient)
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (encounter is null)
            {
                return Result<EncounterResponse>.NotFound();
            }

            if (encounter.DoctorId != GetUserId())
            {
                AddAuditLog(
                    AuditAction.Update,
                    "encounter",
                    encounter.Id,
                    encounter.PatientId,
                    new { operation = "start" },
                    outcome: AuditOutcome.Denied);
                await _context.SaveChangesAsync(cancellationToken);

                return Result<EncounterResponse>.Forbidden();
            }

            if (encounter.Status != EncounterStatus.Arrived)
            {
                return Result<EncounterResponse>.Conflict("Only arrived encounters can be started.");
            }

            encounter.Status = EncounterStatus.InProgress;
            encounter.StartedAt = DateTimeOffset.UtcNow;
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                AuditAction.Update,
                "encounter",
                encounter.Id,
                encounter.PatientId,
                new { status = encounter.Status });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<EncounterResponse>.Success(
                ToResponse(encounter, new PatientSummaryResponse(
                    encounter.Patient!.GivenName,
                    encounter.Patient.FamilyName,
                    encounter.Patient.BirthNumber,
                    encounter.Patient.BirthDate)));
        }

        public async Task<Result<EncounterResponse>> CancelEncounterAsync(
            long id,
            CancellationToken cancellationToken)
        {
            Encounter? encounter = await _context.Encounters
                .Include(candidate => candidate.Patient)
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (encounter is null)
            {
                return Result<EncounterResponse>.NotFound();
            }

            if (encounter.Status != EncounterStatus.Arrived)
            {
                return Result<EncounterResponse>.Conflict("Only arrived encounters can be cancelled.");
            }

            encounter.Status = EncounterStatus.Cancelled;
            Appointment? appointment = null;
            if (encounter.AppointmentId.HasValue)
            {
                appointment = await _context.Appointments
                    .FirstOrDefaultAsync(
                        candidate => candidate.Id == encounter.AppointmentId.Value,
                        cancellationToken);
                if (appointment?.Status == AppointmentStatus.Arrived)
                {
                    appointment.Status = AppointmentStatus.Booked;
                }
                else
                {
                    appointment = null;
                }
            }

            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                AuditAction.Update,
                "encounter",
                encounter.Id,
                encounter.PatientId,
                new { status = encounter.Status });

            if (appointment is not null)
            {
                AddAuditLog(
                    AuditAction.Update,
                    "appointment",
                    appointment.Id,
                    appointment.PatientId,
                    new { status = appointment.Status });
            }

            await _context.SaveChangesAsync(cancellationToken);

            return Result<EncounterResponse>.Success(
                ToResponse(encounter, new PatientSummaryResponse(
                    encounter.Patient!.GivenName,
                    encounter.Patient.FamilyName,
                    encounter.Patient.BirthNumber,
                    encounter.Patient.BirthDate)));
        }

        private void AddAuditLog(
            string action,
            string resourceType,
            long? resourceId = null,
            long? patientId = null,
            object? detail = null,
            string outcome = AuditOutcome.Success)
        {
            var httpContext = _httpContextAccessor.HttpContext
                ?? throw new InvalidOperationException("An HTTP context is required to create an audit log.");

            _context.AddAuditLog(httpContext, action, resourceType, resourceId, patientId, detail, outcome: outcome);
        }

        private long GetUserId()
        {
            return _httpContextAccessor.HttpContext?.User.GetUserId()
                ?? throw new InvalidOperationException("An HTTP context is required to identify the user.");
        }

        private static bool IsValidRange(DateTimeOffset from, DateTimeOffset to)
        {
            return from < to && to - from <= MaximumRange;
        }

        private static string? TrimToNull(string? value)
        {
            return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        }

        private static Result<T> Invalid<T>(string identifier, string errorMessage)
        {
            return Result<T>.Invalid(new ValidationError(identifier, errorMessage));
        }

        private static EncounterResponse ToResponse(
            Encounter encounter,
            PatientSummaryResponse patient)
        {
            return new EncounterResponse(
                encounter.Id,
                encounter.PatientId,
                patient,
                encounter.AppointmentId,
                encounter.DoctorId,
                encounter.NurseId,
                encounter.EncounterClass,
                encounter.Status,
                encounter.ArrivedAt,
                encounter.StartedAt,
                encounter.Reason);
        }
    }
}
