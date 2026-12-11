// Variáveis de ambiente.
// Todas podem ser sobrescritas na linha de comando com `-e NOME=valor`.
// Ex.: k6 run -e BASE_URL=http://localhost:3000 -e VUS=30 test/k6/main.js

export const ENV = {
  // URL base da API de eCommerce
  BASE_URL: __ENV.BASE_URL || 'http://localhost:3000',

  // Credenciais do administrador usadas na função setup()
  ADMIN_EMAIL: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  ADMIN_PASSWORD: __ENV.ADMIN_PASSWORD || '123456',

  // Modelo FECHADO: quantidade máxima de usuários virtuais da navegação
  VUS: Number(__ENV.VUS || 40),

  // Modelo ABERTO: throughput (iterações de compra por segundo)
  RATE: Number(__ENV.RATE || 8),

  // Tempo de carga estável (platô) dos dois modelos
  DURATION: __ENV.DURATION || '2m',

  // Senha padrão dos usuários gerados dinamicamente
  USER_PASSWORD: __ENV.USER_PASSWORD || 'Senha@123',
};
