// <Motion /> baixa o motor de animação só depois que a página aparece (ver loader.tsx).
export { Motion, type MotionProps } from "./loader.tsx";
// "Posso animar?": a mesma regra do motor e da variante motion-ok do CSS (ver preference.ts).
export { isMotionAllowed, setMotionChoice, useMotionAllowed } from "./preference.ts";
