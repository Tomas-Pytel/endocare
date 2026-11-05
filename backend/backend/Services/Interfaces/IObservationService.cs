using Ardalis.Result;
using backend.Dtos;

namespace backend.Services.Interfaces
{
    public interface IObservationService
    {
        Task<Result<IEnumerable<ObservationResponse>>> RecordVitalsAsync(
            long encounterId,
            RecordVitalsRequest request,
            CancellationToken cancellationToken);

        Task<Result<IEnumerable<ObservationResponse>>> RecordLabResultsAsync(
            long labOrderId,
            RecordLabResultsRequest request,
            CancellationToken cancellationToken);

        Task<Result<IEnumerable<ObservationResponse>>> GetPatientObservationsAsync(
            long patientId,
            string? category,
            CancellationToken cancellationToken);
    }
}
