// Think time: pausa que simula o tempo que um usuário real leva lendo a tela
// ou decidindo o próximo passo antes de fazer a próxima ação.
import { sleep } from 'k6';

export function thinkTime(min = 1, max = 3) {
  sleep(Math.random() * (max - min) + min);
}
