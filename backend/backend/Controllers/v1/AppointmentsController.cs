using Ardalis.Result;
using Ardalis.Result.AspNetCore;
using backend.Dtos;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers.v1
{
    [Route("api/v1/appointments")]
    [ApiController]
    public class AppointmentsController : ControllerBase
    {
        private readonly IAppointmentService _appointmentService;

        public AppointmentsController(IAppointmentService appointmentService)
        {
            _appointmentService = appointmentService;
        }

        [HttpGet]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<IEnumerable<AppointmentResponse>>> GetAppointments(
            [FromQuery] DateTimeOffset from,
            [FromQuery] DateTimeOffset to,
            [FromQuery(Name = "doctor_id")] long? doctorId,
            CancellationToken cancellationToken)
        {
            Result<IEnumerable<AppointmentResponse>> result =
                await _appointmentService.GetAppointmentsAsync(from, to, doctorId, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost]
        [Authorize(Roles = RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<AppointmentResponse>> CreateAppointment(
            CreateAppointmentRequest request,
            CancellationToken cancellationToken)
        {
            Result<AppointmentResponse> result =
                await _appointmentService.CreateAppointmentAsync(request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPut("{id:long}")]
        [Authorize(Roles = RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<AppointmentResponse>> UpdateAppointment(
            long id,
            UpdateAppointmentRequest request,
            CancellationToken cancellationToken)
        {
            Result<AppointmentResponse> result =
                await _appointmentService.UpdateAppointmentAsync(id, request, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("{id:long}/cancel")]
        [Authorize(Roles = RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<AppointmentResponse>> CancelAppointment(
            long id,
            CancellationToken cancellationToken)
        {
            Result<AppointmentResponse> result =
                await _appointmentService.CancelAppointmentAsync(id, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("{id:long}/no-show")]
        [Authorize(Roles = RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<AppointmentResponse>> MarkNoShow(
            long id,
            CancellationToken cancellationToken)
        {
            Result<AppointmentResponse> result =
                await _appointmentService.MarkNoShowAsync(id, cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
