/**
 * Script de Prueba de Carga - Autenticación REST
 * Actividad 2 - Lab 08
 *
 * Objetivo: Simular 100 usuarios registrándose y autenticándose simultáneamente
 * Métricas: Tiempos de respuesta, errores 4xx y 5xx
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Métricas personalizadas
const errorRate = new Rate('errors');
const loginDuration = new Trend('login_duration');
const registerDuration = new Trend('register_duration');

export const options = {
  vus: 100,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<2000'],  // 95% de requests < 2s
    http_req_failed: ['rate<0.05'],     // Menos del 5% de errores
    errors: ['rate<0.1'],               // Menos del 10% de errores
  },
};

const BASE_URL = 'http://localhost:5194';

export default function () {
  const timestamp = Date.now();
  const vuId = __VU;

  // 1. Registro de usuario
  const registerPayload = JSON.stringify({
    username: `testuser_${vuId}_${timestamp}`,
    email: `test_${vuId}_${timestamp}@example.com`,
    password: 'Test123!',
  });

  const registerRes = http.post(
    `${BASE_URL}/api/auth/register`,
    registerPayload,
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { name: 'Register' },
    }
  );

  const registerSuccess = check(registerRes, {
    'register status 200/201': (r) => r.status === 200 || r.status === 201,
    'register has no 5xx': (r) => r.status < 500,
  });

  errorRate.add(!registerSuccess);
  registerDuration.add(registerRes.timings.duration);

  sleep(1);

  // 2. Login con el usuario registrado
  const loginPayload = JSON.stringify({
    username: `testuser_${vuId}_${timestamp}`,
    password: 'Test123!',
  });

  const loginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    loginPayload,
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { name: 'Login' },
    }
  );

  const loginSuccess = check(loginRes, {
    'login status 200': (r) => r.status === 200,
    'login has token': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.token !== undefined;
      } catch (e) {
        return false;
      }
    },
    'login has no 5xx': (r) => r.status < 500,
  });

  errorRate.add(!loginSuccess);
  loginDuration.add(loginRes.timings.duration);

  sleep(1);

  // 3. Consultar ranking (endpoint con caché Redis)
  const rankingRes = http.get(`${BASE_URL}/api/rooms/ranking/top`, {
    tags: { name: 'Ranking' },
  });

  check(rankingRes, {
    'ranking status 200': (r) => r.status === 200,
    'ranking time < 500ms': (r) => r.timings.duration < 500,
  });

  sleep(1);
}

