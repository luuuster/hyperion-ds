import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/**
 * Rolagem suave (Lenis), uma só para o site inteiro. Ela não é refeita a cada
 * troca de página: ao nascer e ao sair ela troca as classes do <html>, e isso
 * obrigava o navegador a recalcular a página inteira no instante do clique
 * (medido: cerca de 85 ms a mais em cada troca). Cada <Motion /> que precisa
 * dela "pega emprestado"; ela só é desligada quando ninguém mais usa (por
 * exemplo, quando a pessoa desliga as animações ou passa a usar só o toque).
 */
let sharedLenis: Lenis | null = null;
let lenisUsers = 0;

export function claimLenis() {
  lenisUsers += 1;
  if (!sharedLenis) {
    // autoToggle: quando uma janela, gaveta ou a busca trava a página
    // (overflow: hidden no <html>), o Lenis para sozinho e a roda do
    // mouse não rola mais a página escondida atrás (regra no index.css).
    sharedLenis = new Lenis({
      autoRaf: true,
      lerp: 0.11,
      allowNestedScroll: true,
      autoToggle: true,
      // Clicou num link no meio do deslize: a página nova não herda o resto
      // da inércia (antes cada página criava o seu Lenis e isso não acontecia)
      stopInertiaOnNavigate: true,
    });
    // As animações ligadas à rolagem acompanham cada passo da rolagem suave
    sharedLenis.on("scroll", ScrollTrigger.update);
  }
  return sharedLenis;
}

export function releaseLenis() {
  lenisUsers -= 1;
  // Espera um instante: numa troca de página a página nova pega a mesma
  // rolagem logo em seguida, e aí ela continua ligada.
  window.setTimeout(() => {
    if (lenisUsers > 0 || !sharedLenis) return;
    sharedLenis.destroy();
    sharedLenis = null;
  }, 0);
}

/**
 * O id de um link de âncora ("#se%C3%A7%C3%A3o" → "seção"). Um % solto
 * ("#100%") não é um código válido: em vez de erro, vale o texto como está,
 * e o navegador segue o link do jeito dele.
 */
function idFromHash(hash: string) {
  const raw = hash.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch (error) {
    if (error instanceof URIError) return raw;
    throw error;
  }
}

/**
 * Links que apontam para um ponto da MESMA página (ex.: "#contato"): nós
 * mesmos calculamos o destino e deslizamos até lá. Deixar o navegador pular e
 * a rolagem suave correr atrás fazia a página parar no lugar errado.
 * Devolve a função que para de ouvir os cliques.
 */
export function glideToSamePageLinks(smooth: Pick<Lenis, "scrollTo">) {
  const onAnchorClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(link instanceof HTMLAnchorElement) || link.target === "_blank") return;
    const url = new URL(link.href);
    // um ?… diferente no link é outra página para quem lê o endereço (o
    // filtro da lista de pets, por exemplo): ali o navegador navega de
    // verdade. Link sem ?… continua na mesma página, mesmo que o endereço
    // atual tenha um (o ?utm_source=… de quem chega pelo LinkedIn)
    const samePage =
      url.origin === location.origin &&
      url.pathname === location.pathname &&
      (url.search === "" || url.search === location.search);
    if (!samePage) return;
    const target = url.hash ? document.getElementById(idFromHash(url.hash)) : null;
    if (!target) return;
    // Só o preventDefault: ele basta para o Link do Next não navegar
    // (ele ignora clique já tratado). O clique continua o caminho
    // até o onClick de quem tem o link, como o menu do celular, que
    // precisa dele para fechar a gaveta.
    event.preventDefault();
    // O destino mora numa área que rola sozinha (data-lenis-prevent: a tela
    // de um dia do Daily UI, um painel): quem rola é ela, e a janela fica
    // parada. Antes a janela rolava e o destino nunca aparecia (o menu da
    // landing page do Dia 3 não levava a lugar nenhum). Sem `behavior`, a
    // área segue o próprio scroll-behavior, que já respeita o movimento reduzido.
    const box = target.closest<HTMLElement>("[data-lenis-prevent]");
    if (box) {
      // A área pode estar reduzida (a tela de 1440 do Daily UI, encolhida com
      // scale para caber na moldura): a distância medida na tela vem
      // encolhida, e o scrollTop está no tamanho de verdade. A razão entre a
      // altura de verdade e a medida na tela desfaz a redução.
      const boxRect = box.getBoundingClientRect();
      const scale = boxRect.height > 0 ? box.offsetHeight / boxRect.height : 1;
      box.scrollTo({
        top: (target.getBoundingClientRect().top - boxRect.top) * scale + box.scrollTop,
      });
    } else {
      // desconta o cabeçalho fixo (scroll-padding-top do <html>)
      const offset =
        Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      smooth.scrollTo(target.getBoundingClientRect().top + window.scrollY - offset);
      // o endereço ganha o #… só quando a página rola: dentro de uma área
      // própria, quem recarregasse cairia com a página pulada até ela
      history.pushState(null, "", url.hash);
    }
    // O foco vai junto com a rolagem. Sem isso, "Pular para o conteúdo"
    // rolava a página mas o próximo Tab voltava ao começo (WCAG 2.4.1).
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  };
  document.addEventListener("click", onAnchorClick, true);
  return () => document.removeEventListener("click", onAnchorClick, true);
}
