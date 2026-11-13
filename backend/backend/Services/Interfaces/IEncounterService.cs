using Ardalis.Result;
using backend.Dtos;

namespace backend.Services.Interfaces
{
    public interface IEncounterService
    {
        Task<Result<IEnumerable<EncounterResponse>>> GetEncountersAsync(
            DateTimeOffset from,
            DateTimeOffset to,
            long? doctorId,
            CancellationToken cancellationToken);

        Task<Result<IEnumerable<EncounterResponse>>> GetPatientEncountersAsync(
            long patientId,
            CancellationToken cancellationToken);

        Task<Result<EncounterResponse>> CreateEncounterAsync(
            CreateEncounterRequest request,
            CancellationToken cancellationToken);

        Task<Result<EncounterResponse>> StartEncounterAsync(
            long id,
            CancellationToken cancellationToken);

        Task<Result<EncounterResponse>> CancelEncounterAsync(
            long id,
            CancellationToken cancellationToken);
    }
}
