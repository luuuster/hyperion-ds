// <Motion /> baixa o motor de animação só depois que a página aparece (ver loader.tsx).
export { Motion, type MotionProps } from "./loader.tsx";
// O impulso de um arrasto: a velocidade do dedo ao soltar e até onde ela leva (ver momentum.ts).
export { createVelocityTracker, projectMomentum, type VelocityTracker } from "./momentum.ts";
// "Posso animar?": a mesma regra do motor e da variante motion-ok do CSS (ver preference.ts).
export { isMotionAllowed, setMotionChoice, useMotionAllowed } from "./preference.ts";
