using System.Text.RegularExpressions;
using Ardalis.Result;
using backend.Data;
using backend.Dtos;
using backend.Extensions;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace backend.Services
{
    public class PatientService : IPatientService
    {
        private static readonly Regex BirthNumberPattern = new(@"^\d{6}/\d{3,4}$", RegexOptions.Compiled);

        private readonly AppDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public PatientService(AppDbContext context, IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<Result<IEnumerable<PatientResponse>>> GetPatientsAsync(
            CancellationToken cancellationToken)
        {
            List<Patient> patients = await _context.Patients
                .AsNoTracking()
                .OrderBy(patient => patient.FamilyName)
                .ThenBy(patient => patient.GivenName)
                .ToListAsync(cancellationToken);

            var patientIds = patients.Select(patient => patient.Id).ToArray();
            List<PatientConsent> consents = await _context.PatientConsents
                .AsNoTracking()
                .Where(consent => patientIds.Contains(consent.PatientId) && consent.WithdrawnAt == null)
                .OrderBy(consent => consent.Scope)
                .ToListAsync(cancellationToken);

            var consentsByPatient = consents
                .GroupBy(consent => consent.PatientId)
                .ToDictionary(group => group.Key, group => group.Select(ToConsentResponse).ToArray());

            IEnumerable<PatientResponse> responses = patients.Select(patient =>
                ToPatientResponse(
                    patient,
                    consentsByPatient.TryGetValue(patient.Id, out var patientConsents)
                        ? patientConsents
                        : Array.Empty<PatientConsentResponse>()));

            AddAuditLog(AuditAction.Read, "patient");
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IEnumerable<PatientResponse>>.Success(responses);
        }

        public async Task<Result<PatientResponse>> GetPatientAsync(
            long id,
            CancellationToken cancellationToken)
        {
            Patient? patient = await _context.Patients
                .AsNoTracking()
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (patient is null)
            {
                return Result.NotFound();
            }

            AddAuditLog(AuditAction.Read, "patient", id, id);
            await _context.SaveChangesAsync(cancellationToken);

            return Result<PatientResponse>.Success(
                await GetPatientResponseAsync(patient, cancellationToken));
        }

        public async Task<Result<PatientResponse>> CreatePatientAsync(
            CreatePatientRequest request,
            CancellationToken cancellationToken)
        {
            var birthNumber = TrimToNull(request.BirthNumber);
            var insurerCode = TrimToNull(request.InsurerCode);
            var validationError = ValidatePatientFields(
                request.BirthDate!.Value,
                request.Sex,
                birthNumber,
                insurerCode);
            if (validationError is not null)
            {
                return Result<PatientResponse>.Invalid(validationError);
            }

            string[] consentScopes = (request.ConsentScopes ?? Array.Empty<string>())
                .Distinct()
                .ToArray();
            foreach (string scope in consentScopes)
            {
                if (!IsValidScope(scope))
                {
                    return Invalid<PatientResponse>("scope", "The specified consent scope is invalid.");
                }
            }

            if (birthNumber is not null
                && await _context.Patients.AsNoTracking()
                    .AnyAsync(patient => patient.BirthNumber == birthNumber, cancellationToken))
            {
                return Result.Conflict("A patient with this birth number already exists.");
            }

            var patient = new Patient
            {
                BirthNumber = birthNumber,
                GivenName = request.GivenName.Trim(),
                FamilyName = request.FamilyName.Trim(),
                BirthDate = request.BirthDate!.Value,
                Sex = request.Sex,
                InsurerCode = insurerCode,
                Phone = TrimToNull(request.Phone),
                Email = TrimToNull(request.Email),
                Address = ToAddress(request.Address)
            };

            _context.Patients.Add(patient);
            await _context.SaveChangesAsync(cancellationToken);

            var consents = consentScopes.Select(scope => new PatientConsent
            {
                PatientId = patient.Id,
                Scope = scope
            }).ToArray();
            _context.PatientConsents.AddRange(consents);
            AddAuditLog(
                AuditAction.Create,
                "patient",
                patient.Id,
                patient.Id,
                new { consent_scopes = consentScopes });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<PatientResponse>.Success(
                await GetPatientResponseAsync(patient, cancellationToken));
        }

        public async Task<Result<PatientResponse>> UpdatePatientAsync(
            long id,
            UpdatePatientRequest request,
            CancellationToken cancellationToken)
        {
            Patient? patient = await _context.Patients
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (patient is null)
            {
                return Result.NotFound();
            }

            var birthNumber = TrimToNull(request.BirthNumber);
            var insurerCode = TrimToNull(request.InsurerCode);
            var validationError = ValidatePatientFields(
                request.BirthDate!.Value,
                request.Sex,
                birthNumber,
                insurerCode);
            if (validationError is not null)
            {
                return Result<PatientResponse>.Invalid(validationError);
            }

            if (birthNumber is not null
                && await _context.Patients.AsNoTracking()
                    .AnyAsync(
                        candidate => candidate.Id != id && candidate.BirthNumber == birthNumber,
                        cancellationToken))
            {
                return Result.Conflict("A patient with this birth number already exists.");
            }

            var changedFields = new List<string>();
            SetChangedField(changedFields, "birth_number", patient.BirthNumber, birthNumber,
                value => patient.BirthNumber = value);
            SetChangedField(changedFields, "given_name", patient.GivenName, request.GivenName.Trim(),
                value => patient.GivenName = value);
            SetChangedField(changedFields, "family_name", patient.FamilyName, request.FamilyName.Trim(),
                value => patient.FamilyName = value);
            SetChangedField(changedFields, "birth_date", patient.BirthDate, request.BirthDate!.Value,
                value => patient.BirthDate = value);
            SetChangedField(changedFields, "sex", patient.Sex, request.Sex,
                value => patient.Sex = value);
            SetChangedField(changedFields, "insurer_code", patient.InsurerCode, insurerCode,
                value => patient.InsurerCode = value);
            SetChangedField(changedFields, "phone", patient.Phone, TrimToNull(request.Phone),
                value => patient.Phone = value);
            SetChangedField(changedFields, "email", patient.Email, TrimToNull(request.Email),
                value => patient.Email = value);

            AddressDto? oldAddress = ToAddressDto(patient.Address);
            AddressDto? newAddress = NormalizeAddress(request.Address);
            SetChangedField(changedFields, "address", oldAddress, newAddress,
                value => patient.Address = ToAddress(value));

            if (changedFields.Count > 0)
            {
                patient.UpdatedAt = DateTimeOffset.UtcNow;
                await _context.SaveChangesAsync(cancellationToken);
                AddAuditLog(
                    AuditAction.Update,
                    "patient",
                    patient.Id,
                    patient.Id,
                    new { changed_fields = changedFields });
                await _context.SaveChangesAsync(cancellationToken);
            }

            return Result<PatientResponse>.Success(
                await GetPatientResponseAsync(patient, cancellationToken));
        }

        public async Task<Result<PatientResponse>> GrantConsentAsync(
            long id,
            string scope,
            CancellationToken cancellationToken)
        {
            if (!IsValidScope(scope))
            {
                return Invalid<PatientResponse>("scope", "The specified consent scope is invalid.");
            }

            Patient? patient = await _context.Patients
                .AsNoTracking()
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (patient is null)
            {
                return Result.NotFound();
            }

            bool consentExists = await _context.PatientConsents
                .AsNoTracking()
                .AnyAsync(
                    consent => consent.PatientId == id
                        && consent.Scope == scope
                        && consent.WithdrawnAt == null,
                    cancellationToken);
            if (consentExists)
            {
                return Result.Conflict("The patient already has an active consent for this scope.");
            }

            var consent = new PatientConsent
            {
                PatientId = id,
                Scope = scope
            };
            _context.PatientConsents.Add(consent);
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(AuditAction.Create, "patient_consent", consent.Id, id, new { scope });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<PatientResponse>.Success(
                await GetPatientResponseAsync(patient, cancellationToken));
        }

        public async Task<Result<PatientResponse>> WithdrawConsentAsync(
            long id,
            string scope,
            CancellationToken cancellationToken)
        {
            if (!IsValidScope(scope))
            {
                return Invalid<PatientResponse>("scope", "The specified consent scope is invalid.");
            }

            Patient? patient = await _context.Patients
                .AsNoTracking()
                .FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
            if (patient is null)
            {
                return Result.NotFound();
            }

            PatientConsent? consent = await _context.PatientConsents
                .FirstOrDefaultAsync(
                    candidate => candidate.PatientId == id
                        && candidate.Scope == scope
                        && candidate.WithdrawnAt == null,
                    cancellationToken);
            if (consent is null)
            {
                return Result.NotFound();
            }

            consent.WithdrawnAt = DateTimeOffset.UtcNow;
            await _context.SaveChangesAsync(cancellationToken);
            AddAuditLog(
                AuditAction.Update,
                "patient_consent",
                resourceId: consent.Id,
                patientId: id,
                detail: new { scope });
            await _context.SaveChangesAsync(cancellationToken);

            return Result<PatientResponse>.Success(
                await GetPatientResponseAsync(patient, cancellationToken));
        }

        private void AddAuditLog(
            string action,
            string resourceType,
            long? resourceId = null,
            long? patientId = null,
            object? detail = null)
        {
            var httpContext = _httpContextAccessor.HttpContext
                ?? throw new InvalidOperationException("An HTTP context is required to create an audit log.");

            _context.AddAuditLog(httpContext, action, resourceType, resourceId, patientId, detail);
        }

        private static ValidationError? ValidatePatientFields(
            DateOnly birthDate,
            string sex,
            string? birthNumber,
            string? insurerCode)
        {
            if (sex != SexValues.Male
                && sex != SexValues.Female
                && sex != SexValues.Other
                && sex != SexValues.Unknown)
            {
                return new ValidationError("sex", "Sex must be male, female, other, or unknown.");
            }

            if (insurerCode is not null
                && insurerCode != "24"
                && insurerCode != "25"
                && insurerCode != "27")
            {
                return new ValidationError("insurer_code", "Insurer code must be 24, 25, or 27.");
            }

            if (birthNumber is not null && !BirthNumberPattern.IsMatch(birthNumber))
            {
                return new ValidationError("birth_number", "Birth number must match the format 123456/1234.");
            }

            if (birthDate > DateOnly.FromDateTime(DateTime.UtcNow))
            {
                return new ValidationError("birth_date", "Birth date cannot be in the future.");
            }

            return null;
        }

        private static bool IsValidScope(string scope)
        {
            return scope == ConsentScope.Treatment
                || scope == ConsentScope.DataProcessing
                || scope == ConsentScope.EzdravieShare
                || scope == ConsentScope.Research;
        }

        private static Result<T> Invalid<T>(string identifier, string errorMessage)
        {
            return Result<T>.Invalid(new ValidationError(identifier, errorMessage));
        }

        private static string? TrimToNull(string? value)
        {
            return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        }

        private static AddressDto? NormalizeAddress(AddressDto? address)
        {
            return address is null
                ? null
                : new AddressDto(
                    TrimToNull(address.Street),
                    TrimToNull(address.City),
                    TrimToNull(address.PostalCode),
                    TrimToNull(address.Country));
        }

        private static Address? ToAddress(AddressDto? address)
        {
            AddressDto? normalized = NormalizeAddress(address);
            return normalized is null
                ? null
                : new Address
                {
                    Street = normalized.Street,
                    City = normalized.City,
                    PostalCode = normalized.PostalCode,
                    Country = normalized.Country
                };
        }

        private static AddressDto? ToAddressDto(Address? address)
        {
            return address is null
                ? null
                : new AddressDto(address.Street, address.City, address.PostalCode, address.Country);
        }

        private static PatientResponse ToPatientResponse(
            Patient patient,
            IEnumerable<PatientConsentResponse> consents)
        {
            return new PatientResponse(
                patient.Id,
                patient.BirthNumber,
                patient.GivenName,
                patient.FamilyName,
                patient.BirthDate,
                patient.Sex,
                patient.InsurerCode,
                patient.Phone,
                patient.Email,
                ToAddressDto(patient.Address),
                patient.Active,
                patient.CreatedAt,
                consents);
        }

        private async Task<PatientResponse> GetPatientResponseAsync(
            Patient patient,
            CancellationToken cancellationToken)
        {
            PatientConsentResponse[] consents = await _context.PatientConsents
                .AsNoTracking()
                .Where(consent => consent.PatientId == patient.Id && consent.WithdrawnAt == null)
                .OrderBy(consent => consent.Scope)
                .Select(consent => new PatientConsentResponse(consent.Scope, consent.GrantedAt))
                .ToArrayAsync(cancellationToken);

            return ToPatientResponse(patient, consents);
        }

        private static PatientConsentResponse ToConsentResponse(PatientConsent consent)
        {
            return new PatientConsentResponse(consent.Scope, consent.GrantedAt);
        }

        private static void SetChangedField<T>(
            IList<string> changedFields,
            string field,
            T oldValue,
            T newValue,
            Action<T> apply)
        {
            if (EqualityComparer<T>.Default.Equals(oldValue, newValue))
            {
                return;
            }

            changedFields.Add(field);
            apply(newValue);
        }
    }
}
