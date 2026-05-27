using CineGenAI.Core.DTOs;
using CineGenAI.Core.Models;

namespace CineGenAI.Core.Interfaces;

public interface IAuthService
{
    Task<ServiceResult<TokenResponseDto>> RegisterAsync(RegisterDto dto);
    Task<ServiceResult<TokenResponseDto>> LoginAsync(LoginDto dto);
    Task<ServiceResult<TokenResponseDto>> RefreshTokenAsync(string refreshToken);
    Task<ServiceResult<TokenResponseDto>> ExternalLoginAsync(string provider, string token);
    Task LogoutAsync(Guid userId);
    Task<ServiceResult> VerifyEmailAsync(string token);
    Task ForgotPasswordAsync(string email);
    Task<ServiceResult> ResetPasswordAsync(ResetPasswordDto dto);
    Task<UserProfileDto?> GetProfileAsync(Guid userId);
    Task<ServiceResult> UpdateProfileAsync(Guid userId, UpdateProfileDto dto);
    Task<int> GetTotalUsersAsync();
    Task<decimal> GetTodayRevenueAsync();
    Task<object> GetAllUsersAsync(int page, int pageSize, string? search);
    Task UpdateUserRoleAsync(Guid userId, int roleId);
    Task SetUserActiveAsync(Guid userId, bool active);
}

public interface IMovieService
{
    Task<object> GetByUserAsync(Guid userId, int page, int pageSize);
    Task<object> GetPublicAsync(int page, int pageSize);
    Task<Movie?> GetByIdAsync(Guid id, Guid requestingUserId);
    Task<Movie>  CreateAsync(Guid userId, CreateMovieDto dto);
    Task<ServiceResult> UpdateAsync(Guid id, Guid userId, UpdateMovieDto dto);
    Task DeleteAsync(Guid id, Guid userId);
    Task<ServiceResult> PublishAsync(Guid id, Guid userId);
    Task<object> GetExportOptionsAsync(Guid id, Guid userId);
    Task<object> GetAllAdminAsync(int page, int pageSize);
    Task AdminDeleteAsync(Guid id);
    Task<int> GetTotalCountAsync();
}

public interface ISceneService
{
    Task<List<Scene>> GetByMovieAsync(Guid movieId);
    Task<Scene?> GetByIdAsync(Guid id);
    Task<Scene> CreateAsync(Guid movieId, Scene scene);
    Task UpdateAsync(Scene scene);
    Task DeleteAsync(Guid id);
    Task ReorderAsync(Guid movieId, List<Guid> orderedIds);
}

public interface IRenderJobService
{
    Task<RenderJob> EnqueueRenderAsync(Guid movieId, Guid userId, RenderRequestDto dto);
    Task<RenderJob> EnqueueExportAsync(Guid movieId, Guid userId, ExportRequestDto dto);
    Task<object> GetAllAsync(string? status, int page, int pageSize);
    Task<int> GetPendingCountAsync();
    Task<object> GetGpuUtilizationAsync();
    Task CancelAsync(Guid jobId);
    Task<object> GetAIUsageStatsAsync(DateTime from, DateTime to);
}

public interface IAIOrchestrationService
{
    Task<ServiceResult<object>> GenerateScreenplayAsync(Guid movieId, Guid userId, ScreenplayRequestDto dto);
    Task<ServiceResult<object>> GenerateStoryboardAsync(Guid movieId, Guid userId);
    Task<ServiceResult<object>> GenerateCharactersAsync(Guid movieId, Guid userId, CharacterGenerationDto dto);
    Task<ServiceResult<object>> GenerateVoicesAsync(Guid movieId, Guid userId, VoiceGenerationDto dto);
    Task<ServiceResult<object>> GenerateScenesAsync(Guid movieId, Guid userId);
    Task<ServiceResult<object>> GenerateTrailerAsync(Guid movieId, Guid userId, TrailerRequestDto dto);
}

public interface IStorageService
{
    Task<string> UploadAsync(Stream stream, string fileName, string contentType, string? folder = null);
    Task<string> GetSignedUrlAsync(string blobPath, TimeSpan expiry);
    Task DeleteAsync(string blobPath);
}

public interface IPaymentService
{
    Task<object> GetPlansAsync();
    Task<object> CreateStripeSessionAsync(Guid userId, CreateCheckoutDto dto);
    Task<object> CreateRazorpayOrderAsync(Guid userId, CreateCheckoutDto dto);
    Task HandleStripeWebhookAsync(string payload, string signature);
    Task HandleRazorpayWebhookAsync(string payload, string signature);
    Task<object?> GetSubscriptionAsync(Guid userId);
    Task<object> GetPaymentHistoryAsync(Guid userId, int page, int pageSize);
    Task CancelSubscriptionAsync(Guid userId);
}

public interface INotificationService
{
    Task SendAsync(Guid userId, string title, string body, string type, Guid? referenceId = null);
    Task<object> GetForUserAsync(Guid userId, int page, int pageSize);
    Task MarkReadAsync(Guid notificationId, Guid userId);
    Task MarkAllReadAsync(Guid userId);
}

public interface IModerationService
{
    Task<int> GetPendingFlagsCountAsync();
    Task<object> GetFlagsAsync(string? status, int page, int pageSize);
    Task ReviewFlagAsync(Guid flagId, Guid reviewerUserId, ReviewFlagDto dto);
    Task<bool> CheckContentAsync(string content);
    Task FlagAsync(string entityType, Guid entityId, Guid? reportedBy, string reason);
}

public interface IAIServiceClient
{
    Task<T> PostAsync<T>(string serviceUrl, string endpoint, object payload);
}

public interface IAuditLogService
{
    Task LogAsync(AuditLogEntry entry);
}

public class AuditLogEntry
{
    public Guid?   UserId         { get; set; }
    public string  Action         { get; set; } = string.Empty;
    public string? EntityType     { get; set; }
    public string? EntityId       { get; set; }
    public string? IpAddress      { get; set; }
    public string? UserAgent      { get; set; }
    public string? RequestPath    { get; set; }
    public string? RequestBody    { get; set; }
    public int?    ResponseStatus { get; set; }
    public bool    IsSuccess      { get; set; } = true;
    public string? ErrorDetail    { get; set; }
}
