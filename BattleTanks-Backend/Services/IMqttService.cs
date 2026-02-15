namespace BattleTanks_Backend.Services;

public interface IMqttService
{
    Task ConnectAsync();
    Task PublishAsync(string topic, string payload);
}

