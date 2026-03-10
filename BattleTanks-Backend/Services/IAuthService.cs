using BattleTanks_Backend.DTOs.Auth;
using BattleTanks_Backend.Models;

namespace BattleTanks_Backend.Services;

public interface IAuthService
{
    Task<Player?> RegisterAsync(RegisterDto dto);
    Task<LoginResponseDto?> LoginAsync(LoginDto dto);
    string GenerateJwtToken(Player player);
}

