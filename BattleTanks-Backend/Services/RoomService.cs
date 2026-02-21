using System.Text.Json;
using BattleTanks_Backend.Data;
using BattleTanks_Backend.DTOs.Rooms;
using BattleTanks_Backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Distributed;

namespace BattleTanks_Backend.Services;

public class RoomService : IRoomService
{
    private readonly AppDbContext _context;
    private readonly IDistributedCache _cache;

    public RoomService(AppDbContext context, IDistributedCache cache)
    {
        _context = context;
        _cache = cache;
    }

    public async Task<IEnumerable<RoomResponseDto>> GetAllRoomsAsync()
    {
        var rooms = await _context.GameSessions
            .AsNoTracking()  // Optimización: Sin tracking para consultas de solo lectura
            .Include(g => g.Players)
            .Where(g => g.Status == GameSessionStatus.Waiting || g.Status == GameSessionStatus.InProgress)
            .ToListAsync();

        return rooms.Select(r => new RoomResponseDto
        {
            Id = r.Id,
            Name = r.Name,
            MapName = r.MapName,
            CurrentPlayers = r.Players.Count,
            MaxPlayers = r.MaxPlayers,
            Status = r.Status.ToString(),
            CreatedAt = r.CreatedAt
        });
    }

    public async Task<RoomResponseDto?> GetRoomByIdAsync(int id)
    {
        var room = await _context.GameSessions
            .Include(g => g.Players)
            .FirstOrDefaultAsync(g => g.Id == id);

        if (room == null)
        {
            return null;
        }

        return new RoomResponseDto
        {
            Id = room.Id,
            Name = room.Name,
            MapName = room.MapName,
            CurrentPlayers = room.Players.Count,
            MaxPlayers = room.MaxPlayers,
            Status = room.Status.ToString(),
            CreatedAt = room.CreatedAt
        };
    }

    public async Task<RoomResponseDto?> CreateRoomAsync(CreateRoomDto dto, int creatorId)
    {
        // Buscar al jugador creador
        var creator = await _context.Players.FindAsync(creatorId);
        if (creator == null)
        {
            return null;
        }

        // Crear nueva sesión de juego
        var gameSession = new GameSession
        {
            Name = dto.Name,
            MapName = dto.MapName,
            MaxPlayers = dto.MaxPlayers,
            Status = GameSessionStatus.Waiting,
            CreatedAt = DateTime.UtcNow
        };

        // Agregar el creador como primer jugador
        gameSession.Players.Add(creator);

        _context.GameSessions.Add(gameSession);
        await _context.SaveChangesAsync();

        return new RoomResponseDto
        {
            Id = gameSession.Id,
            Name = gameSession.Name,
            MapName = gameSession.MapName,
            CurrentPlayers = 1,
            MaxPlayers = gameSession.MaxPlayers,
            Status = gameSession.Status.ToString(),
            CreatedAt = gameSession.CreatedAt
        };
    }

    public async Task<RoomResponseDto?> JoinRoomAsync(int roomId, int playerId)
    {
        // Buscar la sala
        var room = await _context.GameSessions
            .Include(g => g.Players)
            .FirstOrDefaultAsync(g => g.Id == roomId);

        if (room == null)
        {
            return null; // Sala no encontrada
        }

        // Verificar si la sala está llena
        if (room.Players.Count >= room.MaxPlayers)
        {
            return null; // Sala llena
        }

        // Verificar si el jugador ya está en la sala
        if (room.Players.Any(p => p.Id == playerId))
        {
            // Ya está en la sala, retornar información actual
            return new RoomResponseDto
            {
                Id = room.Id,
                Name = room.Name,
                MapName = room.MapName,
                CurrentPlayers = room.Players.Count,
                MaxPlayers = room.MaxPlayers,
                Status = room.Status.ToString(),
                CreatedAt = room.CreatedAt
            };
        }

        // Buscar al jugador
        var player = await _context.Players.FindAsync(playerId);
        if (player == null)
        {
            return null; // Jugador no encontrado
        }

        // Agregar jugador a la sala
        room.Players.Add(player);

        // Si la sala se llena, cambiar estado a InProgress
        if (room.Players.Count >= room.MaxPlayers)
        {
            room.Status = GameSessionStatus.InProgress;
            room.StartedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();

        return new RoomResponseDto
        {
            Id = room.Id,
            Name = room.Name,
            MapName = room.MapName,
            CurrentPlayers = room.Players.Count,
            MaxPlayers = room.MaxPlayers,
            Status = room.Status.ToString(),
            CreatedAt = room.CreatedAt
        };
    }

    /// <summary>
    /// Obtiene el top 10 de jugadores por puntuación usando caché Redis
    /// </summary>
    public async Task<List<PlayerRankingDto>> GetTopPlayersAsync()
    {
        var cacheKey = "ranking:top10";

        // Intentar obtener del caché
        var cachedData = await _cache.GetStringAsync(cacheKey);

        if (cachedData != null)
        {
            return JsonSerializer.Deserialize<List<PlayerRankingDto>>(cachedData)
                   ?? new List<PlayerRankingDto>();
        }

        // Si no está en caché, consultar base de datos
        var topPlayers = await _context.Players
            .AsNoTracking()
            .OrderByDescending(p => p.TotalScore)
            .Take(10)
            .Select(p => new PlayerRankingDto
            {
                Id = p.Id,
                Username = p.Username,
                TotalScore = p.TotalScore,
                GamesPlayed = p.GamesPlayed,
                Wins = p.Wins
            })
            .ToListAsync();

        // Guardar en Redis con expiración de 5 minutos
        var cacheOptions = new DistributedCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5)
        };

        await _cache.SetStringAsync(
            cacheKey,
            JsonSerializer.Serialize(topPlayers),
            cacheOptions
        );

        return topPlayers;
    }
}
