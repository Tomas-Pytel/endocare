using System.ComponentModel.DataAnnotations;

namespace backend.Dtos
{
    public record UserResponse(
        long Id,
        string Email,
        string GivenName,
        string FamilyName,
        string Role,
        string? LicenseNumber,
        string? Specialty,
        string Status,
        DateTimeOffset? LastLoginAt);

    public record DoctorResponse(
        long Id,
        string GivenName,
        string FamilyName,
        string? Specialty);

    public record CreateUserRequest(
        [Required][EmailAddress][MaxLength(255)]
        string Email,
        [Required][MaxLength(100)]
        string GivenName,
        [Required][MaxLength(100)]
        string FamilyName,
        [Required]
        string Role,
        [MaxLength(20)]
        string? LicenseNumber,
        [MaxLength(100)]
        string? Specialty);

    public record UpdateUserRequest(
        [Required][EmailAddress][MaxLength(255)]
        string Email,
        [Required][MaxLength(100)]
        string GivenName,
        [Required][MaxLength(100)]
        string FamilyName,
        [Required]
        string Role,
        [MaxLength(20)]
        string? LicenseNumber,
        [MaxLength(100)]
        string? Specialty);

    public record UpdateUserStatusRequest(
        [Required] string Status);

    public record CreateUserResponse(UserResponse User, string InitialPassword);

    public record ResetPasswordResponse(string NewPassword);
}
