using System.ComponentModel.DataAnnotations;

namespace backend.Dtos
{
    public record EncounterResponse(
        long Id,
        long PatientId,
        PatientSummaryResponse Patient,
        long? AppointmentId,
        long? DoctorId,
        long? NurseId,
        string Class,
        string Status,
        DateTimeOffset ArrivedAt,
        DateTimeOffset? StartedAt,
        string? Reason);

    public record CreateEncounterRequest(
        [Required] long? PatientId,
        [Required] long? DoctorId,
        long? AppointmentId,
        [MaxLength(255)] string? Reason);
}
