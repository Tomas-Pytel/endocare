using System.ComponentModel.DataAnnotations;

namespace backend.Dtos
{
    public record SlotResponse(
        long Id,
        long DoctorId,
        DateTimeOffset StartAt,
        DateTimeOffset EndAt,
        string Status);

    public record AppointmentResponse(
        long Id,
        long PatientId,
        PatientSummaryResponse Patient,
        long SlotId,
        long DoctorId,
        long BookedById,
        string Status,
        string? Reason,
        string? Note,
        DateTimeOffset CreatedAt);

    public record CreateAppointmentRequest(
        [Required] long? SlotId,
        [Required] long? PatientId,
        [MaxLength(255)] string? Reason,
        [MaxLength(255)] string? Note);

    public record UpdateAppointmentRequest(
        [MaxLength(255)] string? Reason,
        [MaxLength(255)] string? Note);
}
