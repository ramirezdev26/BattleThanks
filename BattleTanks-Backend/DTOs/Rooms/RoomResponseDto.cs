using BattleTanks_Backend.Models;

namespace BattleTanks_Backend.DTOs.Rooms;

public class RoomResponseDto
{
    public int Id { get; set; }
    
    public required string Name { get; set; }
    
    public string? MapName { get; set; }
    
    public int CurrentPlayers { get; set; }
    
    public int MaxPlayers { get; set; }
    
    public string Status { get; set; } = "Waiting";
    
    public DateTime CreatedAt { get; set; }
    
    public bool IsFull => CurrentPlayers >= MaxPlayers;
}
