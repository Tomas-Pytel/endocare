using Ardalis.Result;
using Ardalis.Result.AspNetCore;
using backend.Dtos;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers.v1
{
    [Route("api/v1/encounters")]
    [ApiController]
    public class EncountersController : ControllerBase
    {
        private readonly IEncounterService _encounterService;

        public EncountersController(IEncounterService encounterService)
        {
            _encounterService = encounterService;
        }

        [HttpGet]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<IEnumerable<EncounterResponse>>> GetEncounters(
            [FromQuery] DateTimeOffset from,
            [FromQuery] DateTimeOffset to,
            [FromQuery(Name = "doctor_id")] long? doctorId,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<EncounterResponse>> result =
                await _encounterService.GetEncountersAsync(from, to, doctorId, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("/api/v1/patients/{id:long}/encounters")]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<IEnumerable<EncounterResponse>>> GetPatientEncounters(
            long id,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<EncounterResponse>> result =
                await _encounterService.GetPatientEncountersAsync(id, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost]
        [Authorize(Roles = RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<EncounterResponse>> CreateEncounter(
            CreateEncounterRequest request,
            CancellationToken cancellationToken)
        {
            Result<EncounterResponse> result =
                await _encounterService.CreateEncounterAsync(request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("{id:long}/start")]
        [Authorize(Roles = RoleCode.Doctor)]
        public async Task<ActionResult<EncounterResponse>> StartEncounter(
            long id,
            CancellationToken cancellationToken)
        {
            Result<EncounterResponse> result =
                await _encounterService.StartEncounterAsync(id, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("{id:long}/cancel")]
        [Authorize(Roles = RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<EncounterResponse>> CancelEncounter(
            long id,
            CancellationToken cancellationToken)
        {
            Result<EncounterResponse> result =
                await _encounterService.CancelEncounterAsync(id, cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
