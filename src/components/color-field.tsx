"use client";

import { Popover } from "@base-ui/react/popover";
import { Slider } from "@base-ui/react/slider";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "../lib/cn.ts";
import { useFieldValue } from "../lib/form-reset.ts";
import { useInertOutside } from "../lib/inert-outside.ts";
import { useInheritTheme } from "../lib/inherit-theme.ts";
import { useMergedRefs } from "../lib/refs.ts";
import { noSubscription } from "../lib/use-in-browser.ts";
import { parseColor, toHex } from "../tokens/color.ts";
import { buttonVariants } from "./button-styles.ts";
import { fieldControlVariants } from "./field.tsx";
import {
  FieldDescription,
  FieldError,
  FieldLabel,
  type FieldTextProps,
  useFieldIds,
} from "./field-parts.tsx";
import { Icon } from "./icon.tsx";
import {
  inAreaFloating,
  inAreaPortal,
  overlayOffset,
  panelMaxHeight,
  popupVariants,
  useAreaCollisionPadding,
} from "./overlay-parts.tsx";

/**
 * CAMPO DE COR (ColorField): o campo completo para escolher uma cor. A pessoa
 * pode colar o código que já tem (hexadecimal, rgb() ou oklch(), como nos
 * manuais de marca) ou abrir o seletor pelo quadradinho com a cor, no começo
 * do campo.
 *
 * O seletor abre numa janela flutuante (Popover da Base UI) com:
 *   · o quadrado de saturação (para os lados) e brilho (para cima e para baixo);
 *   · a barra de matiz (Slider da Base UI);
 *   · a cor escolhida, em hexadecimal;
 *   · o conta-gotas, que pega uma cor de qualquer lugar da tela. Só aparece nos
 *     navegadores que deixam (Chrome e Edge); nos outros, o resto funciona igual.
 *
 * Teclado: Enter ou Espaço no quadradinho abre o seletor, com o foco no
 * quadrado. Nele, as setas para os lados mudam a saturação e as setas para
 * cima e para baixo, o brilho (com Shift, de 10 em 10). Tab vai à barra de
 * matiz e ao conta-gotas; Esc fecha e devolve o foco ao quadradinho.
 *
 * Leitor de tela: o quadrado é feito de duas barras de verdade (input range),
 * uma para cada direção, como no ColorArea do React Aria. Assim ele também
 * funciona com o gesto de deslizar para cima e para baixo do celular.
 *
 * Mesma API dos outros campos (label, hint, description, error, className,
 * controlClassName). O quadrado, a matiz e o conta-gotas devolvem #RRGGBB pelo
 * onValueChange; o "Voltar para" devolve o texto de antes, como estava
 * escrito; o que a pessoa digita chega como foi digitado, e quem usa decide
 * se aceita.
 *
 * Com `container`, o seletor abre dentro de uma área (a tela de um celular
 * desenhada na página) e não passa da borda dela.
 *
 * Os textos do seletor saem em português ou inglês, conforme o `locale`. Para
 * outro idioma ou outro jeito de dizer, `texts` troca os que vierem (veja
 * ColorFieldTexts); o resto continua o do idioma.
 *
 *   <ColorField label="Cor da marca" value={cor} onValueChange={setCor} locale="pt-BR" />
 *   <ColorField label="Color de la marca" texts={{ open: "Elegir en el selector:", close: "Cerrar" }} />
 */

/**
 * Os textos do ColorField: o nome do quadradinho que abre o seletor e tudo o
 * que aparece ou é lido dentro dele. Quem usa troca um ou mais pela prop
 * `texts`; o que não vier sai do idioma de `locale`.
 */
export type ColorFieldTexts = {
  /** Lido antes do rótulo no quadradinho que abre o seletor: "Escolher no seletor: Cor da marca". */
  open: string;
  /** Lido antes do rótulo no nome do seletor aberto: "Seletor de cor: Cor da marca". */
  picker: string;
  /** Nome da barra de saturação (o quadrado, para os lados). */
  saturation: string;
  /** Nome da barra de brilho (o quadrado, para cima e para baixo). */
  brightness: string;
  /** Como usar o quadrado pelo teclado, lido como descrição do seletor. */
  area: string;
  /** Nome da barra de matiz. */
  hue: string;
  /**
   * O valor da barra de matiz, como o leitor de tela lê: recebe os graus
   * (0 a 360) e o nome da matiz (de `hueNames`) e devolve a frase inteira,
   * "220 graus, azul-celeste". É uma função, e não uma palavra, porque cada
   * idioma tem a sua ordem e o seu plural ("1 grau", "220 graus").
   */
  hueValue: (degrees: number, name: string) => string;
  /** Nome do botão do conta-gotas. */
  eyedropper: string;
  /** Texto visível em cima do código da cor escolhida. */
  chosen: string;
  /** Nome do botão de fechar o seletor. */
  close: string;
  /** Texto visível do botão de volta, antes do código: "Voltar para #7C3AED". */
  revert: string;
  /** Texto visível antes da cor de quando o seletor abriu: "Cor ao abrir: #7C3AED". */
  opened: string;
  /** No lugar do código quando o campo estava vazio: "Voltar para sem cor". */
  empty: string;
  /**
   * A matiz em palavras, que o `hueValue` junta aos graus: exatamente 12
   * nomes, de 30 em 30 graus, a partir do vermelho (0°, 30°, ... 330°). O tipo
   * é uma lista de 12, e o TypeScript recusa 11 ou 13: com um nome a menos, uma
   * faixa de cores ficaria sem nome; com um a mais, os nomes sairiam trocados.
   */
  hueNames: readonly [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
};

/** Textos de dentro do seletor, nos dois idiomas do Hyperion. */
const defaultTexts: Record<"pt" | "en", ColorFieldTexts> = {
  pt: {
    open: "Escolher no seletor:",
    picker: "Seletor de cor:",
    saturation: "Saturação",
    brightness: "Brilho",
    area: "Setas para os lados mudam a saturação; para cima e para baixo, o brilho. Depois de mudar, o botão Voltar para, no fim do seletor, devolve a cor de antes.",
    hue: "Matiz",
    hueValue: (degrees, name) => `${degrees} ${degrees === 1 ? "grau" : "graus"}, ${name}`,
    eyedropper: "Pegar uma cor da tela",
    chosen: "Cor escolhida",
    close: "Fechar o seletor",
    revert: "Voltar para",
    opened: "Cor ao abrir:",
    empty: "sem cor",
    // a matiz em palavras, de 30 em 30 graus, a partir do vermelho
    hueNames: [
      "vermelho",
      "laranja",
      "amarelo",
      "verde-limão",
      "verde",
      "verde-água",
      "ciano",
      "azul-celeste",
      "azul",
      "violeta",
      "magenta",
      "rosa",
    ],
  },
  en: {
    open: "Pick in the color picker:",
    picker: "Color picker:",
    saturation: "Saturation",
    brightness: "Brightness",
    area: "Left and right arrows change saturation; up and down, brightness. After a change, the Back to button, at the end of the picker, returns the previous color.",
    hue: "Hue",
    hueValue: (degrees, name) => `${degrees} ${degrees === 1 ? "degree" : "degrees"}, ${name}`,
    eyedropper: "Pick a color from the screen",
    chosen: "Chosen color",
    close: "Close the picker",
    revert: "Back to",
    opened: "Color when opened:",
    empty: "no color",
    hueNames: [
      "red",
      "orange",
      "yellow",
      "lime",
      "green",
      "spring green",
      "cyan",
      "azure",
      "blue",
      "violet",
      "magenta",
      "pink",
    ],
  },
};

/** Matiz em graus (0 a 360), saturação e brilho de 0 a 100. */
type Hsv = { h: number; s: number; v: number };

/** Onde o seletor começa quando o campo está vazio: um cinza médio. */
const START: Hsv = { h: 0, s: 0, v: 50 };

/** Passo das setas; com Shift, Page Up ou Page Down, o passo grande. */
const STEP = 1;
const BIG_STEP = 10;

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

function hsvToHex({ h, s, v }: Hsv): string {
  const sat = s / 100;
  const val = v / 100;
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return val - val * sat * Math.max(0, Math.min(k, 4 - k, 1));
  };
  const hex = [channel(5), channel(3), channel(1)]
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
  return `#${hex}`.toUpperCase();
}

function hexToHsv(hex: string): Hsv {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(
    (i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let sector = 0;
  if (delta === 0) sector = 0;
  else if (max === r) sector = ((g - b) / delta + 6) % 6;
  else if (max === g) sector = (b - r) / delta + 2;
  else sector = (r - g) / delta + 4;
  return { h: sector * 60, s: max === 0 ? 0 : (delta / max) * 100, v: max * 100 };
}

/**
 * Os desenhos do seletor. As cores aqui são o conteúdo (a cor que a pessoa
 * escolhe), não cores de interface: por isso saem das contas de cor, e não dos
 * tokens. O arco-íris passa pelas seis matizes puras; o quadrado leva branco
 * da esquerda e preto de baixo por cima da matiz escolhida.
 */
const HUE_RAINBOW = `linear-gradient(to right, ${[0, 60, 120, 180, 240, 300, 360]
  .map((h) => hsvToHex({ h, s: 100, v: 100 }))
  .join(", ")})`;
const AREA_LAYERS = `linear-gradient(to top, ${hsvToHex({ h: 0, s: 0, v: 0 })}, transparent), linear-gradient(to right, ${hsvToHex({ h: 0, s: 0, v: 100 })}, transparent)`;

/** O texto do campo como cor (#rrggbb), ou undefined se não der para ler. */
const readHex = (text: string) => {
  const color = parseColor(text);
  // a transparência fica de fora: o seletor escolhe cores opacas
  return color ? toHex({ ...color, alpha: undefined }).toUpperCase() : undefined;
};

/**
 * O conta-gotas do navegador (Chrome e Edge). Ele ainda está fora dos tipos
 * do TypeScript: o tipo fica aqui, sem mexer no Window de quem instala o pacote.
 */
type EyeDropperApi = new () => {
  open: (options?: { signal?: AbortSignal }) => Promise<{ sRGBHex: string }>;
};
const isEyeDropper = (value: unknown): value is EyeDropperApi => typeof value === "function";
const readEyeDropper = () => {
  const value: unknown = Reflect.get(window, "EyeDropper");
  return isEyeDropper(value) ? value : undefined;
};
const useEyeDropper = () => useSyncExternalStore(noSubscription, readEyeDropper, () => undefined);

/**
 * A amostra de uma cor: contorno de controle (3:1 com o fundo, WCAG 1.4.11),
 * para aparecer mesmo vazia ou com uma cor igual ao fundo, e a cor como
 * conteúdo, que continua no alto contraste do Windows. Sem cor, só o
 * contorno tracejado, de "vazio".
 */
function Swatch({ color, className }: { color?: string | undefined; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "border-strong block shrink-0 border forced-color-adjust-none",
        !color && "border-dashed",
        className,
      )}
      // a cor escolhida é o dado do campo, não uma cor de interface
      style={color ? { backgroundColor: color } : undefined}
    />
  );
}

export type ColorFieldProps = FieldTextProps &
  Omit<
    ComponentProps<"input">,
    | "value"
    | "defaultValue"
    | "onChange"
    | "type"
    | "children"
    | "className"
    | "aria-describedby"
    | "aria-invalid"
  > & {
    /** Texto do campo, quando quem usa controla o estado. */
    value?: string | undefined;
    /** Texto inicial, quando o próprio campo guarda o estado. */
    defaultValue?: string | undefined;
    /**
     * Chamado ao digitar (com o texto como está), ao escolher no seletor (com
     * #RRGGBB) e ao voltar à cor de antes (com o texto de antes).
     */
    onValueChange?: ((value: string) => void) | undefined;
    /**
     * Idioma dos textos do seletor (nomes das barras e do conta-gotas), como
     * "pt-BR" ou "en". Começando com "pt", os textos saem em português; os
     * outros, em inglês. Padrão "en", o mesmo do Progress e do FileUpload.
     */
    locale?: string | undefined;
    /**
     * Troca um ou mais textos do seletor, os que aparecem e os que só o leitor
     * de tela lê: outro idioma, ou outro jeito de dizer. O que não vier sai do
     * idioma de `locale`. Ex.: texts={{ close: "Fechar", revert: "Desfazer:" }}.
     */
    texts?: Partial<ColorFieldTexts> | undefined;
    /** Classes para o bloco inteiro (rótulo, caixa, ajuda e erro). */
    className?: string | undefined;
    /** Classes só para a caixa de digitar. */
    controlClassName?: string | undefined;
    /**
     * A área onde o seletor abre (padrão: a página), como a tela de um
     * celular desenhada na página. O seletor fica dentro dela e é empurrado
     * para dentro quando o campo está perto da borda; para isso a área corta
     * o que passa dela (overflow-clip). Ela também é `isolate`: o seletor
     * fica no nível dela e não passa por cima de um cabeçalho fixo da página.
     */
    container?: RefObject<HTMLElement | null> | undefined;
  };

export function ColorField({
  label,
  hint,
  description,
  error,
  errorLive,
  value,
  defaultValue = "",
  onValueChange,
  locale = "en",
  texts,
  id,
  className,
  controlClassName,
  disabled,
  ref,
  // fica fora do ...props: é do seletor, e não do <input>
  container,
  ...props
}: ColorFieldProps) {
  const ids = useFieldIds(id, { label, description, error });
  // Os textos do idioma, com os de quem usa por cima. Antes eles eram fixos em
  // português e inglês, e uma tela em outro idioma (ou com outro jeito de
  // dizer) não tinha como trocar (auditoria de 2026-12-09)
  const t: ColorFieldTexts = {
    ...defaultTexts[locale.toLowerCase().startsWith("pt") ? "pt" : "en"],
    ...texts,
  };
  // o resto da página fica inerte enquanto o seletor está aberto (ver lib/inert-outside)
  useInertOutside();
  const own = useId();
  // controlado (value) ou guardando o próprio texto; volta ao de partida
  // quando o formulário é limpo, como os campos nativos
  const [text, emit, resetRef] = useFieldValue(value, defaultValue, onValueChange);
  const inputRef = useMergedRefs<HTMLInputElement>(resetRef, ref);
  const hex = readHex(text);

  // O seletor guarda a cor em HSV, e o campo, em texto. A cor de um cinza não
  // tem matiz: guardar o HSV evita que a barra de matiz pule para o vermelho
  // quando a pessoa leva a cor ao cinza. O HSV só é lido de novo do texto
  // quando o texto muda por fora (digitado, colado ou trocado por quem usa).
  const [picked, setPicked] = useState(() => ({
    text,
    hsv: hex ? hexToHsv(hex) : START,
  }));
  if (picked.text !== text) setPicked({ text, hsv: hex ? hexToHsv(hex) : picked.hsv });
  const { hsv } = picked;

  // A cor de quando o seletor abriu: arrastar já troca a cor do campo, e este
  // é o caminho de volta (o texto exato, do jeito que estava escrito). Vale
  // também para o campo vazio: depois de mexer, dá para voltar a "sem cor"
  const [before, setBefore] = useState<{ text: string; hex: string | undefined } | undefined>();
  const pick = (next: Hsv) => {
    const nextHex = hsvToHex(next);
    setPicked({ text: nextHex, hsv: next });
    emit(nextHex);
  };

  const anchor = useRef<HTMLSpanElement>(null);
  // o tema da âncora e o ref de quem usa, numa função estável
  const themeRef = useInheritTheme(anchor);
  // o seletor sai do box (botão + campo de digitar)
  const box = useRef<HTMLDivElement>(null);
  // a folga até a borda, com o cabeçalho fixo descontado numa área, e o
  // espaço aberto ao abrir
  const { collisionPadding, positionerRef } = useAreaCollisionPadding(container, box);
  const saturationInput = useRef<HTMLInputElement>(null);
  const brightnessInput = useRef<HTMLInputElement>(null);
  const EyeDropper = useEyeDropper();
  const dropper = useRef<AbortController | null>(null);
  // o campo saiu da tela com o conta-gotas aberto: ele para de esperar
  useEffect(() => () => dropper.current?.abort(), []);

  // arrastar no quadrado: a posição do ponteiro vira saturação e brilho
  const pickAt = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    pick({
      h: hsv.h,
      s: clamp(((event.clientX - rect.left) / rect.width) * 100),
      v: clamp(100 - ((event.clientY - rect.top) / rect.height) * 100),
    });
  };

  // as setas no quadrado: para os lados, saturação; para cima e para baixo, brilho
  const onAreaKey = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = event.shiftKey ? BIG_STEP : STEP;
    const moves: Record<string, Partial<Hsv>> = {
      ArrowRight: { s: hsv.s + step },
      ArrowLeft: { s: hsv.s - step },
      ArrowUp: { v: hsv.v + step },
      ArrowDown: { v: hsv.v - step },
      PageUp: { v: hsv.v + BIG_STEP },
      PageDown: { v: hsv.v - BIG_STEP },
      Home: { s: 0 },
      End: { s: 100 },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    pick({ h: hsv.h, s: clamp(move.s ?? hsv.s), v: clamp(move.v ?? hsv.v) });
    // o foco vai para a barra que mudou: o leitor de tela lê o valor novo
    (move.s === undefined ? brightnessInput : saturationInput).current?.focus();
  };

  const takeFromScreen = async () => {
    if (!EyeDropper) return;
    dropper.current?.abort();
    const controller = new AbortController();
    dropper.current = controller;
    try {
      const { sRGBHex } = await new EyeDropper().open({ signal: controller.signal });
      const read = readHex(sRGBHex);
      if (read) pick(hexToHsv(read));
    } catch {
      // Esc, janela fechada no meio da escolha ou o navegador recusou: nada foi
      // escolhido, e a cor continua a mesma. Não há o que avisar.
    } finally {
      if (dropper.current === controller) dropper.current = null;
    }
  };

  const hueColor = hsvToHex({ h: hsv.h, s: 100, v: 100 });
  const percent = (n: number) => `${Math.round(n)}%`;

  return (
    <Popover.Root
      // O foco fica preso no seletor, como numa janela: o Tab passa pelo
      // quadrado, pela matiz, pelo conta-gotas, pelo botão de fechar e (depois
      // de uma mudança) pelo "Voltar para", e volta ao começo. Esc ou o botão fecham e devolvem o foco ao quadradinho.
      // Clicar fora também fecha (a página não fica travada).
      modal="trap-focus"
      onOpenChange={(open, details) => {
        if (open) {
          setBefore({ text, hex });
          return;
        }
        // Com o conta-gotas aberto, o clique que escolhe a cor cai fora do
        // seletor: esse clique não pode fechar, senão a cor escolhida se perde.
        // Esc e o botão de fechar continuam valendo (e param o conta-gotas)
        const outside = details.reason === "outside-press" || details.reason === "focus-out";
        if (dropper.current && outside) {
          details.cancel();
          return;
        }
        dropper.current?.abort();
      }}
    >
      <div className={cn("space-y-2", className)}>
        <FieldLabel id={ids.labelId} htmlFor={ids.fieldId} hint={hint}>
          {label}
        </FieldLabel>
        <div ref={box} className="relative">
          {/* textos que só o leitor de tela lê, ligados por aria-labelledby */}
          <span id={`${own}-open`} hidden>
            {t.open}
          </span>

          {/* Âncora invisível: marca de que tema o seletor deve herdar as cores */}
          <span ref={anchor} hidden />
          <Popover.Trigger
            // só de leitura: dá para ver a cor, mas não trocar pelo seletor
            disabled={disabled || props.readOnly}
            aria-labelledby={`${own}-open ${ids.labelId}`}
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              // 44 px de toque, centrado na altura do campo
              // o canto segue o do campo (--ds-field-radius)
              "absolute top-1/2 left-0.5 -translate-y-1/2 rounded-field",
            )}
          >
            <Swatch color={hex} className="size-7 rounded-sm" />
          </Popover.Trigger>
          <input
            {...props}
            ref={inputRef}
            id={ids.fieldId}
            type="text"
            value={text}
            disabled={disabled}
            onChange={(event) => emit(event.target.value)}
            aria-describedby={ids.describedBy}
            aria-invalid={ids.invalid}
            autoComplete={props.autoComplete ?? "off"}
            spellCheck={props.spellCheck ?? false}
            className={cn(
              fieldControlVariants(),
              "min-h-(--ds-field-height) pl-14",
              controlClassName,
            )}
          />
        </div>
        {description ? (
          <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>
        ) : null}
        {error ? (
          <FieldError id={ids.errorId} live={errorLive}>
            {error}
          </FieldError>
        ) : null}
      </div>

      <Popover.Portal container={container} className={container ? inAreaPortal : undefined}>
        <Popover.Positioner
          anchor={box}
          side="bottom"
          align="start"
          sideOffset={overlayOffset}
          ref={positionerRef}
          collisionPadding={collisionPadding}
          className={cn("z-overlay", container && inAreaFloating)}
        >
          <Popover.Popup
            ref={themeRef}
            initialFocus={saturationInput}
            // o nome e a ajuda moram dentro do seletor: com ele aberto, o resto
            // da página fica inerte, e um nome tirado de lá poderia sumir
            aria-labelledby={`${own}-title`}
            aria-describedby={`${own}-area`}
            // numa área ou numa janela baixa (320 x 256, zoom de 400%), o
            // seletor rola por dentro em vez de passar da borda; a roda do
            // mouse rola o seletor, e não a página de trás. Antes, fora de uma
            // área, ele abria com 410 px numa janela de 256, com metade fora
            // (auditoria de 2026-12-09, WCAG 1.4.10 e 2.4.11). O piso da altura
            // está em overlay-parts (panelMaxHeight)
            data-lenis-prevent
            // camada que esconde a página: lib/inert-outside.ts deixa a página
            // inerte mesmo antes de o foco entrar no seletor
            data-ds-modal=""
            className={cn(
              popupVariants(),
              "w-(--ds-color-picker-width) max-w-(--available-width) space-y-4 p-4",
              panelMaxHeight,
              "overflow-y-auto",
            )}
          >
            {/* O nome do campo, para quem vê o seletor aberto por cima do
                rótulo, e o nome do seletor para o leitor de tela ("Seletor de
                cor: Cor principal") */}
            <p id={`${own}-title`} className="text-label-sm text-fg-strong">
              {/* o espaço fica fora do trecho escondido: dentro dele, o cálculo do
                  nome o descarta e juntaria as palavras */}
              <span className="sr-only">{t.picker}</span> {label}
            </p>
            <span id={`${own}-area`} hidden>
              {t.area}
            </span>
            {/* Saturação e brilho. O desenho é a cor da matiz com branco da
                esquerda e preto de baixo; as cores são o conteúdo do seletor */}
            <div
              onPointerDown={(event) => {
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                saturationInput.current?.focus();
                pickAt(event);
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) pickAt(event);
              }}
              className={cn(
                "relative h-40 cursor-crosshair touch-none rounded-md select-none",
                // o foco de uma das duas barras escondidas aparece no quadrado
                "focus-ring-within",
              )}
            >
              {/* A cor numa camada só dela (que continua no alto contraste do
                  Windows), com um contorno fino de controle: o canto branco ou
                  preto não some no fundo do seletor (WCAG 1.4.11) */}
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-md ring-1 ring-border-strong forced-color-adjust-none ring-inset"
                style={{ backgroundColor: hueColor, backgroundImage: AREA_LAYERS }}
              />
              <span
                aria-hidden="true"
                className="border-thick pointer-events-none absolute size-5 -translate-1/2 rounded-pill border-bg-page ring-1 ring-fg-strong"
                style={{
                  left: `${hsv.s}%`,
                  top: `${100 - hsv.v}%`,
                  backgroundColor: hsvToHex(hsv),
                }}
              />
              <input
                ref={saturationInput}
                type="range"
                min={0}
                max={100}
                step={STEP}
                value={Math.round(hsv.s)}
                aria-label={t.saturation}
                aria-valuetext={`${percent(hsv.s)}; ${t.brightness} ${percent(hsv.v)}`}
                onChange={(event) => pick({ ...hsv, s: Number(event.target.value) })}
                onKeyDown={onAreaKey}
                className="sr-only"
              />
              <input
                ref={brightnessInput}
                type="range"
                min={0}
                max={100}
                step={STEP}
                value={Math.round(hsv.v)}
                // um ponto de parada só para o quadrado: o Tab segue para a matiz
                tabIndex={-1}
                aria-label={t.brightness}
                aria-valuetext={`${percent(hsv.v)}; ${t.saturation} ${percent(hsv.s)}`}
                onChange={(event) => pick({ ...hsv, v: Number(event.target.value) })}
                onKeyDown={onAreaKey}
                className="sr-only"
              />
            </div>

            <Slider.Root
              value={hsv.h}
              min={0}
              max={360}
              step={STEP}
              largeStep={BIG_STEP}
              onValueChange={(next) => {
                if (typeof next === "number") pick({ ...hsv, h: next });
              }}
            >
              <Slider.Control className="flex h-target w-full touch-pan-y items-center select-none">
                <Slider.Track
                  className="h-3 w-full rounded-pill ring-1 ring-border-strong forced-color-adjust-none ring-inset"
                  style={{ backgroundImage: HUE_RAINBOW }}
                >
                  <Slider.Thumb
                    aria-label={t.hue}
                    // "220 graus, azul-celeste": o número sozinho não diz que cor
                    // é. A frase vem inteira do hueValue, e não montada aqui com
                    // uma palavra solta: cada idioma ordena e põe no plural do
                    // seu jeito (R-013). O "?? ''" cobre a leitura de uma
                    // posição da lista, que o TypeScript do pacote trata como
                    // talvez vazia, e quem usa sem TypeScript e passa menos de
                    // 12 nomes
                    getAriaValueText={(_, hue) =>
                      t.hueValue(Math.round(hue), t.hueNames[Math.round(hue / 30) % 12] ?? "")
                    }
                    // a alça do mesmo tamanho da do Slider (28 px), com a matiz por dentro
                    className={cn(
                      "border-thick size-7 rounded-pill border-bg-page shadow-sm ring-1 ring-fg-strong",
                      "focus-ring-within",
                    )}
                  >
                    {/* a matiz numa camada de dentro: o contorno de foco segue o alto contraste */}
                    <span
                      aria-hidden="true"
                      className="block size-full rounded-pill forced-color-adjust-none"
                      style={{ backgroundColor: hueColor }}
                    />
                  </Slider.Thumb>
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>

            <div className="flex items-center gap-3">
              <Swatch color={hsvToHex(hsv)} className="size-10 rounded-md" />
              <p className="min-w-0 flex-1 text-caption text-fg-mid">
                {t.chosen}
                {/* texto comum, e não <output>: o leitor de tela já lê o valor da barra que mudou */}
                <span className="block font-mono text-body-md text-fg-strong">{hsvToHex(hsv)}</span>
              </p>
              {EyeDropper ? (
                <button
                  type="button"
                  aria-label={t.eyedropper}
                  onClick={() => void takeFromScreen()}
                  className={buttonVariants({ variant: "ghost", size: "icon" })}
                >
                  <Icon name="pipette" />
                </button>
              ) : null}
              <Popover.Close
                aria-label={t.close}
                className={buttonVariants({ variant: "ghost", size: "icon" })}
              >
                <Icon name="close" />
              </Popover.Close>
            </div>
            {/* A cor de quando o seletor abriu. Depois de uma mudança, vira o
                botão de volta. A linha tem sempre a mesma altura: o seletor não
                cresce no meio do arraste (aberto para cima, ele subiria sob o dedo) */}
            {before ? (
              <div className="flex min-h-target items-center">
                {before.hex === hex ? (
                  <p className="flex items-center gap-2 px-3 text-caption text-fg-mid">
                    <Swatch color={before.hex} className="size-5 rounded-sm" />
                    <span>
                      {t.opened} <span className="font-mono">{before.hex ?? t.empty}</span>
                    </span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      emit(before.text);
                      // o botão vira texto com a volta: o foco vai para o quadrado
                      saturationInput.current?.focus();
                    }}
                    // justify-start e text-left juntos: se o texto quebrar a
                    // linha, ele continua alinhado à esquerda, como a amostra
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" }),
                      "w-full justify-start text-left",
                    )}
                  >
                    <Swatch color={before.hex} className="size-5 rounded-sm" />
                    {/* texto e código juntos, com um espaço só (o botão é flex e somaria o vão) */}
                    <span>
                      {t.revert} <span className="font-mono">{before.hex ?? t.empty}</span>
                    </span>
                  </button>
                )}
              </div>
            ) : null}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
