using CineGenAI.Core.DTOs;
using CineGenAI.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CineGenAI.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class MoviesController : ControllerBase
{
    private readonly IMovieService _movies;
    private readonly IAIOrchestrationService _ai;
    private readonly IRenderJobService _render;

    public MoviesController(IMovieService movies, IAIOrchestrationService ai, IRenderJobService render)
    {
        _movies = movies;
        _ai     = ai;
        _render = render;
    }

    [HttpGet]
    public async Task<IActionResult> GetMyMovies([FromQuery] int page = 1, [FromQuery] int pageSize = 12)
    {
        var result = await _movies.GetByUserAsync(User.GetUserId(), page, pageSize);
        return Ok(result);
    }

    [HttpGet("public")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPublicMovies([FromQuery] int page = 1, [FromQuery] int pageSize = 12)
    {
        var result = await _movies.GetPublicAsync(page, pageSize);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var movie = await _movies.GetByIdAsync(id, User.GetUserId());
        return movie is null ? NotFound() : Ok(movie);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateMovieDto dto)
    {
        var movie = await _movies.CreateAsync(User.GetUserId(), dto);
        return CreatedAtAction(nameof(GetById), new { id = movie.Id }, movie);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateMovieDto dto)
    {
        var result = await _movies.UpdateAsync(id, User.GetUserId(), dto);
        return result.Succeeded ? Ok(result) : BadRequest(result);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        await _movies.DeleteAsync(id, User.GetUserId());
        return NoContent();
    }

    // -------------------------------------------------------
    // AI Generation Endpoints
    // -------------------------------------------------------

    [HttpPost("{id:guid}/generate-screenplay")]
    public async Task<IActionResult> GenerateScreenplay(Guid id, [FromBody] ScreenplayRequestDto dto)
    {
        var result = await _ai.GenerateScreenplayAsync(id, User.GetUserId(), dto);
        return result.Succeeded ? Ok(result) : BadRequest(result);
    }

    [HttpPost("{id:guid}/generate-storyboard")]
    public async Task<IActionResult> GenerateStoryboard(Guid id)
    {
        var result = await _ai.GenerateStoryboardAsync(id, User.GetUserId());
        return result.Succeeded ? Accepted(result) : BadRequest(result);
    }

    [HttpPost("{id:guid}/generate-characters")]
    public async Task<IActionResult> GenerateCharacters(Guid id, [FromBody] CharacterGenerationDto dto)
    {
        var result = await _ai.GenerateCharactersAsync(id, User.GetUserId(), dto);
        return result.Succeeded ? Accepted(result) : BadRequest(result);
    }

    [HttpPost("{id:guid}/generate-voices")]
    public async Task<IActionResult> GenerateVoices(Guid id, [FromBody] VoiceGenerationDto dto)
    {
        var result = await _ai.GenerateVoicesAsync(id, User.GetUserId(), dto);
        return result.Succeeded ? Accepted(result) : BadRequest(result);
    }

    [HttpPost("{id:guid}/generate-scenes")]
    public async Task<IActionResult> GenerateScenes(Guid id)
    {
        var result = await _ai.GenerateScenesAsync(id, User.GetUserId());
        return result.Succeeded ? Accepted(result) : BadRequest(result);
    }

    [HttpPost("{id:guid}/render")]
    public async Task<IActionResult> StartRender(Guid id, [FromBody] RenderRequestDto dto)
    {
        var job = await _render.EnqueueRenderAsync(id, User.GetUserId(), dto);
        return Accepted(new { jobId = job.Id, status = job.Status });
    }

    [HttpPost("{id:guid}/generate-trailer")]
    public async Task<IActionResult> GenerateTrailer(Guid id, [FromBody] TrailerRequestDto dto)
    {
        var result = await _ai.GenerateTrailerAsync(id, User.GetUserId(), dto);
        return result.Succeeded ? Accepted(result) : BadRequest(result);
    }

    [HttpPost("{id:guid}/publish")]
    public async Task<IActionResult> Publish(Guid id)
    {
        var result = await _movies.PublishAsync(id, User.GetUserId());
        return result.Succeeded ? Ok(result) : BadRequest(result);
    }

    [HttpGet("{id:guid}/export")]
    public async Task<IActionResult> GetExportOptions(Guid id)
    {
        var options = await _movies.GetExportOptionsAsync(id, User.GetUserId());
        return Ok(options);
    }

    [HttpPost("{id:guid}/export")]
    public async Task<IActionResult> Export(Guid id, [FromBody] ExportRequestDto dto)
    {
        var result = await _render.EnqueueExportAsync(id, User.GetUserId(), dto);
        return Accepted(new { jobId = result.Id });
    }
}
