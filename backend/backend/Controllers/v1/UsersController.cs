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
    [Route("api/v1/users")]
    [ApiController]
    public class UsersController : ControllerBase
    {
        private readonly IUserService _userService;

        public UsersController(IUserService userService)
        {
            _userService = userService;
        }

        [HttpGet]
        [Authorize(Roles = RoleCode.Admin)]
        public async Task<ActionResult<IEnumerable<UserResponse>>> GetUsers(CancellationToken cancellationToken)
        {
            Result<IEnumerable<UserResponse>> result = await _userService.GetUsersAsync(cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost]
        [DisabledInDemo]
        [Authorize(Roles = RoleCode.Admin)]
        public async Task<ActionResult<CreateUserResponse>> CreateUser(
            CreateUserRequest request,
            CancellationToken cancellationToken)
        {
            Result<CreateUserResponse> result = await _userService.CreateUserAsync(
                request,
                cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPut("{id:long}")]
        [DisabledInDemo]
        [Authorize(Roles = RoleCode.Admin)]
        public async Task<ActionResult<UserResponse>> UpdateUser(
            long id,
            UpdateUserRequest request,
            CancellationToken cancellationToken)
        {
            Result<UserResponse> result = await _userService.UpdateUserAsync(
                id,
                request,
                User.GetUserId(),
                cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPut("{id:long}/status")]
        [DisabledInDemo]
        [Authorize(Roles = RoleCode.Admin)]
        public async Task<ActionResult<UserResponse>> UpdateUserStatus(
            long id,
            UpdateUserStatusRequest request,
            CancellationToken cancellationToken)
        {
            Result<UserResponse> result = await _userService.UpdateUserStatusAsync(
                id,
                request.Status,
                User.GetUserId(),
                cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("{id:long}/reset-password")]
        [DisabledInDemo]
        [Authorize(Roles = RoleCode.Admin)]
        public async Task<ActionResult<ResetPasswordResponse>> ResetPassword(
            long id,
            CancellationToken cancellationToken)
        {
            Result<ResetPasswordResponse> result = await _userService.ResetPasswordAsync(
                id,
                User.GetUserId(),
                cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("doctors")]
        [Authorize(Roles = RoleCode.Doctor + "," + RoleCode.Nurse + "," + RoleCode.Reception)]
        public async Task<ActionResult<IEnumerable<DoctorResponse>>> GetActiveDoctors(CancellationToken cancellationToken)
        {
            Result<IEnumerable<DoctorResponse>> result = await _userService.GetActiveDoctorsAsync(cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
