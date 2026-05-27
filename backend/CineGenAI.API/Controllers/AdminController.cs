using CineGenAI.Core.DTOs;
using CineGenAI.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CineGenAI.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Moderator")]
public class AdminController : ControllerBase
{
    private readonly IAuthService _auth;
    private readonly IMovieService _movies;
    private readonly IRenderJobService _render;
    private readonly IModerationService _moderation;

    public AdminController(IAuthService auth, IMovieService movies,
        IRenderJobService render, IModerationService moderation)
    {
        _auth       = auth;
        _movies     = movies;
        _render     = render;
        _moderation = moderation;
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard()
    {
        var stats = new
        {
            TotalUsers      = await _auth.GetTotalUsersAsync(),
            ActiveMovies    = await _movies.GetTotalCountAsync(),
            PendingRenders  = await _render.GetPendingCountAsync(),
            TodayRevenue    = await _auth.GetTodayRevenueAsync(),
            GpuUtilization  = await _render.GetGpuUtilizationAsync(),
            FlaggedContent  = await _moderation.GetPendingFlagsCountAsync()
        };
        return Ok(stats);
    }

    [HttpGet("users")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetUsers([FromQuery] int page = 1, [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null)
    {
        var users = await _auth.GetAllUsersAsync(page, pageSize, search);
        return Ok(users);
    }

    [HttpPut("users/{id:guid}/role")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateUserRole(Guid id, [FromBody] UpdateRoleDto dto)
    {
        await _auth.UpdateUserRoleAsync(id, dto.RoleId);
        return NoContent();
    }

    [HttpPost("users/{id:guid}/suspend")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SuspendUser(Guid id)
    {
        await _auth.SetUserActiveAsync(id, false);
        return NoContent();
    }

    [HttpPost("users/{id:guid}/activate")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ActivateUser(Guid id)
    {
        await _auth.SetUserActiveAsync(id, true);
        return NoContent();
    }

    [HttpGet("movies")]
    public async Task<IActionResult> GetAllMovies([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var movies = await _movies.GetAllAdminAsync(page, pageSize);
        return Ok(movies);
    }

    [HttpDelete("movies/{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteMovie(Guid id)
    {
        await _movies.AdminDeleteAsync(id);
        return NoContent();
    }

    [HttpGet("render-jobs")]
    public async Task<IActionResult> GetRenderJobs([FromQuery] string? status = null,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var jobs = await _render.GetAllAsync(status, page, pageSize);
        return Ok(jobs);
    }

    [HttpPost("render-jobs/{id:guid}/cancel")]
    public async Task<IActionResult> CancelRenderJob(Guid id)
    {
        await _render.CancelAsync(id);
        return NoContent();
    }

    [HttpGet("moderation/flags")]
    public async Task<IActionResult> GetModerationFlags([FromQuery] string? status = null,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var flags = await _moderation.GetFlagsAsync(status, page, pageSize);
        return Ok(flags);
    }

    [HttpPost("moderation/flags/{id:guid}/review")]
    public async Task<IActionResult> ReviewFlag(Guid id, [FromBody] ReviewFlagDto dto)
    {
        await _moderation.ReviewFlagAsync(id, User.GetUserId(), dto);
        return NoContent();
    }

    [HttpGet("ai-usage")]
    public async Task<IActionResult> GetAIUsageStats([FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var stats = await _render.GetAIUsageStatsAsync(from ?? DateTime.UtcNow.AddDays(-30), to ?? DateTime.UtcNow);
        return Ok(stats);
    }
}
