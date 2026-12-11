// Métricas customizadas.
// Aparecem no resumo do terminal e no web dashboard junto das métricas nativas.
import { Counter, Rate, Trend } from 'k6/metrics';

// Tempo de resposta do login (POST /auth/login), em ms
export const duracaoLogin = new Trend('duracao_login', true);

// Tempo de resposta da finalização do pedido (POST /orders), em ms
export const duracaoCheckout = new Trend('duracao_checkout', true);

// Proporção de pedidos criados com sucesso (status 201)
export const taxaSucessoCheckout = new Rate('taxa_sucesso_checkout');

// Quantidade de pedidos efetivamente criados
export const pedidosCriados = new Counter('pedidos_criados');

// Quantidade de usuários cadastrados dinamicamente durante o teste
export const usuariosCadastrados = new Counter('usuarios_cadastrados');

// Quantidade de produtos cadastrados dinamicamente durante o teste
export const produtosCadastrados = new Counter('produtos_cadastrados');

// Respostas 5xx = erros da APLICAÇÃO (não erros causados por request inválida
// do teste, que seriam 4xx). Recebe a tag `endpoint` para saber onde ocorreu.
export const errosAplicacao = new Counter('erros_aplicacao_5xx');
