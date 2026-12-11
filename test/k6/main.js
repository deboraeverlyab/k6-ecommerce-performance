// Ponto de entrada do teste de performance da API de eCommerce.
//
//   k6 run test/k6/main.js
//
// Os detalhes ficam em módulos separados:
//   config/   -> variáveis de ambiente, cenários e thresholds
//   lib/      -> cliente HTTP, métricas customizadas, geração de dados, think time
//   services/ -> uma função por endpoint (request + checks)
//   flows/    -> jornadas de usuário que combinam os services
//   data/     -> massa de dados externa (Data Driven Test)
import { check, fail } from 'k6';
import { ENV } from './config/env.js';
import { login } from './services/auth.service.js';
import { get } from './lib/http.js';
import { navegacaoFlow } from './flows/navegacao.flow.js';
import { compraFlow } from './flows/compra.flow.js';
import { catalogoFlow } from './flows/catalogo.flow.js';

export { options } from './config/options.js';

// setup(): roda UMA única vez antes da carga começar.
// Valida que a API está no ar e autentica o administrador. O objeto retornado
// é entregue como parâmetro para as funções dos cenários.
export function setup() {
  const status = get('/status', 'GET /status');
  if (!check(status, { 'setup: API disponível': (r) => r.status === 200 })) {
    fail(`API indisponível em ${ENV.BASE_URL}. Suba a API antes de rodar o teste.`);
  }

  const adminToken = login(ENV.ADMIN_EMAIL, ENV.ADMIN_PASSWORD);
  if (!adminToken) fail('Não foi possível autenticar o administrador no setup().');

  return { adminToken };
}

// Funções referenciadas por `exec` em cada cenário (config/options.js)
export function navegacao() {
  navegacaoFlow();
}

export function compra() {
  compraFlow();
}

export function cadastroCatalogo(data) {
  catalogoFlow(data);
}
