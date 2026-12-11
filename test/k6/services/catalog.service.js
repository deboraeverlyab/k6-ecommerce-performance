import { check } from 'k6';
import { get, post, patch } from '../lib/http.js';

export function listarCategorias() {
  const res = get('/categories', 'GET /categories');
  check(res, {
    'categorias: status 200': (r) => r.status === 200,
    'categorias: lista não vazia': (r) => r.json('items').length > 0,
  });
  return res;
}

export function criarCategoria(categoria, token) {
  const res = post('/categories', categoria, 'POST /categories', token);
  check(res, {
    'criar categoria: status 201': (r) => r.status === 201,
    'criar categoria: nome confere': (r) => r.json('name') === categoria.name,
  });
  return res;
}

export function listarProdutos({ categoria, minPrice, maxPrice, page = 1, limit = 10 }) {
  const qs = `category=${encodeURIComponent(categoria)}&minPrice=${minPrice}&maxPrice=${maxPrice}&page=${page}&limit=${limit}`;
  const res = get(`/products?${qs}`, 'GET /products');
  check(res, {
    'produtos: status 200': (r) => r.status === 200,
    'produtos: resposta paginada': (r) => r.json('page') === page && Array.isArray(r.json('items')),
  });
  return res;
}

export function buscarProdutos({ termo, categoria, minPrice, maxPrice }) {
  const qs = `q=${encodeURIComponent(termo)}&category=${encodeURIComponent(categoria)}&minPrice=${minPrice}&maxPrice=${maxPrice}`;
  const res = get(`/search/products?${qs}`, 'GET /search/products');
  check(res, {
    'busca: status 200': (r) => r.status === 200,
    'busca: retorna lista de itens': (r) => Array.isArray(r.json('items')),
  });
  return res;
}

export function detalharProduto(id) {
  const res = get(`/products/${id}`, 'GET /products/:id');
  check(res, {
    'detalhe produto: status 200': (r) => r.status === 200,
    'detalhe produto: id confere': (r) => r.json('id') === id,
  });
  return res;
}

export function consultarEstoque(id) {
  const res = get(`/products/${id}/stock`, 'GET /products/:id/stock');
  check(res, {
    'estoque: status 200': (r) => r.status === 200,
    'estoque: valor numérico': (r) => typeof r.json('stock') === 'number',
  });
  return res;
}

export function criarProduto(produto, token) {
  const res = post('/products', produto, 'POST /products', token);
  check(res, {
    'criar produto: status 201': (r) => r.status === 201,
    'criar produto: nome confere': (r) => r.json('name') === produto.name,
  });
  return res;
}

export function atualizarProduto(id, dados, token) {
  const res = patch(`/products/${id}`, dados, 'PATCH /products/:id', token);
  check(res, {
    'atualizar produto: status 200': (r) => r.status === 200,
    'atualizar produto: preço atualizado': (r) => r.json('price') === dados.price,
  });
  return res;
}
