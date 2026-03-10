using BattleTanks_Backend.DTOs.Rooms;
using BattleTanks_Backend.Models;

namespace BattleTanks_Backend.Services;

public interface IRoomService
{
    Task<IEnumerable<RoomResponseDto>> GetAllRoomsAsync();
    Task<RoomResponseDto?> GetRoomByIdAsync(int id);
    Task<RoomResponseDto?> CreateRoomAsync(CreateRoomDto dto, int creatorId);
    Task<RoomResponseDto?> JoinRoomAsync(int roomId, int playerId);
    Task<List<PlayerRankingDto>> GetTopPlayersAsync();
}

