using Ardalis.Result;
using backend.Data;
using backend.Dtos;
using backend.Extensions;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;

namespace backend.Services
{
    public class UserService : IUserService
    {
        private const string PasswordCharacters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        private readonly AppDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public UserService(AppDbContext context, IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<Result<IEnumerable<UserResponse>>> GetUsersAsync(CancellationToken cancellationToken)
        {
            IEnumerable<UserResponse> users = await _context.Users
                .AsNoTracking()
                .OrderBy(user => user.FamilyName)
                .ThenBy(user => user.GivenName)
                .Select(user => new UserResponse(
                    user.Id,
                    user.Email,
                    user.GivenName,
                    user.FamilyName,
                    user.Role!.Code,
                    user.LicenseNumber,
                    user.Specialty,
                    user.Status,
                    user.LastLoginAt))
                .ToListAsync(cancellationToken);

            return Result<IEnumerable<UserResponse>>.Success(users);
        }

        public async Task<Result<IEnumerable<DoctorResponse>>> GetActiveDoctorsAsync(CancellationToken cancellationToken)
        {
            IEnumerable<DoctorResponse> doctors = await _context.Users
                .AsNoTracking()
                .Where(user => user.Role!.Code == RoleCode.Doctor && user.Status == UserStatus.Active)
                .OrderBy(user => user.FamilyName)
                .ThenBy(user => user.GivenName)
                .Select(user => new DoctorResponse(
                    user.Id,
                    user.GivenName,
                    user.FamilyName,
                    user.Specialty))
                .ToListAsync(cancellationToken);

            return Result<IEnumerable<DoctorResponse>>.Success(doctors);
        }

        public async Task<Result<CreateUserResponse>> CreateUserAsync(
            CreateUserRequest request,
            CancellationToken cancellationToken)
        {
            var email = request.Email.Trim().ToLowerInvariant();
            var emailExists = await _context.Users
                .AnyAsync(user => user.Email == email, cancellationToken);
            if (emailExists)
            {
                return Result.Conflict("A user with this email already exists.");
            }

            var role = await _context.Roles
                .FirstOrDefaultAsync(candidate => candidate.Code == request.Role, cancellationToken);
            if (role is null)
            {
                return Invalid<CreateUserResponse>("role", "The specified role does not exist.");
            }

            var initialPassword = GeneratePassword();
            var user = new AppUser
            {
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(initialPassword),
                GivenName = request.GivenName.Trim(),
                FamilyName = request.FamilyName.Trim(),
                RoleId = role.Id,
                LicenseNumber = TrimToNull(request.LicenseNumber),
                Specialty = TrimToNull(request.Specialty),
                Status = UserStatus.Active
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync(cancellationToken);

            var detail = new { email, role = role.Code };
            AddAuditLog(AuditAction.Create, user.Id, detail);
            await _context.SaveChangesAsync(cancellationToken);

            var response = ToUserResponse(user, role.Code);
            return Result<CreateUserResponse>.Created(new CreateUserResponse(response, initialPassword));
        }

        public async Task<Result<UserResponse>> UpdateUserAsync(
            long id,
            UpdateUserRequest request,
            long currentUserId,
            CancellationToken cancellationToken)
        {
            var user = await _context.Users
                .Include(candidate => candidate.Role)
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (user is null)
            {
                return Result.NotFound();
            }

            var email = request.Email.Trim().ToLowerInvariant();
            var emailExists = await _context.Users
                .AnyAsync(candidate => candidate.Id != id && candidate.Email == email, cancellationToken);
            if (emailExists)
            {
                return Result.Conflict("A user with this email already exists.");
            }

            var role = await _context.Roles
                .FirstOrDefaultAsync(candidate => candidate.Code == request.Role, cancellationToken);
            if (role is null)
            {
                return Invalid<UserResponse>("role", "The specified role does not exist.");
            }

            if (id == currentUserId && user.RoleId != role.Id)
            {
                return Invalid<UserResponse>("role", "Users cannot change their own role.");
            }

            var changedFields = new Dictionary<string, object?>();
            SetChangedField(changedFields, "email", user.Email, email, value => user.Email = value);
            var givenName = request.GivenName.Trim();
            SetChangedField(changedFields, "given_name", user.GivenName, givenName, value => user.GivenName = value);
            var familyName = request.FamilyName.Trim();
            SetChangedField(changedFields, "family_name", user.FamilyName, familyName, value => user.FamilyName = value);
            SetChangedField(changedFields, "role", user.Role!.Code, role.Code, _ => user.RoleId = role.Id);

            var licenseNumber = TrimToNull(request.LicenseNumber);
            SetChangedField(changedFields, "license_number", user.LicenseNumber, licenseNumber, value => user.LicenseNumber = value);
            var specialty = TrimToNull(request.Specialty);
            SetChangedField(changedFields, "specialty", user.Specialty, specialty, value => user.Specialty = value);

            if (changedFields.Count > 0)
            {
                await _context.SaveChangesAsync(cancellationToken);
                AddAuditLog(AuditAction.Update, user.Id, changedFields);
                await _context.SaveChangesAsync(cancellationToken);
            }

            return Result<UserResponse>.Success(ToUserResponse(user, role.Code));
        }

        public async Task<Result<UserResponse>> UpdateUserStatusAsync(
            long id,
            string status,
            long currentUserId,
            CancellationToken cancellationToken)
        {
            if (status != UserStatus.Active && status != UserStatus.Disabled)
            {
                return Invalid<UserResponse>("status", "Status must be active or disabled.");
            }

            if (id == currentUserId)
            {
                return Invalid<UserResponse>("status", "Users cannot change their own status.");
            }

            var user = await _context.Users
                .Include(candidate => candidate.Role)
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (user is null)
            {
                return Result.NotFound();
            }

            if (user.Status != status)
            {
                user.Status = status;
                await _context.SaveChangesAsync(cancellationToken);
                AddAuditLog(AuditAction.Update, user.Id, new { status });
                await _context.SaveChangesAsync(cancellationToken);
            }

            return Result<UserResponse>.Success(ToUserResponse(user, user.Role!.Code));
        }

        public async Task<Result<ResetPasswordResponse>> ResetPasswordAsync(
            long id,
            long currentUserId,
            CancellationToken cancellationToken)
        {
            if (id == currentUserId)
            {
                return Invalid<ResetPasswordResponse>("password", "Users cannot reset their own password.");
            }

            var user = await _context.Users
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (user is null)
            {
                return Result.NotFound();
            }

            var newPassword = GeneratePassword();
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(newPassword);
            AddAuditLog(AuditAction.Update, user.Id, new { password_reset = true });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<ResetPasswordResponse>.Success(new ResetPasswordResponse(newPassword));
        }

        private void AddAuditLog(string action, long resourceId, object detail)
        {
            var httpContext = _httpContextAccessor.HttpContext
                ?? throw new InvalidOperationException("An HTTP context is required to create an audit log.");

            _context.AddAuditLog(httpContext, action, "app_user", resourceId, detail: detail);
        }

        private static Result<T> Invalid<T>(string identifier, string errorMessage)
        {
            return Result<T>.Invalid(new ValidationError(identifier, errorMessage));
        }

        private static string GeneratePassword()
        {
            string password;
            do
            {
                password = RandomNumberGenerator.GetString(PasswordCharacters, 12);
            }
            while (!password.Any(char.IsLower)
                   || !password.Any(char.IsUpper)
                   || !password.Any(char.IsDigit));

            return password;
        }

        private static string? TrimToNull(string? value)
        {
            return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        }

        private static void SetChangedField<T>(
            IDictionary<string, object?> changedFields,
            string field,
            T oldValue,
            T newValue,
            Action<T> apply)
        {
            if (EqualityComparer<T>.Default.Equals(oldValue, newValue))
            {
                return;
            }

            changedFields[field] = new { old_value = oldValue, new_value = newValue };
            apply(newValue);
        }

        private static UserResponse ToUserResponse(AppUser user, string role)
        {
            return new UserResponse(
                user.Id,
                user.Email,
                user.GivenName,
                user.FamilyName,
                role,
                user.LicenseNumber,
                user.Specialty,
                user.Status,
                user.LastLoginAt);
        }
    }
}
