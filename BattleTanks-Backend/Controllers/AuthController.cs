using BattleTanks_Backend.DTOs.Auth;
using BattleTanks_Backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace BattleTanks_Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    /// <summary>
    /// Registrar un nuevo jugador
    /// </summary>
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        var player = await _authService.RegisterAsync(dto);

        if (player == null)
        {
            return Conflict(new { message = "Username or email already exists" });
        }

        return CreatedAtAction(
            nameof(Register),
            new
            {
                id = player.Id,
                username = player.Username,
                email = player.Email,
                createdAt = player.CreatedAt
            });
    }

    /// <summary>
    /// Iniciar sesión y obtener token JWT
    /// </summary>
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        var response = await _authService.LoginAsync(dto);

        if (response == null)
        {
            return Unauthorized(new { message = "Invalid username or password" });
        }

        return Ok(response);
    }
}
