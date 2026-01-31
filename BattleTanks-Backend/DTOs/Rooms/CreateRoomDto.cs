using System.ComponentModel.DataAnnotations;

namespace BattleTanks_Backend.DTOs.Rooms;

public class CreateRoomDto
{
    [Required(ErrorMessage = "Room name is required")]
    [StringLength(100, MinimumLength = 3, ErrorMessage = "Room name must be between 3 and 100 characters")]
    public required string Name { get; set; }
    
    [StringLength(50, ErrorMessage = "Map name cannot exceed 50 characters")]
    public string? MapName { get; set; }
    
    [Range(2, 4, ErrorMessage = "Max players must be between 2 and 4")]
    public int MaxPlayers { get; set; } = 4;
}
