/**
 * Script de Prueba de Carga - SignalR WebSocket
 * Actividad 2 - Lab 08
 *
 * Objetivo: Simular 20 jugadores enviando movimiento en tiempo real
 * Métricas: Latencia promedio, picos de congestión
 */

import ws from 'k6/ws';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

// Métricas personalizadas
const messagesReceived = new Counter('messages_received');
const connectionDuration = new Trend('connection_duration');
const pingLatency = new Trend('ping_latency');

export const options = {
  vus: 20,
  duration: '1m',
  thresholds: {
    ws_connecting: ['p(95)<1000'],       // Tiempo de conexión < 1s
    'messages_received': ['count>0'],    // Al menos recibir mensajes
    'ping_latency': ['p(95)<200'],       // Latencia ping < 200ms
  },
};

const WS_URL = 'ws://localhost:5194/hubs/game';

export default function () {
  const playerId = `Player_${__VU}`;
  let pingStartTime = 0;
  const startTime = Date.now();

  const res = ws.connect(WS_URL, {}, function (socket) {
    socket.on('open', () => {
      console.log(`${playerId} connected to SignalR Hub`);

      // SignalR Handshake Protocol
      socket.send(JSON.stringify({ protocol: 'json', version: 1 }) + '\x1e');

      sleep(0.5);

      // JoinGame event
      const joinMessage = JSON.stringify({
        type: 1,
        target: 'JoinGame',
        arguments: [playerId]
      }) + '\x1e';

      socket.send(joinMessage);
      console.log(`${playerId} sent JoinGame`);

      sleep(1);

      // Simular movimiento (10 veces)
      for (let i = 0; i < 10; i++) {
        const moveMessage = JSON.stringify({
          type: 1,
          target: 'SendMove',
          arguments: [
            Math.random() * 800,  // x
            Math.random() * 600,  // y
            'arriba'              // direction
          ]
        }) + '\x1e';

        socket.send(moveMessage);
        sleep(0.2);
      }

      // Enviar Ping para medir latencia
      pingStartTime = Date.now();
      const pingMessage = JSON.stringify({
        type: 1,
        target: 'Ping',
        arguments: []
      }) + '\x1e';

      socket.send(pingMessage);
      console.log(`${playerId} sent Ping`);

      // Mantener conexión abierta
      sleep(3);

      // Cerrar conexión
      socket.close();
    });

    socket.on('message', (data) => {
      messagesReceived.add(1);

      // Detectar Pong response
      if (data.includes('Pong') && pingStartTime > 0) {
        const latency = Date.now() - pingStartTime;
        pingLatency.add(latency);
        console.log(`${playerId} received Pong - Latency: ${latency}ms`);
        pingStartTime = 0;
      }
    });

    socket.on('close', () => {
      const duration = Date.now() - startTime;
      connectionDuration.add(duration);
      console.log(`${playerId} disconnected after ${duration}ms`);
    });

    socket.on('error', (e) => {
      console.error(`${playerId} error:`, e);
    });
  });

  check(res, {
    'SignalR connected': (r) => r && r.status === 101,
  });
}

