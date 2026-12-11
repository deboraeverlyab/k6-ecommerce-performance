# Bônus - Endpoints fora do SLO

SLO da API: duração média de até 400 ms e no máximo 1% de erros.

Rodei o teste com a configuração padrão do projeto (`k6 run test/k6/main.js`), com a API local
e reiniciada antes. Foram uns 3 minutos de teste: até 40 VUs navegando (modelo fechado) e
8 compras por segundo (modelo aberto). Encontrei 4 endpoints fora do SLO:

- `GET /search/products`: média de 1,24 s
- `GET /products`: média de 633 ms
- `POST /orders`: 91,05% de erro (503)
- `GET /orders`: 26,53% de erro (503)

Os outros endpoints ficaram dentro do SLO.

## Como identifiquei

Cada request do teste tem uma tag `endpoint` (em `test/k6/lib/http.js`) e criei um threshold
de SLO para cada endpoint em `test/k6/config/options.js`:

```js
for (const endpoint of ENDPOINTS) {
  SLO_THRESHOLDS[`http_req_duration{endpoint:${endpoint}}`] = ['avg<400'];
  SLO_THRESHOLDS[`http_req_failed{endpoint:${endpoint}}`] = ['rate<0.01'];
}
```

Assim, no final da execução, o k6 marca com ✗ os endpoints que passaram do limite.

Thresholds de duração:

![Thresholds de duração](img/thresholds_duracao.png)

Thresholds de erro:

![Thresholds de erro](img/thresholds_erros.png)

## Os erros são da API, não do teste

Todos os erros foram 503 ("Falha temporária ao processar a solicitação"). Não teve nenhum 4xx,
então não foi request inválida enviada pelo teste. Antes do `POST /orders` o carrinho já tinha
produto (o `POST /cart/items` retornou 201 em todas as vezes), e o `GET /cart` com o mesmo
token não deu nenhum erro. Ou seja, o token e os dados estavam certos.

## Requests

`GET /search/products` (em `services/catalog.service.js`):

```js
get(`/search/products?q=${termo}&category=${categoria}&minPrice=${minPrice}&maxPrice=${maxPrice}`, 'GET /search/products');
```

`GET /products` (em `services/catalog.service.js`):

```js
get(`/products?category=${categoria}&minPrice=${minPrice}&maxPrice=${maxPrice}&page=${page}&limit=${limit}`, 'GET /products');
```

`POST /orders` e `GET /orders` (em `services/orders.service.js`):

```js
post('/orders', null, 'POST /orders', token);
get('/orders', 'GET /orders', token);
```

Os parâmetros de busca vêm do arquivo `data/buscas.json`.

## Testando na mão

Para confirmar, fiz as mesmas requests com curl. Com a API sem carga, tudo respondeu em ~50 ms
e sem erro:

![Sem carga](img/curl_sem_carga.png)

Com o teste de carga rodando, a busca demorou 2 s, a listagem 0,8 s e o pedido deu 503:

![Com carga](img/curl_com_carga.png)

O `GET /orders` às vezes retorna 200 e às vezes 503, por isso nesse print não aparece o erro,
mas no resultado do k6 foram 255 erros em 961 requests.

## Dashboard do k6

No dashboard (`reports/dashboard.html`) dá pra ver a taxa de falhas e o tempo de resposta
subindo quando o cenário de compra começa e o throughput aumenta, e caindo de novo no ramp-down.

![Dashboard](img/dashboard_overview.png)

## Conclusão

Os problemas só aparecem com carga. Com pouca requisição os endpoints respondem normal. O mais
grave é o `POST /orders`: com essa carga, 9 de cada 10 compras não foram finalizadas.
