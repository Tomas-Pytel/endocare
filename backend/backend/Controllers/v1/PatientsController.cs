using Ardalis.Result;
using Ardalis.Result.AspNetCore;
using backend.Dtos;
using backend.Extensions;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers.v1
{
    [Route("api/v1/patients")]
    [ApiController]
    public class PatientsController : ControllerBase
    {
        private readonly IPatientService _patientService;

        public PatientsController(IPatientService patientService)
        {
            _patientService = patientService;
        }

        [HttpGet]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<PatientListResponse>> GetPatients(
            [FromQuery] string? search,
            [FromQuery] bool? active,
            [FromQuery(Name = "insurer_code")] string? insurerCode,
            [FromQuery] int? page,
            [FromQuery(Name = "page_size")] int? pageSize,
            CancellationToken cancellationToken)
        {
            Result<PatientListResponse> result = await _patientService.GetPatientsAsync(
                search,
                active,
                insurerCode,
                page,
                pageSize,
                cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("{id:long}")]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<PatientResponse>> GetPatient(
            long id,
            CancellationToken cancellationToken)
        {
            Result<PatientResponse> result = await _patientService.GetPatientAsync(id, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost]
        [Authorize(Roles = RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<PatientResponse>> CreatePatient(
            CreatePatientRequest request,
            CancellationToken cancellationToken)
        {
            Result<PatientResponse> result =
                await _patientService.CreatePatientAsync(request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPut("{id:long}")]
        [Authorize(Roles = RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<PatientResponse>> UpdatePatient(
            long id,
            UpdatePatientRequest request,
            CancellationToken cancellationToken)
        {
            Result<PatientResponse> result =
                await _patientService.UpdatePatientAsync(id, request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("{id:long}/consents")]
        [Authorize(Roles = RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<PatientResponse>> GrantConsent(
            long id,
            GrantConsentRequest request,
            CancellationToken cancellationToken)
        {
            Result<PatientResponse> result =
                await _patientService.GrantConsentAsync(id, request.Scope, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("{id:long}/consents/{scope}/withdraw")]
        [Authorize(Roles = RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<PatientResponse>> WithdrawConsent(
            long id,
            string scope,
            CancellationToken cancellationToken)
        {
            Result<PatientResponse> result =
                await _patientService.WithdrawConsentAsync(id, scope, cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
