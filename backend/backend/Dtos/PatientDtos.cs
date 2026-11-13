using System.ComponentModel.DataAnnotations;

namespace backend.Dtos
{
    public record AddressDto(string? Street, string? City, string? PostalCode, string? Country);

    public record PatientConsentResponse(string Scope, DateTimeOffset GrantedAt);

    public record PatientSummaryResponse(
        string GivenName,
        string FamilyName,
        string? BirthNumber,
        DateOnly BirthDate);

    public record PatientResponse(
        long Id,
        string? BirthNumber,
        string GivenName,
        string FamilyName,
        DateOnly BirthDate,
        string Sex,
        string? InsurerCode,
        string? Phone,
        string? Email,
        AddressDto? Address,
        bool Active,
        DateTimeOffset CreatedAt,
        IEnumerable<PatientConsentResponse> Consents);

    public record PatientListResponse(IReadOnlyList<PatientResponse> Items, int TotalCount);

    public record CreatePatientRequest(
        [Required][MaxLength(100)] string GivenName,
        [Required][MaxLength(100)] string FamilyName,
        [Required] DateOnly? BirthDate,
        [Required] string Sex,
        [MaxLength(11)] string? BirthNumber,
        string? InsurerCode,
        [MaxLength(30)] string? Phone,
        [EmailAddress][MaxLength(255)] string? Email,
        AddressDto? Address,
        IEnumerable<string>? ConsentScopes);

    public record UpdatePatientRequest(
        [Required][MaxLength(100)] string GivenName,
        [Required][MaxLength(100)] string FamilyName,
        [Required] DateOnly? BirthDate,
        [Required] string Sex,
        [MaxLength(11)] string? BirthNumber,
        string? InsurerCode,
        [MaxLength(30)] string? Phone,
        [EmailAddress][MaxLength(255)] string? Email,
        AddressDto? Address);

    public record GrantConsentRequest([Required] string Scope);
}
