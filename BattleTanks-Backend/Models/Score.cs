namespace BattleTanks_Backend.Models;

/// <summary>
/// Representa la puntuación de un jugador en una sesión específica
/// </summary>
public class Score
{
    public int Id { get; set; }
    
    public int PlayerId { get; set; }
    
    public int GameSessionId { get; set; }
    
    public int Points { get; set; }
    
    public int Kills { get; set; } = 0;
    
    public int Deaths { get; set; } = 0;
    
    public DateTime RecordedAt { get; set; }
    
    // Relaciones de navegación
    public Player? Player { get; set; }
    
    public GameSession? GameSession { get; set; }
}
