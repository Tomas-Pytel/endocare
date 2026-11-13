using System.ComponentModel.DataAnnotations;

namespace backend.Dtos
{
    public record LabOrderResponse(
        long Id,
        long PatientId,
        PatientSummaryResponse Patient,
        long EncounterId,
        long RequesterId,
        string Status,
        string Priority,
        bool Fasting,
        DateTimeOffset RequestedAt,
        string? SpecimenBarcode,
        DateTimeOffset? CollectedAt,
        long? CollectedById,
        short[] CodeIds);

    public record CreateLabOrderRequest(
        [Required] long? EncounterId,
        [Required][MinLength(1)] List<short>? CodeIds,
        [Required] string? Priority,
        bool Fasting);

    public record CollectSpecimenRequest(
        [Required][MaxLength(50)] string? SpecimenBarcode);
}
