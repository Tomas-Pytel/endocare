using Ardalis.Result;
using backend.Data;
using backend.Dtos;
using backend.Extensions;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace backend.Services
{
    public class AppointmentService : IAppointmentService
    {
        private const string ActiveSlotConstraint = "uq_appointment_active_slot";
        private static readonly TimeSpan MaximumRange = TimeSpan.FromDays(31);

        private readonly AppDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public AppointmentService(AppDbContext context, IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<Result<IEnumerable<SlotResponse>>> GetSlotsAsync(
            long? doctorId,
            DateTimeOffset from,
            DateTimeOffset to,
            CancellationToken cancellationToken)
        {
            from = from.ToUniversalTime();
            to = to.ToUniversalTime();

            if (!doctorId.HasValue)
            {
                return Invalid<IEnumerable<SlotResponse>>(
                    "doctor_id",
                    "The doctor_id query parameter is required.");
            }

            if (!IsValidRange(from, to))
            {
                return Invalid<IEnumerable<SlotResponse>>(
                    "from",
                    "The date range must be positive and no longer than 31 days.");
            }

            List<SlotResponse> slots = await _context.Slots
                .AsNoTracking()
                .Where(slot => slot.DoctorId == doctorId.Value
                    && slot.StartAt >= from
                    && slot.StartAt < to)
                .OrderBy(slot => slot.StartAt)
                .Select(slot => new SlotResponse(
                    slot.Id,
                    slot.DoctorId,
                    slot.StartAt,
                    slot.EndAt,
                    slot.Status))
                .ToListAsync(cancellationToken);

            return Result<IEnumerable<SlotResponse>>.Success(slots);
        }

        public async Task<Result<IEnumerable<AppointmentResponse>>> GetAppointmentsAsync(
            DateTimeOffset from,
            DateTimeOffset to,
            long? doctorId,
            CancellationToken cancellationToken)
        {
            from = from.ToUniversalTime();
            to = to.ToUniversalTime();

            if (!IsValidRange(from, to))
            {
                return Invalid<IEnumerable<AppointmentResponse>>(
                    "from",
                    "The date range must be positive and no longer than 31 days.");
            }

            IQueryable<Appointment> query = _context.Appointments
                .AsNoTracking()
                .Where(appointment => appointment.Slot!.StartAt >= from
                    && appointment.Slot.StartAt < to);

            if (doctorId.HasValue)
            {
                query = query.Where(appointment => appointment.Slot!.DoctorId == doctorId.Value);
            }

            List<AppointmentResponse> appointments = await query
                .OrderBy(appointment => appointment.Slot!.StartAt)
                .Select(appointment => ToResponse(
                    appointment,
                    appointment.Slot!.DoctorId,
                    new PatientSummaryResponse(
                        appointment.Patient!.GivenName,
                        appointment.Patient.FamilyName,
                        appointment.Patient.BirthNumber,
                        appointment.Patient.BirthDate)))
                .ToListAsync(cancellationToken);

            AddAuditLog(AuditAction.Read, "appointment");
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IEnumerable<AppointmentResponse>>.Success(appointments);
        }

        public async Task<Result<AppointmentResponse>> CreateAppointmentAsync(
            CreateAppointmentRequest request,
            CancellationToken cancellationToken)
        {
            Slot? slot = await _context.Slots
                .FirstOrDefaultAsync(candidate => candidate.Id == request.SlotId, cancellationToken);
            if (slot is null)
            {
                return Result<AppointmentResponse>.NotFound();
            }

            if (slot.StartAt <= DateTimeOffset.UtcNow)
            {
                return Invalid<AppointmentResponse>("slot_id", "The slot has already started.");
            }

            if (slot.Status != SlotStatus.Free)
            {
                return Result<AppointmentResponse>.Conflict("The slot is not available.");
            }

            Patient? patient = await _context.Patients
                .FirstOrDefaultAsync(candidate => candidate.Id == request.PatientId, cancellationToken);
            if (patient is null)
            {
                return Result<AppointmentResponse>.NotFound();
            }

            if (!patient.Active)
            {
                return Invalid<AppointmentResponse>("patient_id", "The patient is not active.");
            }

            var appointment = new Appointment
            {
                PatientId = patient.Id,
                SlotId = slot.Id,
                BookedById = GetCurrentUserId(),
                Reason = TrimToNull(request.Reason),
                Note = TrimToNull(request.Note)
            };

            slot.Status = SlotStatus.Busy;
            _context.Appointments.Add(appointment);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException exception) when (IsActiveSlotConflict(exception))
            {
                return Result<AppointmentResponse>.Conflict("The slot already has an active appointment.");
            }

            AddAuditLog(
                AuditAction.Create,
                "appointment",
                appointment.Id,
                appointment.PatientId);
            await _context.SaveChangesAsync(cancellationToken);

            return Result<AppointmentResponse>.Created(
                ToResponse(
                    appointment,
                    slot.DoctorId,
                    new PatientSummaryResponse(
                        patient.GivenName,
                        patient.FamilyName,
                        patient.BirthNumber,
                        patient.BirthDate)));
        }

        public async Task<Result<AppointmentResponse>> CancelAppointmentAsync(
            long id,
            CancellationToken cancellationToken)
        {
            Appointment? appointment = await _context.Appointments
                .Include(candidate => candidate.Slot)
                .Include(candidate => candidate.Patient)
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (appointment is null)
            {
                return Result<AppointmentResponse>.NotFound();
            }

            if (appointment.Status != AppointmentStatus.Booked)
            {
                return Result<AppointmentResponse>.Conflict("Only booked appointments can be cancelled.");
            }

            appointment.Status = AppointmentStatus.Cancelled;
            appointment.Slot!.Status = SlotStatus.Free;
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                AuditAction.Update,
                "appointment",
                appointment.Id,
                appointment.PatientId,
                new { status = appointment.Status });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<AppointmentResponse>.Success(
                ToResponse(appointment, appointment.Slot!.DoctorId, new PatientSummaryResponse(
                    appointment.Patient!.GivenName,
                    appointment.Patient.FamilyName,
                    appointment.Patient.BirthNumber,
                    appointment.Patient.BirthDate)));
        }

        public async Task<Result<AppointmentResponse>> UpdateAppointmentAsync(
            long id,
            UpdateAppointmentRequest request,
            CancellationToken cancellationToken)
        {
            Appointment? appointment = await _context.Appointments
                .Include(candidate => candidate.Slot)
                .Include(candidate => candidate.Patient)
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (appointment is null)
            {
                return Result<AppointmentResponse>.NotFound();
            }

            if (appointment.Status != AppointmentStatus.Booked)
            {
                return Result<AppointmentResponse>.Conflict("Only booked appointments can be edited.");
            }

            string? reason = TrimToNull(request.Reason);
            string? note = TrimToNull(request.Note);
            var changedFields = new Dictionary<string, object?>();

            if (appointment.Reason != reason)
            {
                appointment.Reason = reason;
                changedFields["reason"] = reason;
            }

            if (appointment.Note != note)
            {
                appointment.Note = note;
                changedFields["note"] = note;
            }

            if (changedFields.Count > 0)
            {
                await _context.SaveChangesAsync(cancellationToken);
                AddAuditLog(
                    AuditAction.Update,
                    "appointment",
                    appointment.Id,
                    appointment.PatientId,
                    changedFields);
                await _context.SaveChangesAsync(cancellationToken);
            }

            return Result<AppointmentResponse>.Success(
                ToResponse(appointment, appointment.Slot!.DoctorId, new PatientSummaryResponse(
                    appointment.Patient!.GivenName,
                    appointment.Patient.FamilyName,
                    appointment.Patient.BirthNumber,
                    appointment.Patient.BirthDate)));
        }

        public async Task<Result<AppointmentResponse>> MarkNoShowAsync(
            long id,
            CancellationToken cancellationToken)
        {
            Appointment? appointment = await _context.Appointments
                .Include(candidate => candidate.Slot)
                .Include(candidate => candidate.Patient)
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (appointment is null)
            {
                return Result<AppointmentResponse>.NotFound();
            }

            if (appointment.Status != AppointmentStatus.Booked)
            {
                return Result<AppointmentResponse>.Conflict("Only booked appointments can be marked as no-show.");
            }

            if (appointment.Slot!.StartAt > DateTimeOffset.UtcNow)
            {
                return Invalid<AppointmentResponse>("id", "A future appointment cannot be marked as no-show.");
            }

            appointment.Status = AppointmentStatus.NoShow;
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                AuditAction.Update,
                "appointment",
                appointment.Id,
                appointment.PatientId,
                new { status = appointment.Status });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<AppointmentResponse>.Success(
                ToResponse(appointment, appointment.Slot!.DoctorId, new PatientSummaryResponse(
                    appointment.Patient!.GivenName,
                    appointment.Patient.FamilyName,
                    appointment.Patient.BirthNumber,
                    appointment.Patient.BirthDate)));
        }

        private long GetCurrentUserId()
        {
            var httpContext = _httpContextAccessor.HttpContext
                ?? throw new InvalidOperationException("An HTTP context is required to create an appointment.");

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

        private static bool IsValidRange(DateTimeOffset from, DateTimeOffset to)
        {
            return from < to && to - from <= MaximumRange;
        }

        private static bool IsActiveSlotConflict(DbUpdateException exception)
        {
            return exception.InnerException is PostgresException
            {
                SqlState: "23505",
                ConstraintName: ActiveSlotConstraint
            };
        }

        private static string? TrimToNull(string? value)
        {
            return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        }

        private static Result<T> Invalid<T>(string identifier, string errorMessage)
        {
            return Result<T>.Invalid(new ValidationError(identifier, errorMessage));
        }

        private static AppointmentResponse ToResponse(
            Appointment appointment,
            long doctorId,
            PatientSummaryResponse patient)
        {
            return new AppointmentResponse(
                appointment.Id,
                appointment.PatientId,
                patient,
                appointment.SlotId,
                doctorId,
                appointment.BookedById,
                appointment.Status,
                appointment.Reason,
                appointment.Note,
                appointment.CreatedAt);
        }
    }
}
