using System.ComponentModel.DataAnnotations;

namespace backend.Dtos
{
    public record ClinicalDocumentContentDto(
        [MaxLength(10000)] string? Anamnesis,
        [MaxLength(10000)] string? Objective,
        [MaxLength(10000)] string? Evaluation,
        [MaxLength(10000)] string? Recommendations,
        UsgContentDto? Usg);

    public record UsgContentDto(
        decimal? RightLobeVolMl,
        decimal? LeftLobeVolMl,
        [Range(1, 5)] short? Tirads,
        [MaxLength(4000)] string? Findings);

    public record PrescriptionItemRequest(
        [Required] int? DrugId,
        [Required][MaxLength(255)] string? DosageText,
        [Required][Range(1, 99)] short? Packs,
        bool IsChronic,
        long? PreviousRequestId);

    public record SaveClinicalDocumentRequest(
        [Required] ClinicalDocumentContentDto? Content,
        [Required] List<int>? Icd10Ids,
        [Required] List<PrescriptionItemRequest>? Prescriptions);

    public record CreateAmendmentRequest(
        [Required][MaxLength(4000)] string? Note);

    public record ClinicalDocumentResponse(
        long Id,
        long PatientId,
        PatientSummaryResponse Patient,
        long EncounterId,
        long AuthorId,
        string AuthorName,
        long? PreviousId,
        string Status,
        ClinicalDocumentContentDto Content,
        IReadOnlyList<int> Icd10Ids,
        IReadOnlyList<Icd10Response> Diagnoses,
        IReadOnlyList<PrescriptionItemResponse> Prescriptions,
        DateTimeOffset? SignedAt,
        int Version,
        DateTimeOffset CreatedAt);

    public record ClinicalDocumentListResponse(
        IReadOnlyList<ClinicalDocumentResponse> Items,
        int TotalCount);

    public record PrescriptionItemResponse(
        int DrugId,
        DrugResponse Drug,
        string? DosageText,
        short? Packs,
        bool IsChronic,
        long? PreviousRequestId);

    public record ConditionResponse(
        long Id,
        long PatientId,
        int Icd10Id,
        Icd10Response Icd10,
        string ClinicalStatus,
        DateOnly? OnsetDate,
        string? Note,
        long RecordedById,
        DateTimeOffset RecordedAt,
        DateTimeOffset? ResolvedAt);

    public record MedicationRequestResponse(
        long Id,
        long PatientId,
        long EncounterId,
        long PrescriberId,
        int DrugId,
        DrugResponse Drug,
        long? PreviousRequestId,
        string Status,
        string DosageText,
        short Packs,
        bool IsChronic,
        DateTimeOffset CreatedAt);
}
