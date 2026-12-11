import { ENV } from './env.js';

// Endpoints exercitados pelo teste. Cada request recebe a tag `endpoint`
// com um desses nomes (ver lib/http.js), o que permite aplicar o SLO
// individualmente por endpoint nos thresholds abaixo.
export const ENDPOINTS = [
  'POST /auth/register',
  'POST /auth/login',
  'GET /categories',
  'POST /categories',
  'GET /products',
  'POST /products',
  'GET /products/:id',
  'PATCH /products/:id',
  'GET /products/:id/stock',
  'GET /search/products',
  'GET /cart',
  'POST /cart/items',
  'DELETE /cart',
  'POST /orders',
  'GET /orders',
  'GET /orders/:id',
];

// SLO da API: duração média até 400 ms e no máximo 1% de erros por endpoint.
const SLO_THRESHOLDS = {};
for (const endpoint of ENDPOINTS) {
  SLO_THRESHOLDS[`http_req_duration{endpoint:${endpoint}}`] = ['avg<400'];
  SLO_THRESHOLDS[`http_req_failed{endpoint:${endpoint}}`] = ['rate<0.01'];
}

export const options = {
  // ---------------------------------------------------------------------------
  // Cenários
  // ---------------------------------------------------------------------------
  scenarios: {
    // MODELO FECHADO: a carga é definida pela quantidade de usuários virtuais.
    // Um VU só começa uma nova iteração quando termina a anterior.
    // Ramp-up e ramp-down feitos com `stages`.
    navegacao_modelo_fechado: {
      executor: 'ramping-vus',
      exec: 'navegacao',
      startVUs: 0,
      stages: [
        { duration: '30s', target: ENV.VUS },  // ramp-up
        { duration: ENV.DURATION, target: ENV.VUS }, // carga estável
        { duration: '30s', target: 0 },        // ramp-down
      ],
      gracefulRampDown: '10s',
      tags: { modelo: 'fechado' },
    },

    // Catálogo (admin) também em modelo fechado, com poucos VUs
    cadastro_catalogo_modelo_fechado: {
      executor: 'ramping-vus',
      exec: 'cadastroCatalogo',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 2 },        // ramp-up
        { duration: ENV.DURATION, target: 2 },
        { duration: '30s', target: 0 },        // ramp-down
      ],
      tags: { modelo: 'fechado' },
    },

    // MODELO ABERTO: a carga é definida por throughput (iterações/segundo).
    // O k6 inicia RATE iterações por segundo independentemente de quanto
    // tempo cada uma leva, alocando VUs conforme a necessidade.
    compra_modelo_aberto: {
      executor: 'constant-arrival-rate',
      exec: 'compra',
      rate: ENV.RATE,
      timeUnit: '1s',
      duration: ENV.DURATION,
      startTime: '30s', // começa quando o ramp-up do modelo fechado termina
      preAllocatedVUs: Math.max(20, ENV.RATE * 10),
      maxVUs: Math.max(100, ENV.RATE * 25),
      tags: { modelo: 'aberto' },
    },
  },

  // ---------------------------------------------------------------------------
  // Thresholds (critérios de aceite)
  // ---------------------------------------------------------------------------
  thresholds: {
    // Globais
    http_req_duration: ['avg<400', 'p(95)<1000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.95'],

    // Métricas customizadas (lib/metrics.js)
    duracao_login: ['p(95)<500'],
    duracao_checkout: ['avg<400'],
    taxa_sucesso_checkout: ['rate>0.99'],
    erros_aplicacao_5xx: ['count<10'],

    // SLO por endpoint
    ...SLO_THRESHOLDS,
  },

  // Mantém tempo médio, p90, p95 e máximo no resumo final
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'max'],
};
