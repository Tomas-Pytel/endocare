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
    public class ObservationsController : ControllerBase
    {
        private readonly IObservationService _observationService;

        public ObservationsController(IObservationService observationService)
        {
            _observationService = observationService;
        }

        [HttpPost("encounters/{id:long}/vitals")]
        [Authorize(Roles = RoleCode.Nurse)]
        public async Task<ActionResult<IEnumerable<ObservationResponse>>> RecordVitals(
            long id,
            RecordVitalsRequest request,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<ObservationResponse>> result =
                await _observationService.RecordVitalsAsync(id, request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("lab-orders/{id:long}/results")]
        [Authorize(Roles = RoleCode.Nurse)]
        public async Task<ActionResult<IEnumerable<ObservationResponse>>> RecordLabResults(
            long id,
            RecordLabResultsRequest request,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<ObservationResponse>> result =
                await _observationService.RecordLabResultsAsync(id, request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("patients/{id:long}/observations")]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse)]
        public async Task<ActionResult<IEnumerable<ObservationResponse>>> GetPatientObservations(
            long id,
            [FromQuery] string? category,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<ObservationResponse>> result =
                await _observationService.GetPatientObservationsAsync(id, category, cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
