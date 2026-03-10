/**
 * Script de validación K6 - Actividad 1
 * Objetivo: Validar instalación de K6 y conexión con InfluxDB
 * Endpoint testeado: GET /api/rooms/ranking/top
 */

import http from 'k6/http';
import { check, sleep } from 'k6';

// Configuración básica: 1 usuario virtual durante 10 segundos
export const options = {
  vus: 1,
  duration: '10s',
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% de requests < 500ms
    http_req_failed: ['rate<0.01'],   // Menos del 1% de errores
  },
};

const BASE_URL = 'http://localhost:5194';

export default function () {
  // GET /api/rooms/ranking/top (endpoint público con caché Redis)
  const res = http.get(`${BASE_URL}/api/rooms/ranking/top`);

  // Validaciones
  check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
    'response is array': (r) => {
      try {
        const body = JSON.parse(r.body);
        return Array.isArray(body);
      } catch (e) {
        return false;
      }
    },
  });

  sleep(1);
}

