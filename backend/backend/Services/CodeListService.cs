using Ardalis.Result;
using backend.Data;
using backend.Dtos;
using backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace backend.Services
{
    public class CodeListService : ICodeListService
    {
        private readonly AppDbContext _context;

        public CodeListService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<Result<IEnumerable<Icd10Response>>> GetIcd10Async(
            string? search,
            int? limit,
            CancellationToken cancellationToken)
        {
            string? normalizedSearch = search?.Trim();
            if (string.IsNullOrEmpty(normalizedSearch))
            {
                IEnumerable<Icd10Response> allCodes = await _context.Icd10Codes
                    .AsNoTracking()
                    .OrderBy(code => code.Code)
                    .Select(code => new Icd10Response(
                        code.Id,
                        code.Code,
                        code.DisplaySk,
                        code.DualCodingMark))
                    .ToListAsync(cancellationToken);

                return Result<IEnumerable<Icd10Response>>.Success(allCodes);
            }

            if (normalizedSearch.Length < 2)
            {
                return Invalid<IEnumerable<Icd10Response>>(
                    "search",
                    "Search must have at least 2 characters.");
            }

            int resultLimit = limit ?? 20;
            if (resultLimit is < 1 or > 50)
            {
                return Invalid<IEnumerable<Icd10Response>>(
                    "limit",
                    "Limit must be between 1 and 50.");
            }

            string lowered = normalizedSearch.ToLower();
            IEnumerable<Icd10Response> codes = await _context.Icd10Codes
                .AsNoTracking()
                .Where(code => code.IsActive
                    && (code.Code.ToLower().StartsWith(lowered)
                        || code.DisplaySk.ToLower().Contains(lowered)))
                .OrderBy(code => code.Code)
                .Take(resultLimit)
                .Select(code => new Icd10Response(
                    code.Id,
                    code.Code,
                    code.DisplaySk,
                    code.DualCodingMark))
                .ToListAsync(cancellationToken);

            return Result<IEnumerable<Icd10Response>>.Success(codes);
        }

        public async Task<Result<IEnumerable<DrugResponse>>> GetDrugsAsync(
            string? search,
            int? limit,
            CancellationToken cancellationToken)
        {
            string? normalizedSearch = search?.Trim();
            if (string.IsNullOrEmpty(normalizedSearch))
            {
                IEnumerable<DrugResponse> allDrugs = await _context.Drugs
                    .AsNoTracking()
                    .OrderBy(drug => drug.Name)
                    .Select(drug => new DrugResponse(
                        drug.Id,
                        drug.SuklCode,
                        drug.Name,
                        drug.Supplement,
                        drug.AtcCode,
                        drug.ActiveSubstance,
                        drug.Strength,
                        drug.IsActive))
                    .ToListAsync(cancellationToken);

                return Result<IEnumerable<DrugResponse>>.Success(allDrugs);
            }

            if (normalizedSearch.Length < 2)
            {
                return Invalid<IEnumerable<DrugResponse>>(
                    "search",
                    "Search must have at least 2 characters.");
            }

            int resultLimit = limit ?? 20;
            if (resultLimit is < 1 or > 50)
            {
                return Invalid<IEnumerable<DrugResponse>>(
                    "limit",
                    "Limit must be between 1 and 50.");
            }

            string lowered = normalizedSearch.ToLower();
            IEnumerable<DrugResponse> drugs = await _context.Drugs
                .AsNoTracking()
                .Where(drug => drug.IsActive
                    && (drug.Name.ToLower().Contains(lowered)
                        || drug.SuklCode.ToLower().StartsWith(lowered)
                        || (drug.ActiveSubstance != null
                            && drug.ActiveSubstance.ToLower().Contains(lowered))
                        || (drug.AtcCode != null && drug.AtcCode.ToLower().StartsWith(lowered))))
                .OrderBy(drug => drug.Name)
                .ThenBy(drug => drug.Supplement)
                .Take(resultLimit)
                .Select(drug => new DrugResponse(
                    drug.Id,
                    drug.SuklCode,
                    drug.Name,
                    drug.Supplement,
                    drug.AtcCode,
                    drug.ActiveSubstance,
                    drug.Strength,
                    drug.IsActive))
                .ToListAsync(cancellationToken);

            return Result<IEnumerable<DrugResponse>>.Success(drugs);
        }

        private static Result<T> Invalid<T>(string identifier, string errorMessage)
        {
            return Result<T>.Invalid(new ValidationError(identifier, errorMessage));
        }

        public async Task<Result<IEnumerable<ObservationCodeResponse>>> GetObservationCodesAsync(CancellationToken cancellationToken)
        {
            IEnumerable<ObservationCodeResponse> codes = await _context.ObservationCodes
                .AsNoTracking()
                .OrderBy(code => code.Id)
                .Select(code => new ObservationCodeResponse(
                    code.Id,
                    code.Code,
                    code.DisplaySk,
                    code.Category,
                    code.Unit,
                    code.Decimals))
                .ToListAsync(cancellationToken);

            return Result<IEnumerable<ObservationCodeResponse>>.Success(codes);
        }

        public async Task<Result<IEnumerable<ReferenceRangeResponse>>> GetReferenceRangesAsync(CancellationToken cancellationToken)
        {
            IEnumerable<ReferenceRangeResponse> ranges = await _context.ReferenceRanges
                .AsNoTracking()
                .OrderBy(range => range.CodeId)
                .Select(range => new ReferenceRangeResponse(
                    range.Id,
                    range.CodeId,
                    range.Sex,
                    range.AgeMinDays,
                    range.AgeMaxDays,
                    range.Low,
                    range.High))
                .ToListAsync(cancellationToken);

            return Result<IEnumerable<ReferenceRangeResponse>>.Success(ranges);
        }
    }
}
