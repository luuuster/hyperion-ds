import { describe, expect, it } from "vitest";
import { createVelocityTracker, projectMomentum } from "../motion/momentum.ts";

/*
 * O IMPULSO DE UM ARRASTO (hyperion-ds/motion). Os três arrastos do site (a
 * foto do Dia 6, a peça que gira e o aviso do Dia 11) decidem aonde a peça vai
 * com estes números: um erro aqui faz o peteleco se perder ou a peça girar
 * sozinha.
 */
describe("createVelocityTracker", () => {
  it("mede a velocidade em unidades por segundo", () => {
    const tracker = createVelocityTracker();
    for (let time = 0; time <= 48; time += 16) tracker.add(time * 2, time);
    // 2 px por ms são 2000 px por segundo
    expect(tracker.velocity(50)).toBeCloseTo(2000);
  });

  it("usa só o fim do arrasto, os últimos 50 ms", () => {
    const tracker = createVelocityTracker();
    // devagar no começo (0,1 px por ms), rápido no fim (3 px por ms)
    let value = 0;
    for (let time = 0; time <= 400; time += 10) {
      value += time <= 250 ? 1 : 30;
      tracker.add(value, time);
    }
    expect(tracker.velocity(400)).toBeCloseTo(3000);
  });

  it("freando antes de soltar, vale a velocidade do fim", () => {
    const tracker = createVelocityTracker();
    // rápido (3 px por ms) até 150 ms, devagar (0,5 px por ms) até soltar
    let value = 0;
    for (let time = 0; time <= 200; time += 10) {
      value += time <= 150 ? 30 : 5;
      tracker.add(value, time);
    }
    // com uma janela de 100 ms, a conta ainda via o trecho rápido (1750)
    expect(tracker.velocity(200)).toBeCloseTo(500);
  });

  it("guarda dois pontos mesmo com um movimento lento", () => {
    const tracker = createVelocityTracker();
    tracker.add(0, 0);
    tracker.add(50, 110);
    // os dois ficam mais longe que a janela, e a conta ainda sai
    expect(tracker.velocity(110)).toBeCloseTo((50 / 110) * 1000);
  });

  it("dá zero quando o dedo parou antes de soltar", () => {
    const tracker = createVelocityTracker();
    tracker.add(0, 0);
    tracker.add(80, 40);
    expect(tracker.velocity(150)).not.toBe(0);
    expect(tracker.velocity(161)).toBe(0);
  });

  it("dá zero sem movimento: só o toque, ou dois pontos no mesmo instante", () => {
    const one = createVelocityTracker();
    one.add(10, 0);
    expect(one.velocity(5)).toBe(0);
    const same = createVelocityTracker();
    same.add(0, 20);
    same.add(30, 20);
    expect(same.velocity(20)).toBe(0);
  });

  it("guarda o sentido: para trás é negativo", () => {
    const tracker = createVelocityTracker();
    tracker.add(100, 0);
    tracker.add(40, 30);
    expect(tracker.velocity(30)).toBeCloseTo(-2000);
  });
});

describe("projectMomentum", () => {
  it("é a projeção da rolagem do iPhone", () => {
    // 1000 px por segundo, freando 0,998 a cada ms: 499 px adiante
    expect(projectMomentum(1000)).toBeCloseTo(499);
    expect(projectMomentum(1000, 0.995)).toBeCloseTo(199);
  });

  it("guarda o sentido e é zero sem velocidade", () => {
    expect(projectMomentum(-500, 0.99)).toBeCloseTo(-49.5);
    expect(projectMomentum(0)).toBe(0);
  });
});
