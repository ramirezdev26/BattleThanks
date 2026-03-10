namespace BattleTanks_Backend.DTOs.Rooms;

/// <summary>
/// DTO para representar un jugador en el ranking
/// </summary>
public class PlayerRankingDto
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public int TotalScore { get; set; }
    public int GamesPlayed { get; set; }
    public int Wins { get; set; }
}

