namespace CineGenAI.Core.DTOs;

public record RegisterDto(
    string FullName,
    string Email,
    string Username,
    string Password,
    string Language = "en"
);

public record LoginDto(
    string Email,
    string Password
);

public record ExternalLoginDto(string Token);

public record ForgotPasswordDto(string Email);

public record ResetPasswordDto(
    string Token,
    string NewPassword
);

public record UpdateProfileDto(
    string? FullName,
    string? Username,
    string? PreferredLanguage,
    string? ProfilePictureUrl
);

public record UpdateRoleDto(int RoleId);

public record ReviewFlagDto(
    string Status,
    string? ReviewNotes
);

public record TokenResponseDto(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresAt,
    UserProfileDto User
);

public record UserProfileDto(
    Guid   Id,
    string Email,
    string FullName,
    string Username,
    string Role,
    string? ProfilePictureUrl,
    string PreferredLanguage,
    bool   IsEmailVerified
);

public record CreateCheckoutDto(
    int    PlanId,
    string BillingCycle,  // monthly | yearly
    string Provider       // stripe | razorpay
);
