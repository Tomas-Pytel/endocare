using Ardalis.Result;
using backend.Dtos;

namespace backend.Services.Interfaces
{
    public interface IClinicalDocumentService
    {
        Task<Result<IReadOnlyList<ClinicalDocumentResponse>>> GetClinicalDocumentsAsync(
            long? encounterId,
            long? patientId,
            long? authorId,
            CancellationToken cancellationToken);

        Task<Result<ClinicalDocumentListResponse>> GetMyClinicalDocumentsAsync(
            string? search,
            int? page,
            int? pageSize,
            CancellationToken cancellationToken);

        Task<Result<ClinicalDocumentResponse>> CreateAmendmentAsync(
            long documentId,
            CreateAmendmentRequest request,
            CancellationToken cancellationToken);

        Task<Result<ClinicalDocumentResponse>> SaveDraftAsync(
            long encounterId,
            SaveClinicalDocumentRequest request,
            CancellationToken cancellationToken);

        Task<Result<ClinicalDocumentResponse>> FinishEncounterAsync(
            long encounterId,
            SaveClinicalDocumentRequest request,
            CancellationToken cancellationToken);

        Task<Result<IReadOnlyList<ConditionResponse>>> GetPatientConditionsAsync(
            long patientId,
            CancellationToken cancellationToken);

        Task<Result<IReadOnlyList<MedicationRequestResponse>>> GetPatientMedicationRequestsAsync(
            long patientId,
            CancellationToken cancellationToken);
    }
}
