namespace BattleTanks_Backend.Models;

/// <summary>
/// Representa una sesión de juego/sala de juego
/// </summary>
public class GameSession
{
    public int Id { get; set; }
    
    public required string Name { get; set; }
    
    public string? MapName { get; set; }
    
    public int MaxPlayers { get; set; } = 4;
    
    public GameSessionStatus Status { get; set; } = GameSessionStatus.Waiting;
    
    public DateTime CreatedAt { get; set; }
    
    public DateTime? StartedAt { get; set; }
    
    public DateTime? FinishedAt { get; set; }
    
    // Relación: Una sesión puede tener múltiples jugadores
    public ICollection<Player> Players { get; set; } = new List<Player>();
    
    // Relación: Una sesión puede tener múltiples puntuaciones
    public ICollection<Score> Scores { get; set; } = new List<Score>();
}

/// <summary>
/// Estados posibles de una sesión de juego
/// </summary>
public enum GameSessionStatus
{
    Waiting,      // Esperando jugadores
    InProgress,   // Partida en curso
    Finished,     // Partida finalizada
    Cancelled     // Partida cancelada
}
