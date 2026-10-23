using backend.Data;
using backend.Dtos;
using backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;

namespace backend.Controllers.v1
{
    [Route("api/v1/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _db;
        private readonly IJwtTokenService _tokens;

        public AuthController(AppDbContext db, IJwtTokenService tokens)
        {
            _db = db;
            _tokens = tokens;
        }

        [AllowAnonymous]
        [HttpPost("login")]
        [EnableRateLimiting("login")]
        public async Task<ActionResult<LoginResponse>> Login(LoginRequest req)
        {
            var user = await _db.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Email == req.Email);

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
            return new LoginResponse(token, expires, user.Role!.Code);
        }
    }
}
