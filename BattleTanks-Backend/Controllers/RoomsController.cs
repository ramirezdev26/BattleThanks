using System.Security.Claims;
using BattleTanks_Backend.DTOs.Rooms;
using BattleTanks_Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BattleTanks_Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RoomsController : ControllerBase
{
    private readonly IRoomService _roomService;

    public RoomsController(IRoomService roomService)
    {
        _roomService = roomService;
    }

    /// <summary>
    /// Obtener todas las salas disponibles
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetRooms()
    {
        var rooms = await _roomService.GetAllRoomsAsync();
        return Ok(rooms);
    }

    /// <summary>
    /// Obtener una sala específica por ID
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetRoom(int id)
    {
        var room = await _roomService.GetRoomByIdAsync(id);

        if (room == null)
        {
            return NotFound(new { message = "Room not found" });
        }

        return Ok(room);
    }

    /// <summary>
    /// Crear una nueva sala (requiere autenticación)
    /// </summary>
    [HttpPost]
    [Authorize]
    public async Task<IActionResult> CreateRoom([FromBody] CreateRoomDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        // Obtener el ID del usuario del token JWT
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new { message = "Invalid token" });
        }

        var room = await _roomService.CreateRoomAsync(dto, userId);

        if (room == null)
        {
            return BadRequest(new { message = "Could not create room" });
        }

        return CreatedAtAction(nameof(GetRoom), new { id = room.Id }, room);
    }

    /// <summary>
    /// Unirse a una sala existente (requiere autenticación)
    /// </summary>
    [HttpPut("{id}/join")]
    [Authorize]
    public async Task<IActionResult> JoinRoom(int id)
    {
        // Obtener el ID del usuario del token JWT
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new { message = "Invalid token" });
        }

        var room = await _roomService.JoinRoomAsync(id, userId);

        if (room == null)
        {
            return Conflict(new { message = "Room is full or not found" });
        }

        return Ok(room);
    }

    /// <summary>
    /// Obtener el ranking de los top 10 jugadores (con caché Redis)
    /// </summary>
    [HttpGet("ranking/top")]
    public async Task<IActionResult> GetTopPlayers()
    {
        var topPlayers = await _roomService.GetTopPlayersAsync();
        return Ok(topPlayers);
    }
}
