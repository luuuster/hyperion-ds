/**
 * CONTAS DE COR DO HYPERION
 * Tudo em OKLCH, o mesmo espaço de cor dos arquivos de tema:
 *   L = claridade (0 preto, 1 branco)
 *   C = saturação (0 cinza)
 *   H = matiz, em graus (25 vermelho, 155 verde, 255 azul, 285 violeta)
 *
 * As contas de contraste são as mesmas do teste antigo (check-contrast.mjs):
 * converte para sRGB, mistura a transparência como o navegador faz e mede a
 * luminância relativa da WCAG 2.2.
 */

export type Oklch = { l: number; c: number; h: number; alpha?: number | undefined };
export type Rgb = [number, number, number];

const round = (n: number, places: number) => {
  const f = 10 ** places;
  return Math.round(n * f) / f;
};

/**
 * Uma parte da cor: um número ("0.46", "-30", ".5", "1e-3") com a unidade, ou
 * `none` (parte que falta, que vale 0). Nunca "0.5.5" nem ".".
 */
const PART = String.raw`(none|[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?)(%|deg|grad|rad|turn)?`;
const OKLCH = new RegExp(
  String.raw`^oklch\(\s*${PART}\s+${PART}\s+${PART}(?:\s*\/\s*${PART})?\s*\)$`,
  "i",
);

/** Quantos graus vale cada unidade de ângulo do CSS (sem unidade: graus). */
const DEGREES = new Map([
  ["", 1],
  ["deg", 1],
  ["grad", 0.9],
  ["rad", 180 / Math.PI],
  ["turn", 360],
]);

/**
 * Lê uma cor oklch() como o CSS escreve (CSS Color 4): `oklch(0.46 0.22 285)`,
 * `oklch(46% 55% 285deg / 10%)`, `oklch(0.5 0.1 -30)`, `oklch(0.9 0 none)`.
 *   claridade: número de 0 a 1 ou porcentagem;
 *   saturação: número ou porcentagem (100% = 0.4, como no CSS);
 *   matiz: número ou ângulo (deg, grad, rad, turn), negativo ou acima de 360
 *     dá a volta;
 *   transparência: número de 0 a 1 ou porcentagem.
 * `none` vale 0. Antes, matiz negativo, `deg`, `none` e saturação em % eram
 * recusados, e a cor colada do DevTools ou do Figma não entrava (auditoria de
 * 2026-12-01).
 */
export function parseOklch(value: string): Oklch {
  // do começo ao fim: um texto com sobra ("oklch(…) } body {") não é uma cor
  const m = value.trim().match(OKLCH);
  if (!m) throw new Error(`Cor fora do formato oklch(): ${value}`);
  const [
    ,
    lText = "",
    lUnit = "",
    cText = "",
    cUnit = "",
    hText = "",
    hUnit = "",
    aText,
    aUnit = "",
  ] = m;
  const isNone = (text: string) => text.toLowerCase() === "none";
  const num = (text: string) => (isNone(text) ? 0 : Number(text));
  // "none" é a parte que falta, sem unidade: "none%" não é cor
  const parts: [string, string][] = [
    [lText, lUnit],
    [cText, cUnit],
    [hText, hUnit],
    [aText ?? "", aUnit],
  ];
  if (parts.some(([text, unit]) => isNone(text) && unit !== ""))
    throw new Error(`Cor fora do formato oklch(): ${value}`);
  const percentOrNumber = (unit: string) => unit === "" || unit === "%";
  const degrees = DEGREES.get(hUnit.toLowerCase());
  // cada parte só aceita as unidades dela: "%" no matiz ou "deg" na claridade não é cor
  if (
    !percentOrNumber(lUnit) ||
    !percentOrNumber(cUnit) ||
    degrees === undefined ||
    (aText !== undefined && !percentOrNumber(aUnit))
  )
    throw new Error(`Cor fora do formato oklch(): ${value}`);
  const l = lUnit ? num(lText) / 100 : num(lText);
  const c = cUnit ? (num(cText) / 100) * 0.4 : num(cText);
  // dá a volta: -30 é 330, 400 é 40
  const h = (((num(hText) * degrees) % 360) + 360) % 360;
  let alpha: number | undefined;
  if (aText !== undefined) alpha = aUnit ? num(aText) / 100 : num(aText);
  // claridade de 0 a 1, saturação a partir de 0 e transparência de 0 a 1:
  // fora disso não é cor
  if (l < 0 || l > 1 || c < 0 || (alpha !== undefined && (alpha < 0 || alpha > 1)))
    throw new Error(`Cor fora do intervalo: ${value}`);
  return { l, c, h, ...(alpha === undefined ? {} : { alpha }) };
}

/** Escreve a cor do jeito dos arquivos de tema (3 casas em L e C, 1 em H). */
export function formatOklch({ l, c, h, alpha }: Oklch): string {
  const base = `${round(l, 3)} ${round(c, 3)} ${c === 0 ? 0 : round(h, 1)}`;
  return alpha === undefined || alpha >= 1
    ? `oklch(${base})`
    : `oklch(${base} / ${round(alpha, 2)})`;
}

/** OKLCH → sRGB linear (sem cortar: valores fora de 0–1 = fora da tela comum). */
export function toLinearRgb({ l, c, h }: Oklch): Rgb {
  const rad = (h * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** A cor cabe no sRGB (o que uma tela comum consegue mostrar)? */
export function inGamut(color: Oklch, tolerance = 0.0005): boolean {
  return toLinearRgb(color).every((v) => v >= -tolerance && v <= 1 + tolerance);
}

/** Diminui a saturação, sem mexer na claridade nem no matiz, até caber no sRGB. */
export function fitGamut(color: Oklch): Oklch {
  if (inGamut(color)) return color;
  let lo = 0;
  let hi = color.c;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut({ ...color, c: mid })) lo = mid;
    else hi = mid;
  }
  return { ...color, c: lo };
}

/** sRGB linear já cortado em 0–1, como o navegador mostra. */
function solidRgb(color: Oklch): Rgb {
  const [r, g, b] = toLinearRgb(color);
  return [clamp01(r), clamp01(g), clamp01(b)];
}

/** Mistura uma cor transparente sobre um fundo, no espaço com gama (como o navegador). */
export function over(top: Oklch, bottom: Rgb): Rgb {
  const [r, g, b] = solidRgb(top);
  const a = top.alpha ?? 1;
  // cada canal: a cor de cima na proporção da transparência, o fundo no resto
  const mix = (c: number, under: number) => toLinear(toGamma(c) * a + toGamma(under) * (1 - a));
  return [mix(r, bottom[0]), mix(g, bottom[1]), mix(b, bottom[2])];
}

/** Luminância relativa (WCAG) de uma cor sólida. */
export function luminance(color: Oklch | Rgb): number {
  const [r, g, b] = Array.isArray(color) ? color : solidRgb(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste entre duas cores já misturadas sobre o fundo da página. */
export function ratio(a: Rgb, b: Rgb): number {
  const first = luminance(a);
  const second = luminance(b);
  // a mais clara em cima, a mais escura embaixo
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/** Contraste de texto sobre fundo, misturando as transparências sobre a página. */
export function contrast(text: Oklch, background: Oklch, page: Oklch): number {
  const pageRgb = solidRgb(page);
  const bg = over(background, pageRgb);
  return ratio(over(text, bg), bg);
}

/**
 * Lê uma cor em hexadecimal (`#7c3aed`, `#73e`) e devolve em OKLCH, sem
 * arredondar: convertida de volta, dá o mesmo hexadecimal.
 */
export function fromHex(hex: string): Oklch {
  const m = hex.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m?.[1]) throw new Error(`Cor fora do formato hexadecimal: ${hex}`);
  const digits =
    m[1].length === 3
      ? m[1]
          .split("")
          .map((d) => d + d)
          .join("")
      : m[1];
  // cada canal são dois dígitos: rr, gg, bb
  const channel = (start: number) =>
    toLinear(Number.parseInt(digits.slice(start, start + 2), 16) / 255);
  const [r, g, b] = [channel(0), channel(2), channel(4)];
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.hypot(A, B);
  // cinza puro: sem matiz (evita um matiz aleatório por causa de arredondamento)
  if (C < 1e-4) return { l: L, c: 0, h: 0 };
  return { l: L, c: C, h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

/**
 * Lê uma cor em hexadecimal, rgb() ou oklch(), os formatos dos manuais de
 * marca e do Figma. A transparência de um rgba() é ignorada. Devolve undefined
 * se não entender.
 */
export function parseColor(value: string): Oklch | undefined {
  const text = value.trim().toLowerCase();
  const rgb = text.match(
    /^rgba?\(\s*(\d{1,3})\s*[\s,]\s*(\d{1,3})\s*[\s,]\s*(\d{1,3})\s*(?:[,/]\s*[\d.]+%?\s*)?\)$/,
  );
  if (rgb) {
    const channels = rgb.slice(1, 4).map(Number);
    if (channels.some((n) => n > 255)) return undefined;
    return fromHex(channels.map((n) => n.toString(16).padStart(2, "0")).join(""));
  }
  try {
    return text.startsWith("oklch(") ? parseOklch(text) : fromHex(text);
  } catch {
    return undefined;
  }
}

/** "Claridade equivalente": raiz cúbica da luminância. Igual em qualquer matiz. */
export const lightnessOf = (color: Oklch) => Math.cbrt(luminance(color));

/** #rrggbb, para quem precisa de hexadecimal (Figma, e-mail, ferramentas antigas). */
export function toHex(color: Oklch): string {
  const hex = solidRgb(color)
    .map((c) =>
      Math.round(clamp01(toGamma(c)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
  const a = color.alpha;
  return a === undefined || a >= 1
    ? `#${hex}`
    : `#${hex}${Math.round(a * 255)
        .toString(16)
        .padStart(2, "0")}`;
}

/** Diferença visual entre duas cores (ΔE no OKLab). Abaixo de 0,02 quase não se vê. */
export function deltaE(a: Oklch, b: Oklch): number {
  const lab = ({ l, c, h }: Oklch): [number, number, number] => {
    const r = (h * Math.PI) / 180;
    return [l, c * Math.cos(r), c * Math.sin(r)];
  };
  const [l1, a1, b1] = lab(a);
  const [l2, a2, b2] = lab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}
