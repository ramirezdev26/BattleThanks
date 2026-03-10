namespace BattleTanks_Backend.Models;

/// <summary>
/// Representa un jugador en el sistema Battle Tanks
/// </summary>
public class Player
{
    public int Id { get; set; }
    
    public required string Username { get; set; }
    
    public required string Email { get; set; }
    
    public required string PasswordHash { get; set; }
    
    public DateTime CreatedAt { get; set; }
    
    // Estadísticas del jugador
    public int GamesPlayed { get; set; } = 0;
    
    public int Wins { get; set; } = 0;
    
    public int TotalScore { get; set; } = 0;
    
    // Relación: Un jugador puede tener múltiples puntuaciones
    public ICollection<Score> Scores { get; set; } = new List<Score>();
    
    // Relación: Un jugador puede participar en múltiples sesiones de juego
    public ICollection<GameSession> GameSessions { get; set; } = new List<GameSession>();
}
