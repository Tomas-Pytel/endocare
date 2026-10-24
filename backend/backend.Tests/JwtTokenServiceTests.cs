using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using backend.Models;
using backend.Services;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace backend.Tests;

public class JwtTokenServiceTests
{
    private const string SigningKey = "01234567890123456789012345678901";
    private const string WrongSigningKey = "abcdefghijklmnopqrstuvwxyz123456";

    [Fact]
    public void Create_IncludesExpectedClaims()
    {
        var (service, settings, user) = CreateServiceAndUser();
        var (token, _) = service.Create(user);

        var principal = ValidateToken(token, settings, SigningKey);

        Assert.Equal(user.Role!.Code, principal.FindFirst(ClaimTypes.Role)?.Value);
        Assert.Equal(user.Email, principal.FindFirst(ClaimTypes.Email)?.Value);
        Assert.Equal($"{user.GivenName} {user.FamilyName}", principal.FindFirst(ClaimTypes.Name)?.Value);
        Assert.Equal(user.Id.ToString(), principal.FindFirst(ClaimTypes.NameIdentifier)?.Value);
    }

    [Fact]
    public void Create_SetsExpirationFromConfiguredMinutes()
    {
        var (service, settings, user) = CreateServiceAndUser();
        var beforeCreate = DateTimeOffset.UtcNow;

        var (_, expiresAt) = service.Create(user);

        var afterCreate = DateTimeOffset.UtcNow;
        Assert.InRange(
            expiresAt,
            beforeCreate.AddMinutes(settings.ExpiresMinutes).AddSeconds(-2),
            afterCreate.AddMinutes(settings.ExpiresMinutes).AddSeconds(2));
    }

    [Fact]
    public void Create_TokenValidatesWithConfiguredSigningKey()
    {
        var (service, settings, user) = CreateServiceAndUser();
        var (token, _) = service.Create(user);

        var principal = ValidateToken(token, settings, SigningKey);

        Assert.NotEmpty(principal.Claims);
    }

    [Fact]
    public void Create_TokenDoesNotValidateWithDifferentSigningKey()
    {
        var (service, settings, user) = CreateServiceAndUser();
        var (token, _) = service.Create(user);

        Assert.ThrowsAny<SecurityTokenException>(
            () => ValidateToken(token, settings, WrongSigningKey));
    }

    private static (JwtTokenService Service, JwtSettings Settings, AppUser User) CreateServiceAndUser()
    {
        var settings = new JwtSettings
        {
            Issuer = "EndoCare.Tests",
            Audience = "EndoCare.Tests.Client",
            Key = SigningKey,
            ExpiresMinutes = 30
        };

        var user = new AppUser
        {
            Id = 42,
            Email = "doctor@example.test",
            GivenName = "Test",
            FamilyName = "Doctor",
            Role = new Role { Code = "DOCTOR" }
        };

        return (new JwtTokenService(Options.Create(settings)), settings, user);
    }

    private static ClaimsPrincipal ValidateToken(string token, JwtSettings settings, string signingKey)
    {
        var validationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = settings.Issuer,
            ValidateAudience = true,
            ValidAudience = settings.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };

        return new JwtSecurityTokenHandler().ValidateToken(token, validationParameters, out _);
    }
}
