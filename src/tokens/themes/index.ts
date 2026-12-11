import financas from "./financas.ts";
import pet from "./pet.ts";
import portfolio from "./portfolio.ts";
import viagens from "./viagens.ts";

/** As marcas prontas do Hyperion, na ordem em que aparecem nos seletores. */
export const themes = [portfolio, viagens, pet, financas];
/** O id de cada marca pronta, lido dos próprios arquivos de tema (defineTheme guarda o texto exato). */
export type ThemeId = (typeof themes)[number]["id"];
export const themeIds: ThemeId[] = themes.map((t) => t.id);
