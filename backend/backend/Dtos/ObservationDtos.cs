using System.ComponentModel.DataAnnotations;

namespace backend.Dtos
{
    public record ObservationResponse(
        long Id,
        long PatientId,
        long? EncounterId,
        long? LabOrderId,
        short CodeId,
        string Code,
        decimal? ValueNum,
        DateTimeOffset EffectiveAt,
        DateTimeOffset IssuedAt,
        string Status,
        string? Interpretation,
        decimal? RefLow,
        decimal? RefHigh,
        long? PerformerId);

    public record RecordObservationItem(
        [Required] short? CodeId,
        [Required][Range(typeof(decimal), "0.0001", "9999999999",
            ParseLimitsInInvariantCulture = true,
            ConvertValueInInvariantCulture = true)] decimal? ValueNum);

    public record RecordVitalsRequest(
        [Required][MinLength(1)] List<RecordObservationItem>? Items);

    public record RecordLabResultsRequest(
        [Required][MinLength(1)] List<RecordObservationItem>? Items);
}
