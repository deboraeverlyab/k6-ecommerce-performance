import { check } from 'k6';
import { get, post, del } from '../lib/http.js';

export function adicionarItem(productId, quantity, token) {
  const res = post('/cart/items', { productId, quantity }, 'POST /cart/items', token);
  check(res, {
    'carrinho add: status 201': (r) => r.status === 201,
    'carrinho add: item presente': (r) => (r.json('items') || []).some((i) => i.productId === productId),
  });
  return res;
}

export function consultarCarrinho(token) {
  const res = get('/cart', 'GET /cart', token);
  check(res, {
    'carrinho: status 200': (r) => r.status === 200,
    'carrinho: possui itens': (r) => r.json('items').length > 0,
  });
  return res;
}

export function esvaziarCarrinho(token) {
  const res = del('/cart', 'DELETE /cart', token);
  check(res, { 'carrinho esvaziado: status 204': (r) => r.status === 204 });
  return res;
}
