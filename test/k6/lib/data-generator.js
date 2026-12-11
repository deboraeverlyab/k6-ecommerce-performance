// Geração dinâmica de dados únicos para cadastros.
// A unicidade vem da combinação: timestamp + id global do VU + iteração + sufixo aleatório.
// Assim dois VUs (ou duas iterações do mesmo VU) nunca geram o mesmo e-mail/nome,
// mesmo rodando o teste várias vezes contra a mesma instância da API.
import exec from 'k6/execution';

const NOMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João'];
const SOBRENOMES = ['Silva', 'Souza', 'Oliveira', 'Santos', 'Lima', 'Pereira', 'Costa', 'Rodrigues', 'Almeida', 'Nunes'];
const PRODUTOS = ['Mouse', 'Teclado', 'Headset', 'Webcam', 'Monitor', 'Notebook', 'Caixa de Som', 'SSD', 'Roteador', 'Tablet'];

export function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Identificador único por VU/iteração
export function uniqueId() {
  const vu = exec.vu.idInTest;
  const iter = exec.vu.iterationInInstance;
  const rand = Math.random().toString(36).slice(2, 8);
  return `${Date.now()}${vu}${iter}${rand}`;
}

export function gerarUsuario(senha) {
  const id = uniqueId();
  const nome = `${randomItem(NOMES)} ${randomItem(SOBRENOMES)}`;
  return {
    name: nome,
    email: `qa.k6.${id}@teste.com`,
    password: senha,
  };
}

export function gerarCategoria() {
  return { name: `Categoria K6 ${uniqueId()}` };
}

export function gerarProduto(categoryId) {
  return {
    name: `${randomItem(PRODUTOS)} K6 ${uniqueId()}`,
    description: 'Produto criado pelo teste de performance com k6',
    categoryId,
    price: Number((Math.random() * 3000 + 10).toFixed(2)),
    stock: randomInt(10, 500),
  };
}
