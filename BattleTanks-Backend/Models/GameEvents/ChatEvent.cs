namespace BattleTanks_Backend.Models.GameEvents;

public class ChatEvent
{
    public string PlayerId { get; set; } = string.Empty;
    public string PlayerName { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
}

