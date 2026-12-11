// Fluxo de CADASTRO DE CATÁLOGO (administrador).
// Usa o token de admin gerado UMA vez na função setup() e recebido em `data`.
import { group } from 'k6';
import { thinkTime } from '../lib/think-time.js';
import { gerarCategoria, gerarProduto } from '../lib/data-generator.js';
import { produtosCadastrados } from '../lib/metrics.js';
import { criarCategoria, criarProduto, detalharProduto, atualizarProduto } from '../services/catalog.service.js';

export function catalogoFlow(data) {
  const token = data.adminToken; // token reaproveitado do setup()

  let categoriaId;
  group('01 - Cadastrar categoria', () => {
    const res = criarCategoria(gerarCategoria(), token);
    categoriaId = res.status === 201 ? res.json('id') : 1;
  });
  thinkTime(1, 2);

  let produtoId;
  group('02 - Cadastrar produto', () => {
    // Reaproveita o id da categoria criada na request anterior
    const res = criarProduto(gerarProduto(categoriaId), token);
    if (res.status === 201) {
      produtoId = res.json('id');
      produtosCadastrados.add(1);
    }
  });
  if (!produtoId) return;
  thinkTime(1, 2);

  group('03 - Consultar e atualizar produto', () => {
    detalharProduto(produtoId);
    thinkTime(0.5, 1);
    atualizarProduto(produtoId, { price: Number((Math.random() * 1000 + 10).toFixed(2)) }, token);
  });
  thinkTime(2, 4);
}
