using Ardalis.Result;
using backend.Dtos;

namespace backend.Services.Interfaces
{
    public interface IPatientService
    {
        Task<Result<PatientListResponse>> GetPatientsAsync(
            string? search,
            bool? active,
            string? insurerCode,
            int? page,
            int? pageSize,
            CancellationToken cancellationToken);
        Task<Result<PatientResponse>> GetPatientAsync(long id, CancellationToken cancellationToken);
        Task<Result<PatientResponse>> CreatePatientAsync(
            CreatePatientRequest request,
            CancellationToken cancellationToken);
        Task<Result<PatientResponse>> UpdatePatientAsync(
            long id,
            UpdatePatientRequest request,
            CancellationToken cancellationToken);
        Task<Result<PatientResponse>> GrantConsentAsync(
            long id,
            string scope,
            CancellationToken cancellationToken);
        Task<Result<PatientResponse>> WithdrawConsentAsync(
            long id,
            string scope,
            CancellationToken cancellationToken);
    }
}
