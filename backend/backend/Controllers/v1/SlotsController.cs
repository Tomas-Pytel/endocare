using Ardalis.Result;
using Ardalis.Result.AspNetCore;
using backend.Dtos;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers.v1
{
    [Route("api/v1/slots")]
    [ApiController]
    public class SlotsController : ControllerBase
    {
        private readonly IAppointmentService _appointmentService;

        public SlotsController(IAppointmentService appointmentService)
        {
            _appointmentService = appointmentService;
        }

        [HttpGet]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<IEnumerable<SlotResponse>>> GetSlots(
            [FromQuery(Name = "doctor_id")] long? doctorId,
            [FromQuery] DateTimeOffset from,
            [FromQuery] DateTimeOffset to,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<SlotResponse>> result =
                await _appointmentService.GetSlotsAsync(doctorId, from, to, cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
