namespace backend.Dtos
{
    public record Icd10Response(int Id, string Code, string DisplaySk, string? DualCodingMark);
    public record DrugResponse(
        int Id,
        string SuklCode,
        string Name,
        string? Supplement,
        string? AtcCode,
        string? ActiveSubstance,
        string? Strength,
        bool IsActive);
    public record ObservationCodeResponse(
        short Id,
        string Code,
        string DisplaySk,
        string Category,
        string? Unit,
        short? Decimals);
    public record ReferenceRangeResponse(
        int Id,
        short CodeId,
        string? Sex,
        int AgeMinDays,
        int? AgeMaxDays,
        decimal? Low,
        decimal? High);
}
