using Ardalis.Result;
using backend.Dtos;

namespace backend.Services.Interfaces
{
    public interface ICodeListService
    {
        Task<Result<IEnumerable<Icd10Response>>> GetIcd10Async(
            string? search,
            int? limit,
            CancellationToken cancellationToken);
        Task<Result<IEnumerable<DrugResponse>>> GetDrugsAsync(
            string? search,
            int? limit,
            CancellationToken cancellationToken);
        Task<Result<IEnumerable<ObservationCodeResponse>>> GetObservationCodesAsync(CancellationToken cancellationToken);
        Task<Result<IEnumerable<ReferenceRangeResponse>>> GetReferenceRangesAsync(CancellationToken cancellationToken);
    }
}
