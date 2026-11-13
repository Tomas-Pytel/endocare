using Ardalis.Result;
using backend.Dtos;

namespace backend.Services.Interfaces
{
    public interface IUserService
    {
        Task<Result<IEnumerable<UserResponse>>> GetUsersAsync(CancellationToken cancellationToken);
        Task<Result<IEnumerable<DoctorResponse>>> GetActiveDoctorsAsync(CancellationToken cancellationToken);
        Task<Result<CreateUserResponse>> CreateUserAsync(CreateUserRequest request, CancellationToken cancellationToken);
        Task<Result<UserResponse>> UpdateUserAsync(long id, UpdateUserRequest request, long currentUserId, CancellationToken cancellationToken);
        Task<Result<UserResponse>> UpdateUserStatusAsync(long id, string status, long currentUserId, CancellationToken cancellationToken);
        Task<Result<ResetPasswordResponse>> ResetPasswordAsync(long id, long currentUserId, CancellationToken cancellationToken);
    }
}
