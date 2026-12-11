import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DeviceFrame } from "../components/device-frame.tsx";

/*
 * A MOLDURA SEM APARELHO ESCOLHIDO. O comentário do componente promete: só
 * "browser" desenha o navegador; null ou nada é o celular, o padrão. Um
 * `device={null}` vem, por exemplo, de um dado que ainda não chegou.
 */
describe("DeviceFrame sem device", () => {
  it("sem device, ou com null, desenha o mesmo celular, com tela, barra de status e botões", () => {
    const html = (ui: React.ReactElement) => render(ui).container.innerHTML;
    const none = html(
      <DeviceFrame>
        <p>Tela do app</p>
      </DeviceFrame>,
    );
    const empty = html(
      <DeviceFrame device={null}>
        <p>Tela do app</p>
      </DeviceFrame>,
    );
    const phone = html(
      <DeviceFrame device="phone">
        <p>Tela do app</p>
      </DeviceFrame>,
    );
    expect(none).toBe(phone);
    expect(empty).toBe(phone);

    const host = document.createElement("div");
    host.innerHTML = none;
    const frame = host.firstElementChild;
    expect(frame).toHaveClass("relative", "w-80");
    expect(frame).not.toHaveClass("rounded-xl");
    expect(host.querySelector("[data-device-screen]")).toHaveTextContent("Tela do app");
    expect(host.querySelector("[data-device-status]")).toHaveAttribute("aria-hidden", "true");
    // os três botões da lateral, só enfeite
    expect(host.querySelectorAll(":scope > div > span[aria-hidden]")).toHaveLength(3);
  });
});
