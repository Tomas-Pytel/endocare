namespace backend.Dtos
{
    public record LoginRequest(string Email, string Password);
    public record LoginResponse(string Token, DateTimeOffset ExpiresAt, string Role);
}
