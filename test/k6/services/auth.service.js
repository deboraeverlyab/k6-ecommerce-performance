import { check } from 'k6';
import { post } from '../lib/http.js';
import { duracaoLogin, usuariosCadastrados } from '../lib/metrics.js';

export function registrar(usuario) {
  const res = post('/auth/register', usuario, 'POST /auth/register');
  const ok = check(res, {
    'cadastro: status 201': (r) => r.status === 201,
    'cadastro: retorna o e-mail informado': (r) => r.json('user.email') === usuario.email.toLowerCase(),
  });
  if (ok) usuariosCadastrados.add(1);
  return res;
}

// Faz login e devolve o token JWT (ou null em caso de falha)
export function login(email, password) {
  const res = post('/auth/login', { email, password }, 'POST /auth/login');
  duracaoLogin.add(res.timings.duration);
  const ok = check(res, {
    'login: status 200': (r) => r.status === 200,
    'login: token retornado': (r) => typeof r.json('token') === 'string',
  });
  return ok ? res.json('token') : null;
}
