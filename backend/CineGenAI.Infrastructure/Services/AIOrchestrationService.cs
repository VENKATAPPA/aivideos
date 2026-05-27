using System.Text.Json;
using CineGenAI.Core.DTOs;
using CineGenAI.Core.Interfaces;
using CineGenAI.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace CineGenAI.Infrastructure.Services;

public class AIOrchestrationService : IAIOrchestrationService
{
    private readonly CineGenDbContext _db;
    private readonly IAIServiceClient _ai;
    private readonly IConfiguration   _config;
    private readonly IModerationService _moderation;
    private readonly ILogger<AIOrchestrationService> _logger;

    public AIOrchestrationService(CineGenDbContext db, IAIServiceClient ai,
        IConfiguration config, IModerationService moderation,
        ILogger<AIOrchestrationService> logger)
    {
        _db         = db;
        _ai         = ai;
        _config     = config;
        _moderation = moderation;
        _logger     = logger;
    }

    public async Task<ServiceResult<object>> GenerateScreenplayAsync(
        Guid movieId, Guid userId, ScreenplayRequestDto dto)
    {
        var movie = await _db.Movies.FindAsync(movieId);
        if (movie is null || movie.UserId != userId)
            return ServiceResult<object>.Fail("Movie not found.");

        // Content moderation check on prompt
        if (!await _moderation.CheckContentAsync(dto.Prompt))
            return ServiceResult<object>.Fail("Prompt contains prohibited content.");

        _logger.LogInformation("Generating screenplay for movie {MovieId}", movieId);

        var payload = new
        {
            prompt   = dto.Prompt,
            language = dto.Language,
            genre    = dto.Genre,
            tone     = dto.ToneStyle,
            duration = dto.TargetDurationMinutes
        };

        try
        {
            var serviceUrl = _config["AIServices:ScreenplayServiceUrl"]!;
            var result = await _ai.PostAsync<JsonElement>(serviceUrl, "/generate", payload);

            var screenplay = new Core.Models.Screenplay
            {
                MovieId       = movieId,
                Prompt        = dto.Prompt,
                GeneratedText = result.GetProperty("screenplay").GetString(),
                Language      = dto.Language,
                Genre         = dto.Genre,
                ToneStyle     = dto.ToneStyle,
                WordCount     = result.TryGetProperty("word_count", out var wc) ? wc.GetInt32() : null
            };

            _db.Screenplays.Add(screenplay);
            movie.Status    = "screenplay_ready";
            movie.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return ServiceResult<object>.Ok(new { screenplayId = screenplay.Id, screenplay.GeneratedText });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Screenplay generation failed for movie {MovieId}", movieId);
            return ServiceResult<object>.Fail("AI service unavailable. Please try again.");
        }
    }

    public async Task<ServiceResult<object>> GenerateStoryboardAsync(Guid movieId, Guid userId)
    {
        var movie = await _db.Movies
            .Include(m => m.Screenplays)
            .FirstOrDefaultAsync(m => m.Id == movieId && m.UserId == userId);

        if (movie is null)
            return ServiceResult<object>.Fail("Movie not found.");

        var screenplay = movie.Screenplays.OrderByDescending(s => s.Version).FirstOrDefault();
        if (screenplay?.GeneratedText is null)
            return ServiceResult<object>.Fail("Generate screenplay first.");

        var serviceUrl = _config["AIServices:StoryboardServiceUrl"]!;
        var result = await _ai.PostAsync<JsonElement>(serviceUrl, "/generate", new
        {
            screenplay_text = screenplay.GeneratedText,
            movie_id        = movieId,
            language        = movie.Language
        });

        movie.Status    = "storyboard_ready";
        movie.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return ServiceResult<object>.Ok(result);
    }

    public async Task<ServiceResult<object>> GenerateCharactersAsync(
        Guid movieId, Guid userId, CharacterGenerationDto dto)
    {
        var movie = await _db.Movies.FindAsync(movieId);
        if (movie is null || movie.UserId != userId)
            return ServiceResult<object>.Fail("Movie not found.");

        // Ethical check: real persons require consent
        if (dto.IsRealPerson && string.IsNullOrEmpty(dto.ConsentDocUrl))
            return ServiceResult<object>.Fail(
                "Consent document required for real-person likeness. Upload consent document first.");

        var serviceUrl = _config["AIServices:CharacterServiceUrl"]!;
        var result = await _ai.PostAsync<JsonElement>(serviceUrl, "/generate", new
        {
            name          = dto.Name,
            role          = dto.Role,
            description   = dto.Description,
            costume_style = dto.CostumeStyle,
            emotion       = dto.Emotion,
            is_real_person = dto.IsRealPerson
        });

        var character = new Core.Models.Character
        {
            MovieId       = movieId,
            UserId        = userId,
            Name          = dto.Name,
            Role          = dto.Role,
            Description   = dto.Description,
            CostumeStyle  = dto.CostumeStyle,
            Emotion       = dto.Emotion,
            IsRealPerson  = dto.IsRealPerson,
            ConsentDocUrl = dto.ConsentDocUrl,
            IsAIGenerated = true,
            AvatarUrl     = result.TryGetProperty("avatar_url", out var au) ? au.GetString() : null
        };

        _db.Characters.Add(character);
        await _db.SaveChangesAsync();

        return ServiceResult<object>.Ok(new { characterId = character.Id, character.AvatarUrl });
    }

    public async Task<ServiceResult<object>> GenerateVoicesAsync(
        Guid movieId, Guid userId, VoiceGenerationDto dto)
    {
        if (dto.IsCloned && string.IsNullOrEmpty(dto.ConsentDocUrl))
            return ServiceResult<object>.Fail(
                "Voice cloning requires explicit consent documentation.");

        var serviceUrl = _config["AIServices:VoiceServiceUrl"]!;
        var result = await _ai.PostAsync<JsonElement>(serviceUrl, "/synthesize", new
        {
            character_id  = dto.CharacterId,
            language      = dto.Language,
            voice_profile = dto.VoiceProfile,
            emotion       = dto.Emotion,
            is_cloned     = dto.IsCloned
        });

        return ServiceResult<object>.Ok(result);
    }

    public async Task<ServiceResult<object>> GenerateScenesAsync(Guid movieId, Guid userId)
    {
        var movie = await _db.Movies
            .Include(m => m.Scenes)
            .Include(m => m.Screenplays)
            .FirstOrDefaultAsync(m => m.Id == movieId && m.UserId == userId);

        if (movie is null) return ServiceResult<object>.Fail("Movie not found.");

        var serviceUrl = _config["AIServices:VideoServiceUrl"]!;
        var result = await _ai.PostAsync<JsonElement>(serviceUrl, "/generate-scenes", new
        {
            movie_id = movieId,
            scenes   = movie.Scenes.Select(s => new { s.Description, s.CameraAngle, s.Location })
        });

        movie.Status    = "scenes_ready";
        movie.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return ServiceResult<object>.Ok(result);
    }

    public async Task<ServiceResult<object>> GenerateTrailerAsync(
        Guid movieId, Guid userId, TrailerRequestDto dto)
    {
        var serviceUrl = _config["AIServices:TrailerServiceUrl"]!;
        var result = await _ai.PostAsync<JsonElement>(serviceUrl, "/generate-trailer", new
        {
            movie_id         = movieId,
            duration_seconds = dto.DurationSeconds,
            music_style      = dto.MusicStyle,
            add_subtitles    = dto.AddSubtitles,
            youtube_short    = dto.YoutubeShort
        });

        return ServiceResult<object>.Ok(result);
    }
}
