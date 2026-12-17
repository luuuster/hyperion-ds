/**
 * O impulso de um arrasto, como na rolagem do iPhone (WWDC 2018, Designing
 * Fluid Interfaces): a velocidade do dedo ao soltar e quanto ela ainda
 * levaria a peça. Serve a tudo o que se arrasta e continua andando depois de
 * solto: uma foto que passa para o lado, uma peça que gira, um aviso que se
 * joga para cima. Não anima nada: quem arrasta decide aonde a peça vai com
 * esses números e anima do jeito dele.
 */

/**
 * A conta da velocidade usa só o fim do arrasto, os últimos 50 ms. Com
 * 100 ms, a média olhava para trás demais: num peteleco que acelera, a peça
 * saía com metade da velocidade do dedo, e um arrasto que freava até parar
 * ainda "jogava" a foto do Dia 6 para a vizinha.
 */
const SAMPLE_WINDOW = 50;
/**
 * Um dedo parado mais que isso (em ms) antes de soltar não joga nada. Era
 * 100: num computador carregado, o último movimento e o soltar de um
 * peteleco chegavam a mais de 100 ms um do outro, e o peteleco se perdia.
 */
const STILL = 120;

/** Anota o caminho do dedo e diz a velocidade dele no fim do arrasto. */
export type VelocityTracker = {
  /**
   * Anota onde o arrasto está (em px, em graus ou na unidade que ele usar) e
   * quando (o `timeStamp` do evento, em ms). Chame ao pôr o dedo e a cada
   * movimento.
   */
  add: (value: number, time: number) => void;
  /**
   * A velocidade no fim do arrasto, na unidade do `add` por segundo. Dá zero
   * quando o dedo ficou parado antes de soltar ou quando não andou.
   */
  velocity: (time: number) => number;
};

/** Um rastreador novo para cada arrasto: crie no momento de pôr o dedo. */
export function createVelocityTracker(): VelocityTracker {
  const samples: { value: number; time: number }[] = [];
  return {
    add(value, time) {
      samples.push({ value, time });
      // fica só o fim do arrasto, sempre com dois pontos pelo menos (num
      // arrasto lento, os dois últimos, mesmo mais longe que a janela)
      while (samples.length > 2 && time - (samples[0]?.time ?? time) > SAMPLE_WINDOW) {
        samples.shift();
      }
    },
    velocity(time) {
      const first = samples[0];
      const last = samples.at(-1);
      if (!first || !last || last.time <= first.time || time - last.time > STILL) return 0;
      return ((last.value - first.value) / (last.time - first.time)) * 1000;
    },
  };
}

/**
 * Quanto a peça ainda anda depois de solta, na unidade da velocidade, se ela
 * frear como a rolagem do iPhone. Some à posição de agora para saber aonde o
 * impulso levaria e escolha o lugar de parada mais perto desse ponto.
 * `deceleration` é quanto da velocidade sobra a cada ms, entre 0 e 1 (sem o
 * 1, que nunca para): 0.998 é a rolagem normal; 0.995 ou 0.99 param antes.
 */
export function projectMomentum(velocity: number, deceleration = 0.998) {
  return ((velocity / 1000) * deceleration) / (1 - deceleration);
}
