using MQTTnet;

namespace BattleTanks_Backend.Services;

public class MqttService : IMqttService
{
    private IMqttClient? _mqttClient;
    private readonly ILogger<MqttService> _logger;

    public MqttService(ILogger<MqttService> logger)
    {
        _logger = logger;
    }

    public async Task ConnectAsync()
    {
        var factory = new MqttClientFactory();
        _mqttClient = factory.CreateMqttClient();

        var options = new MqttClientOptionsBuilder()
            .WithTcpServer("localhost", 1883)
            .WithClientId($"BattleTanks-Backend-{Guid.NewGuid()}")
            .Build();

        var response = await _mqttClient.ConnectAsync(options, CancellationToken.None);

        if (response.ResultCode == MqttClientConnectResultCode.Success)
        {
            _logger.LogInformation("✅ Conectado al broker MQTT");
        }
        else
        {
            _logger.LogError($"❌ Error al conectar MQTT: {response.ResultCode}");
        }
    }

    public async Task PublishAsync(string topic, string payload)
    {
        if (_mqttClient == null || !_mqttClient.IsConnected)
        {
            _logger.LogWarning("MQTT desconectado. Intentando reconectar...");
            await ConnectAsync();
        }

        if (_mqttClient != null)
        {
            var message = new MqttApplicationMessageBuilder()
                .WithTopic(topic)
                .WithPayload(payload)
                .WithQualityOfServiceLevel(MQTTnet.Protocol.MqttQualityOfServiceLevel.AtMostOnce)
                .Build();

            await _mqttClient.PublishAsync(message, CancellationToken.None);
            _logger.LogInformation($"📤 MQTT: Publicado en {topic}");
        }
    }
}
