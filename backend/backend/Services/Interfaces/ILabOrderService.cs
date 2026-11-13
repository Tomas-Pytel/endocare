using Ardalis.Result;
using backend.Dtos;

namespace backend.Services.Interfaces
{
    public interface ILabOrderService
    {
        Task<Result<IEnumerable<LabOrderResponse>>> GetLabOrdersAsync(
            string? status,
            long? patientId,
            CancellationToken cancellationToken);

        Task<Result<LabOrderResponse>> CreateLabOrderAsync(
            CreateLabOrderRequest request,
            CancellationToken cancellationToken);

        Task<Result<LabOrderResponse>> CollectSpecimenAsync(
            long id,
            CollectSpecimenRequest request,
            CancellationToken cancellationToken);
    }
}
