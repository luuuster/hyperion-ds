/**
 * Estilos e funções do file-upload que também servem a uma página de servidor.
 * Moram fora do arquivo do componente, que é "use client": tudo o que sai
 * de um arquivo de navegador vira, no servidor, uma referência e não a
 * função, e chamar um deles numa página de servidor derrubava a montagem
 * (auditoria de 2026-12-01).
 */
import { cva } from "class-variance-authority";

/** O visual da área de soltar do FileUpload (classes do cva). */
export const fileUploadAreaVariants = cva([
  // Área tracejada: o tracejado é o sinal conhecido de "solte aqui". A borda
  // usa border-strong, com 3:1 de contraste com o fundo (WCAG 1.4.11).
  // O canto e o fundo são os do campo (tokens field-*): uma marca que muda os
  // campos muda a área junto
  "group/area border-thick border-strong relative flex min-h-36 flex-col items-center justify-center gap-3 rounded-field border-dashed bg-field px-6 py-8 text-center",
  "transition-colors duration-fast hover:border-field-border-hover",
  // O foco fica no <input> invisível; o contorno aparece na área inteira
  "focus-ring-within",
  // Arquivo sendo arrastado por cima: borda cheia e fundo de destaque suave
  "data-dragging:bg-brand-soft data-dragging:border-solid data-dragging:border-brand-strong",
  // Com erro: borda na cor de erro (e a mensagem em texto, embaixo)
  "data-invalid:border-field-border-invalid",
  // Desativado: fundo apagado, texto ainda legível
  "data-disabled:border-mid data-disabled:bg-soft data-disabled:pointer-events-none",
]);

/** Mostra o tamanho do jeito que as pessoas falam: 820 KB, 1,2 MB. */
export function formatFileSize(bytes: number, locale = "en") {
  const mb = bytes / (1024 * 1024);
  // arquivo vazio é "0 byte", e não "0,1 KB"; o resto em KB (pelo menos 0,1) ou MB
  let amount = Math.max(bytes / 1024, 0.1);
  let unit = "kilobyte";
  if (bytes <= 0) [amount, unit] = [0, "byte"];
  else if (mb >= 1) [amount, unit] = [mb, "megabyte"];
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit,
    unitDisplay: "short",
    maximumFractionDigits: 1,
  }).format(amount);
}
