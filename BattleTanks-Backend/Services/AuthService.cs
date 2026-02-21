using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using BattleTanks_Backend.Data;
using BattleTanks_Backend.DTOs.Auth;
using BattleTanks_Backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace BattleTanks_Backend.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;

    public AuthService(AppDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    public async Task<Player?> RegisterAsync(RegisterDto dto)
    {
        // Verificar si el usuario ya existe
        var existingUser = await _context.Players
            .FirstOrDefaultAsync(p => p.Username == dto.Username || p.Email == dto.Email);

        if (existingUser != null)
        {
            return null; // Usuario ya existe
        }

        // Hashear la contraseña
        var passwordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);

        // Crear nuevo jugador
        var player = new Player
        {
            Username = dto.Username,
            Email = dto.Email,
            PasswordHash = passwordHash,
            CreatedAt = DateTime.UtcNow,
            GamesPlayed = 0,
            Wins = 0,
            TotalScore = 0
        };

        _context.Players.Add(player);
        await _context.SaveChangesAsync();

        return player;
    }

    public async Task<LoginResponseDto?> LoginAsync(LoginDto dto)
    {
        // Buscar usuario por username
        var player = await _context.Players
            .AsNoTracking()  // Optimización: Sin tracking para consultas de solo lectura
            .FirstOrDefaultAsync(p => p.Username == dto.Username);

        if (player == null)
        {
            return null; // Usuario no encontrado
        }

        // Verificar contraseña
        if (!BCrypt.Net.BCrypt.Verify(dto.Password, player.PasswordHash))
        {
            return null; // Contraseña incorrecta
        }

        // Generar token JWT
        var token = GenerateJwtToken(player);
        var expirationHours = Convert.ToDouble(_configuration["Jwt:ExpirationHours"]);

        return new LoginResponseDto
        {
            Token = token,
            ExpiresAt = DateTime.UtcNow.AddHours(expirationHours),
            UserId = player.Id,
            Username = player.Username,
            Email = player.Email
        };
    }

    public string GenerateJwtToken(Player player)
    {
        var securityKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!));
        var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, player.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Name, player.Username),
            new Claim(JwtRegisteredClaimNames.Email, player.Email),
            new Claim(ClaimTypes.NameIdentifier, player.Id.ToString()),
            new Claim("TotalScore", player.TotalScore.ToString())
        };

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddHours(
                Convert.ToDouble(_configuration["Jwt:ExpirationHours"])),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
