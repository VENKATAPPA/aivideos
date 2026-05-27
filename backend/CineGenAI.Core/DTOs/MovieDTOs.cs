namespace CineGenAI.Core.DTOs;

public record CreateMovieDto(
    string  Title,
    string? Description,
    string? Genre,
    string  Language,
    string? ToneStyle,
    string? TargetFormat
);

public record UpdateMovieDto(
    string? Title,
    string? Description,
    string? Genre,
    string? Language,
    string? ToneStyle,
    bool?   IsPublic
);

public record ScreenplayRequestDto(
    string  Prompt,
    string  Language,
    string? Genre,
    string? ToneStyle,
    int     TargetDurationMinutes = 10
);

public record CharacterGenerationDto(
    string  Name,
    string? Role,
    string? Description,
    string? CostumeStyle,
    string? Emotion,
    bool    IsRealPerson = false,
    string? ConsentDocUrl = null
);

public record VoiceGenerationDto(
    Guid    CharacterId,
    string  Language,
    string? VoiceProfile,
    string? Emotion,
    bool    IsCloned = false,
    string? ConsentDocUrl = null
);

public record RenderRequestDto(
    string  Resolution = "1080p",
    int     FrameRate  = 24,
    bool    Watermark  = true,
    string  Format     = "mp4"
);

public record ExportRequestDto(
    string Format,      // mp4 | mov | youtube | instagram_reel | tiktok
    string Resolution,  // 720p | 1080p | 4k
    int    FrameRate
);

public record TrailerRequestDto(
    int     DurationSeconds = 120,
    string? MusicStyle      = "epic",
    bool    AddSubtitles    = true,
    bool    YoutubeShort    = false
);

public record MovieSummaryDto(
    Guid    Id,
    string  Title,
    string? ThumbnailUrl,
    string  Status,
    string  Genre,
    string  Language,
    int     DurationSeconds,
    DateTime CreatedAt
);

public class ServiceResult<T>
{
    public bool    Succeeded { get; set; }
    public string? Error     { get; set; }
    public T?      Data      { get; set; }

    public static ServiceResult<T> Ok(T data)    => new() { Succeeded = true,  Data  = data };
    public static ServiceResult<T> Fail(string e) => new() { Succeeded = false, Error = e   };
}

public class ServiceResult
{
    public bool    Succeeded { get; set; }
    public string? Error     { get; set; }

    public static ServiceResult Ok()             => new() { Succeeded = true  };
    public static ServiceResult Fail(string e)   => new() { Succeeded = false, Error = e };
}
