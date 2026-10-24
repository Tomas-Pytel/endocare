using backend.Data;
using backend.Dtos;
using backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace backend.Controllers.v1
{
    [Route("api/v1/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _db;
        private readonly IJwtTokenService _tokens;
        private readonly IHostEnvironment _environment;

        public AuthController(
            AppDbContext db,
            IJwtTokenService tokens,
            IHostEnvironment environment)
        {
            _db = db;
            _tokens = tokens;
            _environment = environment;
        }

        [AllowAnonymous]
        [HttpPost("login")]
        [EnableRateLimiting("login")]
        public async Task<ActionResult<LoginResponse>> Login(LoginRequest req)
        {
            var email = req.Email.Trim().ToLowerInvariant();
            var user = await _db.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Email == email);

            var ok = user is not null
                     && user.Status == UserStatus.Active
                     && BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash);

            _db.AuditLogs.Add(new AuditLog
            {
                ActorUserId = user?.Id,
                ActorRole = user?.Role?.Code,
                Action = ok ? AuditAction.Login : AuditAction.LoginFailed,
                Outcome = ok ? AuditOutcome.Success : AuditOutcome.Denied,
                IpAddress = HttpContext.Connection.RemoteIpAddress
            });

            if (!ok)
            {
                await _db.SaveChangesAsync();
                return Unauthorized(new { message = "Nesprávny e-mail alebo heslo." });
            }

            user!.LastLoginAt = DateTimeOffset.UtcNow;
            await _db.SaveChangesAsync();

            var (token, expires) = _tokens.Create(user);
            Response.Cookies.Append(AuthCookie.Name, token, CreateAuthCookieOptions(expires));
            return new LoginResponse(expires, user.Role!.Code, user.GivenName, user.FamilyName);
        }

        [AllowAnonymous]
        [HttpPost("logout")]
        public IActionResult Logout()
        {
            Response.Cookies.Delete(AuthCookie.Name, CreateAuthCookieOptions());
            return NoContent();
        }

        [HttpGet("me")]
        public ActionResult<MeResponse> Me()
        {
            var id = User.FindFirstValue(ClaimTypes.NameIdentifier)
                     ?? User.FindFirstValue(JwtRegisteredClaimNames.Sub);
            var name = User.FindFirstValue(ClaimTypes.Name);
            var email = User.FindFirstValue(ClaimTypes.Email);
            var role = User.FindFirstValue(ClaimTypes.Role);

            if (id is null || name is null || email is null || role is null)
            {
                return Unauthorized();
            }

            return new MeResponse(id, name, email, role);
        }

        private CookieOptions CreateAuthCookieOptions(DateTimeOffset? expires = null)
        {
            return new CookieOptions
            {
                HttpOnly = true,
                SameSite = SameSiteMode.Lax,
                Secure = !_environment.IsDevelopment(),
                Path = "/",
                Expires = expires
            };
        }
    }
}
