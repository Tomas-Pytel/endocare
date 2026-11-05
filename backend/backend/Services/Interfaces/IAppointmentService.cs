using Ardalis.Result;
using backend.Dtos;

namespace backend.Services.Interfaces
{
    public interface IAppointmentService
    {
        Task<Result<IEnumerable<SlotResponse>>> GetSlotsAsync(
            long? doctorId,
            DateTimeOffset from,
            DateTimeOffset to,
            CancellationToken cancellationToken);

        Task<Result<IEnumerable<AppointmentResponse>>> GetAppointmentsAsync(
            DateTimeOffset from,
            DateTimeOffset to,
            long? doctorId,
            CancellationToken cancellationToken);

        Task<Result<AppointmentResponse>> CreateAppointmentAsync(
            CreateAppointmentRequest request,
            CancellationToken cancellationToken);

        Task<Result<AppointmentResponse>> UpdateAppointmentAsync(
            long id,
            UpdateAppointmentRequest request,
            CancellationToken cancellationToken);

        Task<Result<AppointmentResponse>> CancelAppointmentAsync(
            long id,
            CancellationToken cancellationToken);

        Task<Result<AppointmentResponse>> MarkNoShowAsync(
            long id,
            CancellationToken cancellationToken);
    }
}
