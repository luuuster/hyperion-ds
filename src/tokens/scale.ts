import { fitGamut, lightnessOf, type Oklch, parseColor } from "./color.ts";

/**
 * A RÉGUA DO HYPERION
 * Toda paleta tem os mesmos 11 tons, do mais claro (50) ao mais escuro (950),
 * como no Tailwind e no Figma. Cada tom tem uma claridade fixa, igual em
 * qualquer cor: por isso "600 sobre branco" dá cerca de 8:1 seja violeta,
 * coral ou verde, e uma marca nova já nasce com o contraste certo.
 */
export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type Step = (typeof STEPS)[number];
/** O número é um tom da régua? (confere antes de virar Step) */
export const isStep = (n: number): n is Step => STEPS.some((step) => step === n);

/**
 * Um valor para cada tom da régua. Os 11 tons vêm escritos um a um: se a
 * régua ganhar ou perder um tom, o TypeScript avisa aqui.
 */
function eachStep<T>(make: (step: Step) => T): Record<Step, T> {
  return {
    50: make(50),
    100: make(100),
    200: make(200),
    300: make(300),
    400: make(400),
    500: make(500),
    600: make(600),
    700: make(700),
    800: make(800),
    900: make(900),
    950: make(950),
  };
}

/**
 * Neutros (cinzas levemente tingidos): claridade OKLCH fixa por tom. A ponta
 * escura tem mais tons próximos, porque o modo escuro usa vários deles como
 * fundo, superfície e superfície elevada.
 */
export const NEUTRAL_LIGHTNESS: Record<Step, number> = {
  50: 0.985,
  100: 0.965,
  200: 0.925,
  300: 0.86,
  400: 0.78,
  500: 0.56,
  600: 0.4,
  700: 0.35,
  800: 0.25,
  900: 0.2,
  950: 0.145,
};

/**
 * Cores: claridade "travada pela luminância" (raiz cúbica da luminância da
 * WCAG). Assim o contraste de cada tom contra o branco e o preto é o mesmo em
 * qualquer matiz. Entre parênteses, o contraste aproximado sobre branco.
 */
export const COLOR_LIGHTNESS: Record<Step, number> = {
  50: 0.97, // 1,1:1
  100: 0.94, // 1,2:1
  200: 0.89, // 1,4:1
  300: 0.82, // 1,75:1
  400: 0.73, // 2,4:1
  500: 0.62, // 3,6:1
  600: 0.53, // 5,3:1 (texto de estado e links: passa 4,5:1)
  700: 0.45, // 7,4:1 (botão principal com texto branco: passa 7:1)
  800: 0.38, // 10:1
  900: 0.3, // 13,6:1
  950: 0.21, // 17,7:1
};

/** Saturação de cada tom, como fração da saturação máxima da paleta. */
const COLOR_CHROMA: Record<Step, number> = {
  50: 0.1,
  100: 0.2,
  200: 0.42,
  300: 0.66,
  400: 0.85,
  500: 0.95,
  600: 1,
  700: 1,
  800: 0.9,
  900: 0.75,
  950: 0.55,
};
const NEUTRAL_CHROMA: Record<Step, number> = {
  50: 0.15,
  100: 0.3,
  200: 0.5,
  300: 0.7,
  400: 0.9,
  500: 1,
  600: 1,
  700: 1,
  800: 1,
  900: 0.9,
  950: 0.6,
};

export type PaletteKind = "neutral" | "color";

export type PaletteSource = {
  kind: PaletteKind;
  /** Matiz em graus. */
  hue: number;
  /** Saturação máxima (no tom mais saturado). Ignorada quando há `seed`. */
  chroma?: number | undefined;
  /**
   * Cor da marca, em oklch() ou hexadecimal. Entra EXATA no tom mais próximo
   * da régua (ou no tom de `at`); os outros tons seguem a régua com a mesma
   * saturação.
   */
  seed?: string | undefined;
  /** Força o tom em que a semente entra. */
  at?: Step | undefined;
  /** Quanto o matiz gira na ponta clara (graus), para amarelos e violetas. */
  hueShift?: number | undefined;
};

export type Palette = Record<Step, Oklch> & { seedStep?: Step };

/** Acha a claridade OKLCH que dá a luminância pedida, com saturação e matiz fixos. */
function solveLightness(target: number, c: number, h: number): Oklch {
  let color: Oklch = { l: target, c, h };
  // a saturação que cabe na tela depende da claridade: ajusta as duas juntas
  for (let round = 0; round < 4; round++) {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (lightnessOf({ l: mid, c: color.c, h }) < target) lo = mid;
      else hi = mid;
    }
    color = fitGamut({ l: (lo + hi) / 2, c, h });
  }
  return color;
}

const hueAt = (source: PaletteSource, step: Step) => {
  const shift = source.hueShift ?? 0;
  // o giro do matiz vai de 100% no tom 50 a 0% no tom 500
  const t = Math.max(0, (500 - step) / 450);
  return (source.hue + shift * t + 360) % 360;
};

/** Monta uma paleta de 11 tons. */
export function createPalette(source: PaletteSource): Palette {
  if (source.kind === "neutral") {
    const peak = source.chroma ?? 0.02;
    return eachStep((step) =>
      fitGamut({
        l: NEUTRAL_LIGHTNESS[step],
        c: peak * NEUTRAL_CHROMA[step],
        h: hueAt(source, step),
      }),
    );
  }

  const seed = source.seed ? parseColor(source.seed) : undefined;
  if (source.seed && !seed) throw new Error(`Cor da marca em formato desconhecido: ${source.seed}`);
  // tom da semente: o pedido, ou o de claridade mais próxima
  const seedStep: Step | undefined = seed
    ? (source.at ??
      STEPS.reduce((best, step) =>
        Math.abs(COLOR_LIGHTNESS[step] - lightnessOf(seed)) <
        Math.abs(COLOR_LIGHTNESS[best] - lightnessOf(seed))
          ? step
          : best,
      ))
    : undefined;
  // com semente, a saturação vem dela; `chroma` pode pedir mais para os outros tons
  const fromSeed = seed && seedStep ? seed.c / COLOR_CHROMA[seedStep] : 0;
  const peak = Math.max(fromSeed, source.chroma ?? (seed ? 0 : 0.15));

  const palette: Palette = eachStep((step) =>
    seed && step === seedStep
      ? seed
      : solveLightness(COLOR_LIGHTNESS[step], peak * COLOR_CHROMA[step], hueAt(source, step)),
  );

  // a semente pode estar um pouco fora do alvo do tom dela: os vizinhos se
  // afastam o mínimo para a paleta continuar do mais claro ao mais escuro
  if (seed && seedStep) {
    const index = STEPS.indexOf(seedStep);
    const gap = 0.02;
    // da semente para fora: cada tom confere o vizinho que acabou de ficar no
    // lugar (o vizinho do primeiro é a própria semente)
    let neighbor: Step = seedStep;
    for (const step of STEPS.slice(0, index).toReversed()) {
      const below = lightnessOf(palette[neighbor]);
      if (lightnessOf(palette[step]) < below + gap) {
        palette[step] = solveLightness(
          Math.min(0.995, Math.max(COLOR_LIGHTNESS[step], below + gap)),
          palette[step].c,
          palette[step].h,
        );
      }
      neighbor = step;
    }
    neighbor = seedStep;
    for (const step of STEPS.slice(index + 1)) {
      const above = lightnessOf(palette[neighbor]);
      if (lightnessOf(palette[step]) > above - gap) {
        palette[step] = solveLightness(
          Math.max(0.02, Math.min(COLOR_LIGHTNESS[step], above - gap)),
          palette[step].c,
          palette[step].h,
        );
      }
      neighbor = step;
    }
    palette.seedStep = seedStep;
    // Conferência final: com o `at` levando a semente para longe do tom dela,
    // os limites 0,995 e 0,02 podem não deixar espaço, e a paleta sairia fora
    // de ordem em silêncio (auditoria de 2026-12-01). Melhor parar com o motivo.
    let lighter: Step | undefined;
    for (const step of STEPS) {
      if (lighter && lightnessOf(palette[step]) >= lightnessOf(palette[lighter]))
        throw new Error(
          `Paleta fora de ordem: o tom ${step} ficou tão claro quanto o ${lighter}. A cor ${source.seed} não cabe no tom ${seedStep}: escolha um "at" mais perto da claridade dela ou tire o "at".`,
        );
      lighter = step;
    }
  }
  return palette;
}
