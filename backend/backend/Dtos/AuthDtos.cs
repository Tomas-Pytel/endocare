using System.ComponentModel.DataAnnotations;

namespace backend.Dtos
{
    public record LoginRequest(string Email, string Password);
    public record ChangePasswordRequest(
        [Required] string CurrentPassword,
        [Required][MinLength(8)][MaxLength(72)] string NewPassword);
    public record LoginResponse(
        DateTimeOffset ExpiresAt,
        string Role,
        string GivenName,
        string FamilyName);
    public record MeResponse(string Id, string Name, string Email, string Role);

    public static class AuthCookie
    {
        public const string Name = "endocare_auth";
    }
}
