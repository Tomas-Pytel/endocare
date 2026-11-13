using Ardalis.Result;
using Ardalis.Result.AspNetCore;
using backend.Dtos;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers.v1
{
    [Route("api/v1/lab-orders")]
    [ApiController]
    public class LabOrdersController : ControllerBase
    {
        private readonly ILabOrderService _labOrderService;

        public LabOrdersController(ILabOrderService labOrderService)
        {
            _labOrderService = labOrderService;
        }

        [HttpGet]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse)]
        public async Task<ActionResult<IEnumerable<LabOrderResponse>>> GetLabOrders(
            [FromQuery] string? status,
            [FromQuery(Name = "patient_id")] long? patientId,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<LabOrderResponse>> result =
                await _labOrderService.GetLabOrdersAsync(status, patientId, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost]
        [Authorize(Roles = RoleCode.Nurse)]
        public async Task<ActionResult<LabOrderResponse>> CreateLabOrder(
            CreateLabOrderRequest request,
            CancellationToken cancellationToken)
        {
            Result<LabOrderResponse> result =
                await _labOrderService.CreateLabOrderAsync(request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("{id:long}/collect")]
        [Authorize(Roles = RoleCode.Nurse)]
        public async Task<ActionResult<LabOrderResponse>> CollectSpecimen(
            long id,
            CollectSpecimenRequest request,
            CancellationToken cancellationToken)
        {
            Result<LabOrderResponse> result =
                await _labOrderService.CollectSpecimenAsync(id, request, cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
