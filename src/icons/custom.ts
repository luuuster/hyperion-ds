// ARQUIVO GERADO por `pnpm --filter hyperion-ds icons:build` a partir de
// src/icons/svg/. Não edite à mão: desenhe o SVG e gere de novo.
import { createLucideIcon, type LucideIcon } from "lucide-react";

export const Hyperion: LucideIcon = createLucideIcon("hyperion", [
  ["path", { d: "M3 12a9 9 0 0 1 18 0Z", key: "hyperion-0" }],
  ["path", { d: "M6 16h12", key: "hyperion-1" }],
  ["path", { d: "M9 20h6", key: "hyperion-2" }],
]);

/** Os ícones próprios, pelo nome (entram no <Icon name> junto com os do Lucide). */
export const customIcons = {
  hyperion: Hyperion,
} satisfies Record<string, LucideIcon>;
