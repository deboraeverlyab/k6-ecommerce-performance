import { check } from 'k6';
import { get, post } from '../lib/http.js';
import { duracaoCheckout, taxaSucessoCheckout, pedidosCriados } from '../lib/metrics.js';

export function criarPedido(token) {
  const res = post('/orders', null, 'POST /orders', token);
  duracaoCheckout.add(res.timings.duration);
  const ok = check(res, {
    'pedido: status 201': (r) => r.status === 201,
    'pedido: status PENDING': (r) => r.status === 201 && r.json('status') === 'PENDING',
  });
  taxaSucessoCheckout.add(ok);
  if (ok) pedidosCriados.add(1);
  return res;
}

export function listarPedidos(token) {
  const res = get('/orders', 'GET /orders', token);
  check(res, {
    'meus pedidos: status 200': (r) => r.status === 200,
    'meus pedidos: retorna lista': (r) => r.status === 200 && Array.isArray(r.json('items')),
  });
  return res;
}

export function detalharPedido(id, token) {
  const res = get(`/orders/${id}`, 'GET /orders/:id', token);
  check(res, {
    'detalhe pedido: status 200': (r) => r.status === 200,
    'detalhe pedido: id confere': (r) => r.json('id') === id,
  });
  return res;
}
