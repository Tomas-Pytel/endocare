using Ardalis.Result;
using Ardalis.Result.AspNetCore;
using backend.Dtos;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers.v1
{
    [Route("api/v1")]
    [ApiController]
    [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse)]
    public class CodeListsController : ControllerBase
    {
        private readonly ICodeListService _codeListService;

        public CodeListsController(ICodeListService codeListService)
        {
            _codeListService = codeListService;
        }

        [HttpGet("icd10")]
        public async Task<ActionResult<IEnumerable<Icd10Response>>> GetIcd10(
            [FromQuery] string? search,
            [FromQuery] int? limit,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<Icd10Response>> result =
                await _codeListService.GetIcd10Async(search, limit, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("drugs")]
        public async Task<ActionResult<IEnumerable<DrugResponse>>> GetDrugs(
            [FromQuery] string? search,
            [FromQuery] int? limit,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<DrugResponse>> result =
                await _codeListService.GetDrugsAsync(search, limit, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("observation-codes")]
        public async Task<ActionResult<IEnumerable<ObservationCodeResponse>>> GetObservationCodes(CancellationToken cancellationToken)
        {
            Result<IEnumerable<ObservationCodeResponse>> result = await _codeListService.GetObservationCodesAsync(cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("reference-ranges")]
        public async Task<ActionResult<IEnumerable<ReferenceRangeResponse>>> GetReferenceRanges(CancellationToken cancellationToken)
        {
            Result<IEnumerable<ReferenceRangeResponse>> result = await _codeListService.GetReferenceRangesAsync(cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
