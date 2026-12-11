/**
 * IDIOMAS DO CALENDÁRIO
 * Os idiomas do react-day-picker (a base do Calendar), repassados pelo
 * Hyperion: quem usa o sistema não precisa instalar a biblioteca para trocar
 * o idioma dos meses e dos dias.
 *
 *   import { ptBR } from "hyperion-ds/locale";
 *   <Calendar locale={ptBR} … />
 *
 * Fica fora do pacote principal porque são mais de 80 idiomas com nomes
 * curtos (es, de, it…): importado pelo nome, só o idioma usado vai para a página.
 */
export * from "react-day-picker/locale";
