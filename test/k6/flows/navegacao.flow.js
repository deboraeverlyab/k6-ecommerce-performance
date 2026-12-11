// Fluxo de NAVEGAÇÃO (usuário anônimo olhando a loja).
// Executado pelo cenário em modelo FECHADO (ramping-vus).
import { group } from 'k6';
import { SharedArray } from 'k6/data';
import { thinkTime } from '../lib/think-time.js';
import { randomItem } from '../lib/data-generator.js';
import {
  listarCategorias,
  listarProdutos,
  buscarProdutos,
  detalharProduto,
  consultarEstoque,
} from '../services/catalog.service.js';

// Data Driven Test: massa de buscas lida de arquivo externo UMA única vez
// e compartilhada (somente leitura) entre todos os VUs via SharedArray.
export const buscas = new SharedArray('buscas', function () {
  return JSON.parse(open('../data/buscas.json'));
});

export function navegacaoFlow() {
  const busca = randomItem(buscas);

  group('01 - Home: categorias', () => {
    listarCategorias();
  });
  thinkTime(1, 2);

  let produtoId;
  group('02 - Listagem de produtos filtrada', () => {
    const res = listarProdutos({ ...busca, page: 1, limit: 10 });
    const itens = res.status === 200 ? res.json('items') : [];
    // Reaproveita o id de um produto retornado pela listagem
    produtoId = itens.length ? randomItem(itens).id : Math.floor(Math.random() * 5000) + 1;
  });
  thinkTime(1, 3);

  group('03 - Busca de produtos', () => {
    buscarProdutos(busca);
  });
  thinkTime(1, 3);

  group('04 - Detalhe do produto', () => {
    detalharProduto(produtoId);
    consultarEstoque(produtoId);
  });
  thinkTime(2, 4);
}
