using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace backend.Extensions
{
    public static class ClaimsPrincipalExtensions
    {
        public static long GetUserId(this ClaimsPrincipal user)
        {
            var id = user.FindFirstValue(ClaimTypes.NameIdentifier)
                     ?? user.FindFirstValue(JwtRegisteredClaimNames.Sub);

            if (long.TryParse(id, out var userId))
            {
                return userId;
            }

            throw new InvalidOperationException("The authenticated user does not have a valid ID claim.");
        }
    }
}
