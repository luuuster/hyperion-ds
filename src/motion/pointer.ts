import gsap from "gsap";
import { tokenSeconds } from "../lib/token-time.ts";
import { each } from "./helpers.ts";

/**
 * Quanto uma unidade do deslocamento vale em pixels da tela. Num desenho (um
 * grupo dentro de um SVG), o GSAP move em unidades do desenho, que crescem e
 * encolhem com ele; fora dele, a unidade já é o pixel.
 */
function pixelsPerUnit(element: Element) {
  const parent = element.parentNode;
  const matrix =
    element instanceof SVGElement && parent instanceof SVGGraphicsElement
      ? parent.getScreenCTM()
      : null;
  return { x: matrix?.a ?? 1, y: matrix?.d ?? 1 };
}

/**
 * O centro do elemento na tela, sem o deslocamento que o seguir já deu.
 * Medido a cada vez, e não guardado ao abrir a página: ela pode mudar de
 * altura depois (os exemplos da documentação carregam ao rolar), e o centro
 * guardado ficava velho.
 */
function restingCenter(element: HTMLElement) {
  const box = element.getBoundingClientRect();
  const scale = pixelsPerUnit(element);
  return {
    x: box.left + box.width / 2 - Number(gsap.getProperty(element, "x")) * scale.x,
    y: box.top + box.height / 2 - Number(gsap.getProperty(element, "y")) * scale.y,
  };
}

/**
 * EFEITOS DE CURSOR (só com mouse): o elemento que segue o ponteiro
 * (motion-follow, com as camadas motion-hue) e o botão magnético
 * (motion-magnetic). O passo 9 do motor.
 * Devolve as funções que param de ouvir o mouse.
 */
export function followPointer() {
  const undo: (() => void)[] = [];

  // 9a) Seguir o cursor: o centro do elemento vai até o ponteiro, com atraso suave
  const followers = each(".motion-follow").map((element) => {
    // os tempos do próprio elemento: um trecho de outra marca pode ter o
    // ritmo dela (antes valia sempre o do <html>; item 233)
    const follow = tokenSeconds("--ds-duration-follow", element);
    const hue = tokenSeconds("--ds-duration-hue", element);
    return {
      element,
      amount: Number(element.getAttribute("data-follow") ?? 1),
      moveX: gsap.quickTo(element, "x", { duration: follow, ease: "power3.out" }),
      moveY: gsap.quickTo(element, "y", { duration: follow, ease: "power3.out" }),
      // camadas de cor (opcional): cada uma ganha um controle de opacidade
      hues: gsap.utils
        .toArray<HTMLElement>(element.querySelectorAll(".motion-hue"))
        .map((layer) => gsap.quickTo(layer, "opacity", { duration: hue, ease: "power2.out" })),
    };
  });
  // A última posição do ponteiro na tela. Quem rola só com a roda não mexe o
  // ponteiro (nenhum pointermove), e a conta antiga, com a posição na página
  // guardada no último movimento, via o mouse lá no topo e um desenho 9.000 px
  // abaixo: o desenho saía de lado (conferência de 2026-12-02, D083 a D085).
  // Agora a rolagem refaz a conta com o ponteiro onde ele está na tela.
  let pointer: { x: number; y: number } | undefined;
  const follow = () => {
    const at = pointer;
    if (!at) return;
    // Limite da distância: o tamanho da janela. Um ponteiro dentro dela nunca
    // fica mais longe que isso de um elemento à vista, então nada muda para
    // quem mexe o mouse; o limite só segura o que está fora da tela.
    const reachX = window.innerWidth;
    const reachY = window.innerHeight;
    // mede todos antes de mover algum
    const measured = followers.map((follower) => ({
      follower,
      center: restingCenter(follower.element),
    }));
    for (const { follower, center } of measured) {
      follower.moveX(gsap.utils.clamp(-reachX, reachX, at.x - center.x) * follower.amount);
      follower.moveY(gsap.utils.clamp(-reachY, reachY, at.y - center.y) * follower.amount);
    }
  };
  const onPointerMove = (event: PointerEvent) => {
    pointer = { x: event.clientX, y: event.clientY };
    follow();
    for (const follower of followers) {
      // posição do cursor na largura da tela, de 0 (primeira cor) a n-1 (última)
      const position = (event.clientX / window.innerWidth) * (follower.hues.length - 1);
      follower.hues.forEach((setOpacity, index) => {
        setOpacity(Math.max(0, 1 - Math.abs(position - index)));
      });
    }
  };
  if (followers.length) {
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("scroll", follow, { passive: true });
    undo.push(() => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", follow);
    });
  }

  // 9b) Botão magnético
  for (const element of each(".motion-magnetic")) {
    const magnetic = tokenSeconds("--ds-duration-slow", element);
    const moveX = gsap.quickTo(element, "x", { duration: magnetic, ease: "power3.out" });
    const moveY = gsap.quickTo(element, "y", { duration: magnetic, ease: "power3.out" });
    const onMove = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      moveX((event.clientX - (box.left + box.width / 2)) * 0.3);
      moveY((event.clientY - (box.top + box.height / 2)) * 0.3);
    };
    const onLeave = () => {
      moveX(0);
      moveY(0);
    };
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerleave", onLeave);
    undo.push(() => {
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", onLeave);
    });
  }

  return undo;
}
