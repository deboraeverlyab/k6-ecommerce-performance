// Fluxo de COMPRA (cliente cadastrado finalizando um pedido).
// Executado pelo cenário em modelo ABERTO (constant-arrival-rate).
import { group } from 'k6';
import { ENV } from '../config/env.js';
import { thinkTime } from '../lib/think-time.js';
import { gerarUsuario, randomItem, randomInt } from '../lib/data-generator.js';
import { registrar, login } from '../services/auth.service.js';
import { listarProdutos } from '../services/catalog.service.js';
import { adicionarItem, consultarCarrinho, esvaziarCarrinho } from '../services/cart.service.js';
import { criarPedido, listarPedidos, detalharPedido } from '../services/orders.service.js';
import { buscas } from './navegacao.flow.js';

// Variável de escopo do VU: cada VU tem a sua cópia, então o token gerado
// no login fica guardado e é reaproveitado nas próximas iterações do mesmo VU.
let tokenCliente = null;

export function compraFlow() {
  if (!tokenCliente) {
    group('00 - Cadastro e login de novo cliente', () => {
      // Dados únicos gerados dinamicamente (e-mail nunca se repete)
      const usuario = gerarUsuario(ENV.USER_PASSWORD);
      const res = registrar(usuario);
      if (res.status === 201) {
        tokenCliente = login(usuario.email, usuario.password);
      }
    });
    if (!tokenCliente) return; // sem token não há como seguir
    thinkTime(1, 2);
  }

  let produtoId;
  group('01 - Escolher produto', () => {
    const busca = randomItem(buscas);
    const res = listarProdutos({ ...busca, page: randomInt(1, 3), limit: 10 });
    const itens = res.status === 200 ? res.json('items') : [];
    produtoId = itens.length ? randomItem(itens).id : randomInt(1, 5000);
  });
  thinkTime(1, 2);

  group('02 - Carrinho', () => {
    // Reaproveita: token do login + id do produto vindo da listagem
    adicionarItem(produtoId, 1, tokenCliente);
    thinkTime(0.5, 1);
    consultarCarrinho(tokenCliente);
  });
  thinkTime(1, 2);

  group('03 - Checkout', () => {
    const res = criarPedido(tokenCliente);
    if (res.status === 201) {
      // Reaproveita o id do pedido criado
      detalharPedido(res.json('id'), tokenCliente);
    } else {
      // Pedido não foi criado: limpa o carrinho para a próxima iteração
      esvaziarCarrinho(tokenCliente);
    }
  });
  thinkTime(1, 2);

  group('04 - Meus pedidos', () => {
    listarPedidos(tokenCliente);
  });
}
