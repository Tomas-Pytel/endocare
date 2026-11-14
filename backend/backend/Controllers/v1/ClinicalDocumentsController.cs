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
    public class ClinicalDocumentsController : ControllerBase
    {
        private readonly IClinicalDocumentService _clinicalDocumentService;

        public ClinicalDocumentsController(IClinicalDocumentService clinicalDocumentService)
        {
            _clinicalDocumentService = clinicalDocumentService;
        }

        [HttpGet("clinical-documents")]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse)]
        public async Task<ActionResult<IReadOnlyList<ClinicalDocumentResponse>>> GetClinicalDocuments(
            [FromQuery(Name = "encounter_id")] long? encounterId,
            [FromQuery(Name = "patient_id")] long? patientId,
            [FromQuery(Name = "author_id")] long? authorId,
            CancellationToken cancellationToken)
        {
            Result<IReadOnlyList<ClinicalDocumentResponse>> result =
                await _clinicalDocumentService.GetClinicalDocumentsAsync(
                    encounterId,
                    patientId,
                    authorId,
                    cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("clinical-documents/mine")]
        [Authorize(Roles = RoleCode.Doctor)]
        public async Task<ActionResult<ClinicalDocumentListResponse>> GetMyClinicalDocuments(
            [FromQuery] string? search,
            [FromQuery] int? page,
            [FromQuery(Name = "page_size")] int? pageSize,
            CancellationToken cancellationToken)
        {
            Result<ClinicalDocumentListResponse> result =
                await _clinicalDocumentService.GetMyClinicalDocumentsAsync(
                    search,
                    page,
                    pageSize,
                    cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("clinical-documents/{id:long}/amendments")]
        [Authorize(Roles = RoleCode.Doctor)]
        public async Task<ActionResult<ClinicalDocumentResponse>> CreateAmendment(
            long id,
            CreateAmendmentRequest request,
            CancellationToken cancellationToken)
        {
            Result<ClinicalDocumentResponse> result =
                await _clinicalDocumentService.CreateAmendmentAsync(id, request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPut("encounters/{id:long}/clinical-document")]
        [Authorize(Roles = RoleCode.Doctor)]
        public async Task<ActionResult<ClinicalDocumentResponse>> SaveDraft(
            long id,
            SaveClinicalDocumentRequest request,
            CancellationToken cancellationToken)
        {
            Result<ClinicalDocumentResponse> result =
                await _clinicalDocumentService.SaveDraftAsync(id, request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("encounters/{id:long}/finish")]
        [Authorize(Roles = RoleCode.Doctor)]
        public async Task<ActionResult<ClinicalDocumentResponse>> FinishEncounter(
            long id,
            SaveClinicalDocumentRequest request,
            CancellationToken cancellationToken)
        {
            Result<ClinicalDocumentResponse> result =
                await _clinicalDocumentService.FinishEncounterAsync(id, request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("patients/{id:long}/conditions")]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse)]
        public async Task<ActionResult<IReadOnlyList<ConditionResponse>>> GetPatientConditions(
            long id,
            CancellationToken cancellationToken)
        {
            Result<IReadOnlyList<ConditionResponse>> result =
                await _clinicalDocumentService.GetPatientConditionsAsync(id, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("patients/{id:long}/medication-requests")]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse)]
        public async Task<ActionResult<IReadOnlyList<MedicationRequestResponse>>> GetPatientMedicationRequests(
            long id,
            CancellationToken cancellationToken)
        {
            Result<IReadOnlyList<MedicationRequestResponse>> result =
                await _clinicalDocumentService.GetPatientMedicationRequestsAsync(id, cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
