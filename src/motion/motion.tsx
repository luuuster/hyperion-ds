"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import type Lenis from "lenis";
import { afterPaint } from "./helpers.ts";
import { followPointer } from "./pointer.ts";
import { motionQuery as currentMotionQuery, subscribeMotion } from "./preference.ts";
import {
  type HandedOver,
  hideUntilScroll,
  restoreCounts,
  revealEntranceTitles,
  showOnFocus,
  splitByView,
} from "./reveal.ts";
import { linkToScroll } from "./scroll-linked.ts";
import { claimLenis, glideToSamePageLinks, releaseLenis } from "./smooth-scroll.ts";
import { stackPiles } from "./stack.ts";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

/**
 * MOTOR DO MOVIMENTO. Quem usa importa <Motion /> de "hyperion-ds/motion",
 * que vem de loader.tsx: ele baixa este arquivo (e o GSAP junto) só depois que
 * a página já apareceu.
 */

/**
 * MOVIMENTO DO DESIGN SYSTEM
 * -----------------------------------------------------------------------------
 * Um único componente, <Motion />, colocado no fim de cada página do app (não no layout). Ele lê as
 * classes abaixo no HTML e dá vida a elas com GSAP. Quem monta as telas só
 * escreve a classe — não precisa saber programar animação.
 *
 *   motion-reveal         o bloco sobe e aparece ao entrar na tela
 *   motion-stagger        os filhos diretos aparecem um depois do outro
 *                         (intervalos que encurtam; data-stagger="0.18" muda o
 *                         intervalo médio, em segundos)
 *   motion-text           título revelado linha a linha, por trás de uma máscara
 *   motion-scale          blocos grandes crescem até o tamanho final acompanhando
 *                         a rolagem, como se chegassem mais perto
 *   motion-drift          conteúdo do topo da página: ao rolar, ele se afasta
 *                         mais devagar que a página (profundidade na saída)
 *   motion-parallax       move-se mais devagar que a rolagem (profundidade)
 *   motion-parallax-slow  idem, com deslocamento maior
 *   motion-stack          filhos empilham: cada um trava no topo e o próximo
 *                         passa por cima (o de trás encolhe um pouco)
 *   motion-stack-cover    junto com motion-stack, para blocos de tela cheia:
 *                         cada um trava sob o cabeçalho e o próximo o cobre
 *   motion-intro          cortina de abertura do site (CSS puro; ver index.css);
 *                         o símbolo se desenha (motion-intro-mark) ou chega
 *                         em fios (motion-intro-thread e motion-intro-dot)
 *   motion-kenburns       zoom lento numa foto (CSS puro; ver index.css)
 *   motion-fill           barrinha que enche no tempo de uma foto (CSS puro)
 *   motion-pop            "pulo" de entrada de um cartãozinho (CSS puro)
 *   motion-heart / motion-ring / motion-burst
 *                         explosão ao favoritar: ícone pula, anel abre e
 *                         bolinhas voam (CSS puro; ver index.css)
 *   motion-blink / motion-drop / motion-settle
 *                         cena de ilustração que toca uma vez: piscar, gota que
 *                         escorre e peça que sai de outra posição e assenta no
 *                         lugar (CSS puro; ver index.css)
 *   motion-spin / motion-pulse
 *                         giro do Spinner e brilho do Skeleton (CSS puro)
 *   motion-indeterminate  pedaço da barra do Progress sem valor, que passa de
 *                         um lado para o outro (CSS puro)
 *   motion-loop-rise / -grow / -type / -press / -scroll
 *                         cena em laço dentro de um cartão, cada peça no seu
 *                         passo (--step); congela dentro de data-paused (CSS puro)
 *   motion-step           monta uma sequência peça por peça, uma vez só (CSS puro)
 *   motion-lang           troca de idioma por cima de uma foto da tela (View
 *                         Transition; CSS puro)
 *   motion-marquee-*      peças do componente Marquee (CSS puro)
 *   motion-count          número que conta de zero até o valor
 *   motion-magnetic       botão que é levemente atraído pelo cursor
 *   motion-progress       barra que acompanha o progresso de leitura da página
 *   motion-follow         elemento decorativo que segue o cursor (ex.: brilho de
 *                         fundo), também quando a página rola por baixo dele.
 *                         data-follow="0.35" faz seguir só 35% do caminho; o
 *                         caminho nunca passa do tamanho da janela
 *   motion-hue            camadas empilhadas dentro de um motion-follow: conforme
 *                         o cursor vai da esquerda para a direita, uma camada se
 *                         dissolve na seguinte (troca de cor só com opacidade)
 *
 * Rolagem suave: com mouse e animações permitidas, a roda do mouse ganha inércia
 * (biblioteca Lenis), o que deixa a rolagem e tudo que depende dela contínuos em
 * vez de aos trancos. Teclado, barra de rolagem e toque continuam nativos, e com
 * movimento reduzido a rolagem volta a ser a comum do navegador.
 *
 *   motion-load           modificador: em vez de esperar a rolagem, toca assim
 *                         que a página abre, em sequência (use no topo). É feito
 *                         em CSS (styles/index.css), para o texto do topo não
 *                         depender deste arquivo; aqui fica só o extra do título
 *                         linha a linha (ver o passo 1 abaixo)
 *
 * Preferência de movimento: por padrão segue o sistema operacional. O site
 * pode sobrepor com data-motion="on" ou "off" no <html> (o app guarda a escolha
 * da pessoa); "off" sempre desliga, "on" liga mesmo com o sistema em reduzido.
 *
 * Onde colocar: no FIM de cada página (não no layout), para as animações só
 * começarem depois que o conteúdo da página estiver pronto no navegador.
 *
 * Conteúdo que espera a rolagem para aparecer fica só transparente (opacity),
 * nunca com visibility: hidden: assim o Tab e os leitores de tela chegam nele
 * normalmente, e a rolagem que o foco provoca dispara a animação.
 *
 * Regras que este arquivo garante:
 * - Acessibilidade: com "movimento reduzido" ligado no sistema, NADA anima; o
 *   conteúdo aparece pronto. Efeitos de cursor só existem em telas com mouse.
 * - Nada espera este arquivo para aparecer: o topo é CSS, e o resto só fica
 *   transparente quando ele já chegou e está pronto para revelar.
 * - Desempenho: só `transform` e `opacity`; nada de desfoque (blur) animado
 *   nem de empurrar as animações fora do ritmo de desenho da tela.
 * - Limpeza: ao trocar de página, tudo é desfeito e refeito (`routeKey`).
 */

/*
 * Cada efeito mora no seu arquivo, nesta pasta: rolagem suave e links da
 * mesma página (smooth-scroll.ts), revelar ao abrir e ao rolar (reveal.ts),
 * movimento ligado à rolagem (scroll-linked.ts), cursor (pointer.ts) e
 * empilhar (stack.ts). Aqui fica só a ordem em que eles entram e saem.
 */
export function Motion({ routeKey }: { routeKey?: string | undefined }) {
  useGSAP(
    () => {
      // Aba que volta a aparecer: as animações ligadas à rolagem conferem onde
      // a página está. Em segundo plano o navegador para de desenhar e o GSAP
      // para junto; quando a aba volta, ele termina sozinho o que faltava.
      // (Antes havia aqui um vigia que rodava a cada quadro, para sempre, e
      // empurrava as animações à mão depois de uma travada. Gastava bateria
      // até com as animações desligadas e dava um tranco fora do ritmo da tela.)
      const onVisible = () => {
        if (!document.hidden) ScrollTrigger.update();
      };
      document.addEventListener("visibilitychange", onVisible);

      let lenis: Lenis | undefined;
      let removeAnchorClick = () => {};
      let removeFocusIn = () => {};
      // Entradas em CSS que este arquivo assumiu (passo 1), para devolver ao
      // desfazer. Sem isso, no modo de desenvolvimento (que monta tudo duas
      // vezes) o título ficaria parado.
      const handedOver: HandedOver[] = [];

      // "Posso animar?": a mesma regra do resto do sistema (preference.ts)
      let motionQuery = currentMotionQuery();
      let media = gsap.matchMedia();
      // Aviso "motion:release": quem troca a página por baixo de uma foto da
      // tela (a troca de idioma, em language-switch.tsx no app) pede, logo
      // depois da foto, que o movimento desta página seja desfeito NA HORA,
      // enquanto ela ainda está sozinha na tela. Desfazer só depois, com a
      // página nova já montada ao lado, obrigava o navegador a medir as duas
      // juntas (medido: cerca de 90 ms a mais no clique). Ninguém vê, porque
      // a tela mostra a foto.
      const onRelease = () => media.revert();
      window.addEventListener("motion:release", onRelease);

      // Liga os efeitos. `choiceChanged`: a pessoa acabou de ligar as
      // animações no meio da página (ver o fim deste bloco), então nada da
      // abertura toca de novo e o que está à vista fica como está.
      const start = (choiceChanged: boolean) => {
        media.add(
          {
            motion: motionQuery,
            // "all" garante que o bloco rode mesmo sem animação, para liberar o conteúdo
            always: "all",
            pointer: "(hover: hover) and (pointer: fine)",
          },
          (context) => {
            const { motion, pointer } = context.conditions ?? {};

            // Rolagem suave: só com animações permitidas e mouse. O Lenis continua
            // usando a rolagem de verdade do navegador (nada de rolagem falsa), então
            // teclado, leitores de tela e "position: sticky" funcionam como sempre.
            if (lenis) releaseLenis();
            lenis = undefined;
            removeAnchorClick();
            removeAnchorClick = () => {};
            removeFocusIn();
            removeFocusIn = () => {};
            if (motion && pointer) {
              const smooth = claimLenis();
              lenis = smooth;
              removeAnchorClick = glideToSamePageLinks(smooth);
            }
            if (!motion) return;

            // O que o Tab já mostrou fica à vista (ver showOnFocus)
            const shown = new WeakSet<Element>();
            removeFocusIn = showOnFocus(shown);

            // Quem fica como está. Na primeira página este arquivo chega depois
            // que a página já está na tela; na troca de idioma (o <html> ganha
            // data-lang-switch enquanto ela acontece) a página é a mesma e a
            // pessoa continua no mesmo ponto da leitura; ao ligar as animações,
            // também. Nesses casos, o que já está à vista fica como está:
            // esconder para animar de novo faria piscar. Nas outras trocas de
            // página o motor roda antes de a tela ser desenhada, então ali tudo
            // anima normalmente.
            const root = document.documentElement;
            const firstPage = !root.getAttribute("data-motion-loaded");
            const keepInPlace = firstPage || choiceChanged || root.hasAttribute("data-lang-switch");
            const parts = splitByView(keepInPlace);

            // 1) Abertura da página (título linha a linha, se ainda der tempo)
            if (firstPage && !choiceChanged) revealEntranceTitles(handedOver);

            // 2 a 4, 7) O que está à vista: antes de a tela ser desenhada
            hideUntilScroll(parts, "now", shown);

            // O que é preparado depois do primeiro desenho
            const undo: (() => void)[] = [];
            const cancelLater = afterPaint(context, () => {
              hideUntilScroll(parts, "later", shown);
              // 5, 6, 6a, 8) Crescer, profundidade, saída do topo e barra de leitura
              linkToScroll();
              // 9) Efeitos de cursor — só com mouse
              if (!pointer) return;
              undo.push(...followPointer());
            });
            return () => {
              cancelLater();
              for (const cleanup of undo.splice(0)) cleanup();
              restoreCounts();
            };
          },
        );

        // 6b) Empilhar: o efeito tem a mesma condição de tamanho do CSS
        //     (position: sticky só em telas grandes e altas): se a janela mudar
        //     de tamanho (ou a pessoa der zoom), o GSAP desfaz e refaz sozinho.
        //     Antes a decisão era tomada uma vez só, e ao diminuir a janela o
        //     projeto ficava apagado (35% de opacidade) sem estar travado.
        media.add(
          {
            motion: motionQuery,
            stack: "(min-width: 64rem) and (min-height: 46rem)",
          },
          (context) => {
            const { motion, stack } = context.conditions ?? {};
            if (!motion || !stack) return;
            return afterPaint(context, stackPiles);
          },
        );
      };
      start(false);

      // A pessoa ligou ou desligou as animações no site (setMotionChoice, em
      // preference.ts): o motor desfaz tudo e liga de novo com a escolha
      // nova, sem recarregar a página. Quando muda só a preferência do
      // sistema, a pergunta continua a mesma e o próprio matchMedia cuida.
      const stopWatching = subscribeMotion(() => {
        const next = currentMotionQuery();
        if (next === motionQuery) return;
        motionQuery = next;
        media.revert();
        media = gsap.matchMedia();
        start(true);
      });

      return () => {
        stopWatching();
        // O matchMedia criado depois da troca fica fora do contexto do
        // useGSAP; desfeito aqui (desfazer duas vezes não faz mal)
        media.revert();
        if (lenis) releaseLenis();
        lenis = undefined;
        removeAnchorClick();
        removeFocusIn();
        for (const { animation, time } of handedOver.splice(0)) {
          animation.currentTime = time;
          animation.play();
        }
        document.removeEventListener("visibilitychange", onVisible);
        window.removeEventListener("motion:release", onRelease);
      };
    },
    { dependencies: [routeKey], revertOnUpdate: true },
  );

  return null;
}
