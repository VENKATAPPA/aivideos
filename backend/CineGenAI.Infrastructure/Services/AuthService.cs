using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using CineGenAI.Core.DTOs;
using CineGenAI.Core.Interfaces;
using CineGenAI.Core.Models;
using CineGenAI.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace CineGenAI.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly CineGenDbContext _db;
    private readonly IConfiguration  _config;

    public AuthService(CineGenDbContext db, IConfiguration config)
    {
        _db     = db;
        _config = config;
    }

    public async Task<ServiceResult<TokenResponseDto>> RegisterAsync(RegisterDto dto)
    {
        if (await _db.Users.AnyAsync(u => u.Email == dto.Email))
            return ServiceResult<TokenResponseDto>.Fail("Email already registered.");

        if (await _db.Users.AnyAsync(u => u.Username == dto.Username))
            return ServiceResult<TokenResponseDto>.Fail("Username already taken.");

        var creatorRole = await _db.Roles.FirstAsync(r => r.Name == "Creator");
        var user = new User
        {
            Email               = dto.Email.ToLowerInvariant(),
            PasswordHash        = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            FullName            = dto.FullName,
            Username            = dto.Username,
            RoleId              = creatorRole.Id,
            PreferredLanguage   = dto.Language,
            EmailVerifyToken    = GenerateSecureToken()
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        // TODO: send verification email via email service
        return ServiceResult<TokenResponseDto>.Ok(await BuildTokenResponse(user));
    }

    public async Task<ServiceResult<TokenResponseDto>> LoginAsync(LoginDto dto)
    {
        var user = await _db.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Email == dto.Email.ToLowerInvariant());

        if (user is null || user.PasswordHash is null ||
            !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            return ServiceResult<TokenResponseDto>.Fail("Invalid credentials.");

        if (!user.IsActive)
            return ServiceResult<TokenResponseDto>.Fail("Account suspended.");

        user.LastLoginAt = DateTime.UtcNow;
        var response = await BuildTokenResponse(user);
        await _db.SaveChangesAsync();

        return ServiceResult<TokenResponseDto>.Ok(response);
    }

    public async Task<ServiceResult<TokenResponseDto>> RefreshTokenAsync(string refreshToken)
    {
        var user = await _db.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.RefreshToken == refreshToken &&
                                      u.RefreshTokenExpiry > DateTime.UtcNow);

        if (user is null)
            return ServiceResult<TokenResponseDto>.Fail("Invalid or expired refresh token.");

        return ServiceResult<TokenResponseDto>.Ok(await BuildTokenResponse(user));
    }

    public async Task<ServiceResult<TokenResponseDto>> ExternalLoginAsync(string provider, string token)
    {
        // Validate token with Google/Microsoft and extract claims
        // For brevity, placeholder - real impl validates with provider SDK
        throw new NotImplementedException("Implement with Google/Microsoft SDK validation.");
    }

    public async Task LogoutAsync(Guid userId)
    {
        var user = await _db.Users.FindAsync(userId);
        if (user is null) return;
        user.RefreshToken       = null;
        user.RefreshTokenExpiry = null;
        await _db.SaveChangesAsync();
    }

    public async Task<ServiceResult> VerifyEmailAsync(string token)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.EmailVerifyToken == token);
        if (user is null) return ServiceResult.Fail("Invalid token.");
        user.IsEmailVerified = true;
        user.EmailVerifyToken = null;
        await _db.SaveChangesAsync();
        return ServiceResult.Ok();
    }

    public async Task ForgotPasswordAsync(string email)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email.ToLowerInvariant());
        if (user is null) return;
        user.PasswordResetToken  = GenerateSecureToken();
        user.PasswordResetExpiry = DateTime.UtcNow.AddHours(1);
        await _db.SaveChangesAsync();
        // TODO: send email
    }

    public async Task<ServiceResult> ResetPasswordAsync(ResetPasswordDto dto)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u =>
            u.PasswordResetToken == dto.Token && u.PasswordResetExpiry > DateTime.UtcNow);
        if (user is null) return ServiceResult.Fail("Invalid or expired token.");
        user.PasswordHash        = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        user.PasswordResetToken  = null;
        user.PasswordResetExpiry = null;
        await _db.SaveChangesAsync();
        return ServiceResult.Ok();
    }

    public async Task<UserProfileDto?> GetProfileAsync(Guid userId)
    {
        return await _db.Users
            .Include(u => u.Role)
            .Where(u => u.Id == userId)
            .Select(u => new UserProfileDto(u.Id, u.Email, u.FullName, u.Username,
                u.Role!.Name, u.ProfilePictureUrl, u.PreferredLanguage, u.IsEmailVerified))
            .FirstOrDefaultAsync();
    }

    public async Task<ServiceResult> UpdateProfileAsync(Guid userId, UpdateProfileDto dto)
    {
        var user = await _db.Users.FindAsync(userId);
        if (user is null) return ServiceResult.Fail("User not found.");
        if (dto.FullName            is not null) user.FullName          = dto.FullName;
        if (dto.Username            is not null) user.Username          = dto.Username;
        if (dto.PreferredLanguage   is not null) user.PreferredLanguage = dto.PreferredLanguage;
        if (dto.ProfilePictureUrl   is not null) user.ProfilePictureUrl = dto.ProfilePictureUrl;
        user.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return ServiceResult.Ok();
    }

    public Task<int>     GetTotalUsersAsync()    => _db.Users.CountAsync();
    public Task<decimal> GetTodayRevenueAsync()  => Task.FromResult(0m); // Wire to Payments table

    public async Task<object> GetAllUsersAsync(int page, int pageSize, string? search)
    {
        var q = _db.Users.Include(u => u.Role).AsQueryable();
        if (!string.IsNullOrEmpty(search))
            q = q.Where(u => u.Email.Contains(search) || u.FullName.Contains(search));
        var total = await q.CountAsync();
        var items = await q.Skip((page - 1) * pageSize).Take(pageSize)
            .Select(u => new { u.Id, u.Email, u.FullName, u.Username, Role = u.Role!.Name, u.IsActive, u.CreatedAt })
            .ToListAsync();
        return new { total, page, pageSize, items };
    }

    public async Task UpdateUserRoleAsync(Guid userId, int roleId)
    {
        var user = await _db.Users.FindAsync(userId) ?? throw new KeyNotFoundException();
        user.RoleId = roleId;
        await _db.SaveChangesAsync();
    }

    public async Task SetUserActiveAsync(Guid userId, bool active)
    {
        var user = await _db.Users.FindAsync(userId) ?? throw new KeyNotFoundException();
        user.IsActive = active;
        await _db.SaveChangesAsync();
    }

    // -------------------------------------------------------
    private async Task<TokenResponseDto> BuildTokenResponse(User user)
    {
        var expiryMinutes = int.Parse(_config["Jwt:AccessTokenExpiryMinutes"]!);
        var expiry        = DateTime.UtcNow.AddMinutes(expiryMinutes);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub,   user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(ClaimTypes.Role,               user.Role?.Name ?? "Creator"),
            new Claim(JwtRegisteredClaimNames.Jti,   Guid.NewGuid().ToString())
        };

        var key  = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:SecretKey"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer:   _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims:   claims,
            expires:  expiry,
            signingCredentials: creds
        );

        var refreshToken = GenerateSecureToken();
        var refreshDays  = int.Parse(_config["Jwt:RefreshTokenExpiryDays"]!);

        user.RefreshToken       = refreshToken;
        user.RefreshTokenExpiry = DateTime.UtcNow.AddDays(refreshDays);

        var profile = new UserProfileDto(
            user.Id, user.Email, user.FullName, user.Username,
            user.Role?.Name ?? "Creator", user.ProfilePictureUrl,
            user.PreferredLanguage, user.IsEmailVerified);

        return new TokenResponseDto(
            new JwtSecurityTokenHandler().WriteToken(token),
            refreshToken,
            expiry,
            profile
        );
    }

    private static string GenerateSecureToken()
    {
        var bytes = RandomNumberGenerator.GetBytes(64);
        return Convert.ToBase64String(bytes).Replace("+", "-").Replace("/", "_").Replace("=", "");
    }
}
