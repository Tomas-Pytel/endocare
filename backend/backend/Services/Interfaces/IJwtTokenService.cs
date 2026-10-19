using backend.Models;

namespace backend.Services.Interfaces
{
    public interface IJwtTokenService
    {
        (string Token, DateTimeOffset ExpiresAt) Create(AppUser user);
    }
}
