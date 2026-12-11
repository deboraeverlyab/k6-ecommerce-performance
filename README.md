# Teste de Performance com K6 – API de eCommerce

Projeto de teste de carga com [Grafana k6](https://k6.io) para a
[E-commerce Performance Lab API](https://github.com/tiagotaq/ecommerce_performance_lab_api).

O teste simula três perfis de uso rodando ao mesmo tempo:

| Cenário | Modelo de carga | Jornada |
|---|---|---|
| `navegacao_modelo_fechado` | **Fechado** – até 40 VUs (`ramping-vus`) | Visitante anônimo: categorias → listagem filtrada → busca → detalhe do produto + estoque |
| `cadastro_catalogo_modelo_fechado` | **Fechado** – até 2 VUs (`ramping-vus`) | Administrador: cria categoria → cria produto → consulta → atualiza preço |
| `compra_modelo_aberto` | **Aberto** – 8 iterações/s (`constant-arrival-rate`) | Cliente: cadastro + login → escolhe produto → carrinho → checkout → meus pedidos |

---

## 1. Pré-requisitos

- [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) **v0.49 ou superior** (testado com v1.4.2) – o web dashboard já vem embutido.
- Node.js 18+ (apenas para subir a API).

## 2. Subindo a API

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm install
npm start          # API em http://localhost:3000
```

> A API guarda tudo em memória. Para comparar execuções, reinicie a API entre uma e outra.

## 3. Rodando o teste

Na raiz deste repositório:

```bash
# Execução padrão (≈ 3 minutos)
k6 run test/k6/main.js

# Gerando o web dashboard em HTML ao final da execução (funciona em Windows, Linux e macOS)
k6 run --out "web-dashboard=export=reports/dashboard.html" test/k6/main.js

# Alterando parâmetros via variáveis de ambiente
k6 run -e BASE_URL=http://localhost:3000 -e VUS=20 -e RATE=4 -e DURATION=1m test/k6/main.js
```

Durante a execução o dashboard ao vivo fica em http://127.0.0.1:5665 (quando a saída `web-dashboard` está ligada).

### Variáveis de ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | URL da API |
| `ADMIN_EMAIL` | `admin@ecommerce.local` | Usuário admin autenticado no `setup()` |
| `ADMIN_PASSWORD` | `123456` | Senha do admin |
| `VUS` | `40` | Máximo de VUs do cenário de navegação (modelo fechado) |
| `RATE` | `8` | Iterações de compra por segundo (modelo aberto) |
| `DURATION` | `2m` | Duração da carga estável (platô) |
| `USER_PASSWORD` | `Senha@123` | Senha dos clientes gerados dinamicamente |

### Sobre o resultado (exit code 99)

Com a carga padrão, **alguns thresholds falham de propósito**: eles são o SLO da API e a
falha é justamente o que indica os endpoints com problema (ver seção 6). O k6 encerra com
código `99` sempre que um threshold é violado. Com uma carga baixa
(ex.: `-e VUS=5 -e RATE=1`) a maioria passa.

## 4. Estrutura do projeto

```
.
├── README.md
├── docs/
│   ├── EVIDENCIAS_BONUS.md        # Bônus: endpoints fora do SLO + evidências
│   └── img/                       # prints usados nas evidências
├── reports/
│   ├── dashboard.html             # web dashboard exportado de uma execução
│   ├── summary.json               # resumo da mesma execução (--summary-export)
│   └── k6-console-output.txt      # saída do terminal da mesma execução
└── test/
    └── k6/
        ├── main.js                # ponto de entrada: options, setup() e funções dos cenários
        ├── config/
        │   ├── env.js             # variáveis de ambiente
        │   └── options.js         # cenários (modelos aberto/fechado, stages) e thresholds
        ├── data/
        │   └── buscas.json        # massa de dados externa (Data Driven Test)
        ├── lib/
        │   ├── http.js            # cliente HTTP (headers, tags, contagem de 5xx)
        │   ├── metrics.js         # métricas customizadas
        │   ├── data-generator.js  # geração de dados únicos
        │   └── think-time.js      # think time (sleep)
        ├── services/              # uma função por endpoint (request + checks)
        │   ├── auth.service.js
        │   ├── catalog.service.js
        │   ├── cart.service.js
        │   └── orders.service.js
        └── flows/                 # jornadas de usuário
            ├── navegacao.flow.js
            ├── compra.flow.js
            └── catalogo.flow.js
```

---

## 5. Onde cada conceito foi aplicado

### 5.1 Ramp-up e Ramp-down (stages)
📄 [`test/k6/config/options.js`](test/k6/config/options.js) – cenários `navegacao_modelo_fechado` e `cadastro_catalogo_modelo_fechado`.

```js
stages: [
  { duration: '30s', target: ENV.VUS },        // ramp-up: 0 → 40 VUs
  { duration: ENV.DURATION, target: ENV.VUS }, // carga estável
  { duration: '30s', target: 0 },              // ramp-down: 40 → 0 VUs
],
```
A carga sobe gradualmente durante 30 s, fica estável pelo tempo de `DURATION` e desce
gradualmente nos 30 s finais, evitando um "degrau" de carga instantâneo.

### 5.2 Think Time (sleep)
📄 [`test/k6/lib/think-time.js`](test/k6/lib/think-time.js) define a função `thinkTime(min, max)`,
que chama `sleep()` com um valor aleatório entre `min` e `max` segundos.
É usada entre os passos de todas as jornadas em
[`flows/navegacao.flow.js`](test/k6/flows/navegacao.flow.js),
[`flows/compra.flow.js`](test/k6/flows/compra.flow.js) e
[`flows/catalogo.flow.js`](test/k6/flows/catalogo.flow.js)
para simular o tempo que um usuário real leva lendo a página antes da próxima ação.

### 5.3 Checks
📄 Pasta [`test/k6/services/`](test/k6/services/) – toda request tem `check()` validando
**status code** e **conteúdo da resposta**. Exemplo em `orders.service.js`:

```js
const ok = check(res, {
  'pedido: status 201': (r) => r.status === 201,
  'pedido: status PENDING': (r) => r.status === 201 && r.json('status') === 'PENDING',
});
```
Também há um check no `setup()` ([`main.js`](test/k6/main.js)) garantindo que a API está no ar.

### 5.4 Thresholds
📄 [`test/k6/config/options.js`](test/k6/config/options.js) – bloco `thresholds`:

- **Globais:** `http_req_duration` (`avg<400`, `p(95)<1000`), `http_req_failed` (`rate<0.01`), `checks` (`rate>0.95`).
- **Sobre as métricas customizadas:** `duracao_login`, `duracao_checkout`, `taxa_sucesso_checkout`, `erros_aplicacao_5xx`.
- **SLO por endpoint:** um laço gera, para cada endpoint da lista `ENDPOINTS`, os thresholds
  `http_req_duration{endpoint:X}: avg<400` e `http_req_failed{endpoint:X}: rate<0.01`.
  Isso funciona porque o cliente HTTP ([`lib/http.js`](test/k6/lib/http.js)) adiciona a tag
  `endpoint` em todas as requests. É assim que o teste aponta exatamente quais endpoints
  violam o SLO.

### 5.5 Geração dinâmica de dados únicos
📄 [`test/k6/lib/data-generator.js`](test/k6/lib/data-generator.js)

`uniqueId()` combina **timestamp + id global do VU (`exec.vu.idInTest`) + iteração do VU + sufixo aleatório**,
então nunca se repete entre VUs, iterações ou execuções. Ela é usada em:
- `gerarUsuario()` → e-mail único `qa.k6.<id>@teste.com` para o `POST /auth/register` (fluxo de compra);
- `gerarCategoria()` e `gerarProduto()` → nomes únicos para `POST /categories` e `POST /products` (fluxo de catálogo).

A API recusa e-mail repetido com `409`; o check `cadastro: status 201` comprova que nenhum dado se repetiu.

### 5.6 Reaproveitamento de dados de outra request
- **Token do admin:** gerado no `setup()` ([`main.js`](test/k6/main.js)) e reaproveitado em
  todas as requests autenticadas do fluxo de catálogo (`data.adminToken` em
  [`flows/catalogo.flow.js`](test/k6/flows/catalogo.flow.js)).
- **Token do cliente:** em [`flows/compra.flow.js`](test/k6/flows/compra.flow.js), o VU cadastra
  um cliente, faz login e guarda o JWT em `tokenCliente` (variável do VU). O token é reaproveitado
  no carrinho e nos pedidos em todas as iterações seguintes daquele VU.
- **IDs vindos de respostas:** o `id` do produto vem da resposta de `GET /products` e é usado em
  `POST /cart/items` e `GET /products/:id`; o `id` da categoria criada é usado para criar o produto;
  o `id` do produto criado é usado no `PATCH`; o `id` do pedido criado é usado em `GET /orders/:id`.

### 5.7 Variáveis de ambiente
📄 [`test/k6/config/env.js`](test/k6/config/env.js) lê `__ENV.BASE_URL`, `__ENV.ADMIN_EMAIL`,
`__ENV.ADMIN_PASSWORD`, `__ENV.VUS`, `__ENV.RATE`, `__ENV.DURATION` e `__ENV.USER_PASSWORD`,
sempre com valor padrão. Elas controlam a URL da API, as credenciais e o tamanho da carga
(ver tabela na seção 3). Uso: `k6 run -e VUS=20 -e RATE=4 test/k6/main.js`.

### 5.8 Massa de dados de arquivo externo com SharedArray (Data Driven Test)
📄 [`test/k6/data/buscas.json`](test/k6/data/buscas.json) contém combinações de termo de busca,
categoria e faixa de preço.
📄 [`test/k6/flows/navegacao.flow.js`](test/k6/flows/navegacao.flow.js):

```js
export const buscas = new SharedArray('buscas', function () {
  return JSON.parse(open('../data/buscas.json'));
});
```
O arquivo é lido **uma única vez** e compartilhado em memória entre todos os VUs. A cada iteração
um item é sorteado e alimenta os parâmetros de `GET /products` e `GET /search/products`.
O mesmo `SharedArray` é reutilizado no fluxo de compra.

### 5.9 Função setup
📄 [`test/k6/main.js`](test/k6/main.js) – `export function setup()` roda **uma vez** antes da carga:
1. chama `GET /status` e aborta o teste (`fail`) se a API não estiver disponível;
2. autentica o administrador e retorna `{ adminToken }`.

O objeto retornado chega como parâmetro (`data`) na função `cadastroCatalogo(data)`.

### 5.10 Métricas customizadas
📄 [`test/k6/lib/metrics.js`](test/k6/lib/metrics.js)

| Métrica | Tipo | Onde é alimentada |
|---|---|---|
| `duracao_login` | Trend | `services/auth.service.js` → `login()` |
| `duracao_checkout` | Trend | `services/orders.service.js` → `criarPedido()` |
| `taxa_sucesso_checkout` | Rate | `services/orders.service.js` → `criarPedido()` |
| `pedidos_criados` | Counter | `services/orders.service.js` → `criarPedido()` |
| `usuarios_cadastrados` | Counter | `services/auth.service.js` → `registrar()` |
| `produtos_cadastrados` | Counter | `flows/catalogo.flow.js` |
| `erros_aplicacao_5xx` | Counter (com tag `endpoint`) | `lib/http.js` → toda resposta ≥ 500 |

Elas aparecem no resumo do terminal e no web dashboard, e várias têm thresholds.

### 5.11 Carga com modelo fechado (baseado em VUs)
📄 [`test/k6/config/options.js`](test/k6/config/options.js) – cenários `navegacao_modelo_fechado`
e `cadastro_catalogo_modelo_fechado`, ambos com `executor: 'ramping-vus'`.
A carga é definida pela **quantidade de usuários virtuais**: cada VU só inicia uma nova iteração
quando termina a anterior. Se a API ficar lenta, o número de requests por segundo cai.

### 5.12 Carga com modelo aberto (baseado em throughput)
📄 [`test/k6/config/options.js`](test/k6/config/options.js) – cenário `compra_modelo_aberto`:

```js
executor: 'constant-arrival-rate',
rate: ENV.RATE,      // 8 iterações...
timeUnit: '1s',      // ...por segundo
duration: ENV.DURATION,
preAllocatedVUs: ..., maxVUs: ...,
```
A carga é definida pela **taxa de chegada**: o k6 inicia 8 jornadas de compra por segundo
independentemente de quanto tempo cada uma demora, alocando mais VUs se precisar.
Se a API ficar lenta, a taxa de chegada continua a mesma (como acontece em produção).

### 5.13 Modularização
O teste é dividido em camadas (ver seção 4):
- `config/` – configuração (env e options) separada da lógica;
- `lib/` – utilitários reaproveitáveis (cliente HTTP, métricas, gerador de dados, think time);
- `services/` – uma função por endpoint, com request + checks;
- `flows/` – jornadas de usuário que combinam os services;
- `main.js` – apenas junta tudo: importa as `options`, define o `setup()` e expõe as funções
  chamadas por cada cenário via `exec`.

---

## 6. Bônus – Endpoints fora do SLO

Na execução registrada em [`reports/`](reports/) (40 VUs + 8 iterações/s ≈ 70 req/s no pico),
**quatro endpoints** violaram o SLO (média ≤ 400 ms e erros ≤ 1%):

| Endpoint | Duração média | Taxa de erro | Violação |
|---|---|---|---|
| `GET /search/products` | **1,24 s** | 0% | Latência |
| `GET /products` | **633 ms** | 0% | Latência |
| `POST /orders` | 51 ms | **91,05%** (HTTP 503) | Erros |
| `GET /orders` | 51 ms | **26,53%** (HTTP 503) | Erros |

Análise completa com prints, gráficos, requests e trechos de código:
**[docs/EVIDENCIAS_BONUS.md](docs/EVIDENCIAS_BONUS.md)**.
