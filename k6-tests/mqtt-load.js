/**
 * Script de Prueba de Carga - MQTT
 * Actividad 2 - Lab 08
 *
 * NOTA: K6 no tiene soporte nativo para MQTT.
 * Este script documenta la limitación y propone alternativas.
 *
 * Objetivo: Simular 50 dispositivos suscritos a eventos de chat
 * Validar que todos los clientes reciban mensajes sin pérdida
 */

import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 50,
  duration: '30s',
};

/**
 * LIMITACIÓN: K6 no soporta MQTT nativamente
 *
 * Alternativas propuestas:
 *
 * 1. Usar extensión xk6-mqtt:
 *    - Requiere compilar K6 personalizado
 *    - GitHub: https://github.com/pmalhaire/xk6-mqtt
 *    - Comando: xk6 build --with github.com/pmalhaire/xk6-mqtt
 *
 * 2. Usar HTTP REST API de EMQX:
 *    - EMQX expone API REST en puerto 18083
 *    - Permite publicar mensajes via HTTP
 *    - Limitado, no simula suscripciones reales
 *
 * 3. Usar herramienta especializada MQTT:
 *    - MQTT-stresser: https://github.com/flaviostutz/mqtt-stresser
 *    - emqtt-bench: Incluido con EMQX
 *
 * 4. Probar via WebSocket (puerto 8083):
 *    - EMQX soporta MQTT sobre WebSocket
 *    - K6 sí soporta WebSocket
 */

const EMQX_API_URL = 'http://localhost:18083/api/v5/publish';
const EMQX_API_KEY = 'admin';  // Usuario por defecto EMQX
const EMQX_API_SECRET = 'public';  // Password por defecto EMQX

export default function () {
  // Simulación: Publicar mensaje de chat via API REST de EMQX
  const payload = JSON.stringify({
    topic: 'battletanks/room1/chat',
    payload: JSON.stringify({
      playerId: `player_${__VU}`,
      playerName: `Player ${__VU}`,
      message: `Test message from VU ${__VU}`,
      timestamp: Date.now(),
    }),
    qos: 0,
    retain: false,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Basic ${encodedCredentials()}`,
    },
  };

  const res = http.post(EMQX_API_URL, payload, params);

  check(res, {
    'MQTT publish via API status 2xx': (r) => r.status >= 200 && r.status < 300,
  });
}

function encodedCredentials() {
  // Base64 encode "admin:public"
  return 'YWRtaW46cHVibGlj';
}

/**
 * RECOMENDACIÓN PARA TESTING MQTT REAL:
 *
 * Usar emqtt-bench (incluido con EMQX):
 *
 * # Simular 50 suscriptores
 * docker exec battletanks-mqtt emqtt_bench sub \
 *   -t battletanks/room1/chat \
 *   -c 50 \
 *   -i 10
 *
 * # Simular 10 publicadores
 * docker exec battletanks-mqtt emqtt_bench pub \
 *   -t battletanks/room1/chat \
 *   -c 10 \
 *   -I 100 \
 *   -s 256
 *
 * Métricas:
 * - QoS: Quality of Service
 * - Throughput: Mensajes por segundo
 * - Latencia: Tiempo de entrega
 * - Pérdida: Mensajes no recibidos
 */

