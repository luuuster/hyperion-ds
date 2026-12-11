"use client";

import { FileText } from "lucide-react";
import {
  type ChangeEvent,
  type DragEvent,
  type FocusEventHandler,
  type ReactNode,
  type Ref,
  useRef,
  useState,
} from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { useMergedRefs } from "../lib/refs.ts";
import { buttonVariants } from "./button-styles.ts";
import {
  FieldDescription,
  FieldError,
  FieldLabel,
  type FieldTextProps,
  fieldScrollMargin,
  useFieldIds,
} from "./field-parts.tsx";
import { fileUploadAreaVariants, formatFileSize } from "./file-upload-styles.ts";
import { Icon } from "./icon.tsx";

/*
 * Tipo e tamanho andam com a mensagem: quem passa `accept` precisa passar
 * `typeErrorText`, e quem passa `maxSize` precisa de `sizeErrorText`. O
 * TypeScript avisa se faltar, em vez de a pessoa ver um erro sem explicação.
 */
type FileUploadAcceptProps =
  | {
      /** Tipos aceitos, no formato do HTML: ".pdf,.jpg" ou "image/*". */
      accept: string;
      /** Erro de tipo, com {name}: "{name} não é PDF. Escolha outro arquivo." */
      typeErrorText: string;
    }
  | { accept?: undefined; typeErrorText?: string };

type FileUploadSizeProps =
  | {
      /** Tamanho máximo de cada arquivo, em bytes (5 MB = 5 * 1024 * 1024). */
      maxSize: number;
      /** Erro de tamanho, com {name}: "{name} passa de 5 MB. Escolha um arquivo menor." */
      sizeErrorText: string;
    }
  | { maxSize?: undefined; sizeErrorText?: string };

export type FileUploadProps = FieldTextProps &
  FileUploadAcceptProps &
  FileUploadSizeProps & {
    /** Texto do botão desenhado na área, como "Escolher arquivos". */
    buttonText: string;
    /** Frase ao lado do botão, como "ou arraste os arquivos para cá". */
    dropText: string;
    /** Nome do botão de remover, com {name} no lugar do nome do arquivo: "Remover {name}". */
    removeLabel: string;
    /**
     * Aviso para o leitor de tela quando a lista muda, com {count} no lugar do
     * número de arquivos: "Arquivos na lista: {count}."
     */
    listText: string;
    /** Aviso ao remover, com {name}: "{name} saiu da lista." Vem antes do listText. */
    removedText: string;
    /** Deixa escolher mais de um arquivo. Sem isso, um novo substitui o anterior. */
    multiple?: boolean | undefined;
    /** Chamado com a lista atual sempre que ela muda (também vazia, quando o formulário é limpo). */
    onFilesChange?: ((files: File[]) => void) | undefined;
    /** Chamado quando o foco sai do campo (para conferir ao sair). */
    onBlur?: FocusEventHandler<HTMLInputElement> | undefined;
    /** O campo de arquivo: ref.current.focus() leva o foco a ele (o padrão Formulário). */
    ref?: Ref<HTMLInputElement> | undefined;
    /**
     * Idioma do tamanho do arquivo ("pt-BR" mostra "1,2 MB"). Padrão "en", o
     * mesmo do Progress e do ColorField: um padrão só em todo o Hyperion.
     */
    locale?: string | undefined;
    /** Nome do campo ao enviar um formulário. */
    name?: string | undefined;
    /**
     * id do formulário dono do campo, quando ele fica fora do <form> (o
     * atributo form): o valor vai no envio e volta ao de partida quando ele é limpo.
     */
    form?: string | undefined;
    /** Desativa o campo: não abre e não entra no envio do formulário. */
    disabled?: boolean | undefined;
    /** Campo obrigatório: o formulário não é enviado sem um arquivo. */
    required?: boolean | undefined;
    /** Classes para o bloco inteiro (rótulo, área, lista, ajuda e erro). */
    className?: string | undefined;
    /** Classes só para a área de soltar. */
    controlClassName?: string | undefined;
    /** id do campo (o rótulo aponta para ele). Sem ele, um id único é criado. */
    id?: string | undefined;
  };

/** Confere o arquivo contra a lista do `accept` (extensões, tipos e "image/*"). */
function matchesAccept(file: File, accept: string | undefined) {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith(".")) return name.endsWith(rule);
      if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

// split e join, e não replace com texto: no replace, "$&", "$'" e "$`" no
// nome do arquivo viram pedaços da mensagem ("foto$&.png" saía como
// "foto{name}.png"). Assim o nome entra como está, em todo {name} do texto
// (auditoria de 2026-12-09)
const fill = (text: string | undefined, name: string) =>
  (text ?? "{name}").split("{name}").join(name);

// O id do botão desenhado, para o texto dele entrar no nome do campo
const buttonIdOf = (fieldId: string) => `${fieldId}-botao`;

/**
 * ENVIO DE ARQUIVO (file upload) — a pessoa escolhe arquivos do aparelho, como
 * os documentos de um pedido de adoção, e vê a lista do que escolheu antes de
 * enviar.
 *
 * Por baixo há um <input type="file"> de verdade, que cobre a área inteira sem
 * aparecer. Por isso:
 * - clicar em qualquer ponto da área abre a janela de arquivos do aparelho;
 * - pelo teclado, Tab chega ao campo e Enter ou Espaço abre a mesma janela;
 * - o leitor de tela anuncia um campo de arquivo com o nome do rótulo;
 * - o campo vai junto ao enviar um formulário (`name`), com a lista atual.
 * Arrastar e soltar é só um atalho: sempre dá para clicar (WCAG 2.5.7).
 *
 * Validação: `accept` (tipos aceitos, como ".pdf,image/*") e `maxSize` (em
 * bytes) são conferidos na hora. O arquivo que não passa fica de fora e a
 * mensagem aparece em texto, ligada ao campo, dizendo o que fazer. Os textos
 * das mensagens vêm por props e usam {name} no lugar do nome do arquivo. Com
 * `accept`, o texto do erro de tipo é obrigatório; com `maxSize`, o de
 * tamanho: sem eles a pessoa veria só o nome do arquivo, sem saber o motivo.
 *
 * O nome do campo junta o rótulo e o texto do botão desenhado ("Documentos do
 * pedido, Escolher arquivos"): quem usa comando de voz fala o que vê no botão
 * e o campo responde (WCAG 2.5.3).
 *
 * Avisos para o leitor de tela: cada arquivo que entra ou sai muda uma frase
 * escondida com role="status" (`listText` e `removedText`), porque a lista
 * muda sem o foco sair do lugar.
 *
 * Mesma API dos outros campos do Hyperion (label, hint, description, error,
 * className, controlClassName). Todo texto vem por props, porque o Hyperion é
 * bilíngue.
 *
 *   <FileUpload
 *     label="Documentos do pedido"
 *     description="PDF ou JPG, até 5 MB cada."
 *     accept=".pdf,.jpg,.jpeg"
 *     maxSize={5 * 1024 * 1024}
 *     multiple
 *     buttonText="Escolher arquivos"
 *     dropText="ou arraste os arquivos para cá"
 *     removeLabel="Remover {name}"
 *     listText="Arquivos na lista: {count}."
 *     removedText="{name} saiu da lista."
 *     typeErrorText="{name} não é PDF nem JPG. Escolha outro arquivo."
 *     sizeErrorText="{name} passa de 5 MB. Escolha um arquivo menor."
 *     locale="pt-BR"
 *   />
 */
export function FileUpload({
  label,
  hint,
  description,
  error,
  errorLive,
  buttonText,
  dropText,
  removeLabel,
  listText,
  removedText,
  typeErrorText,
  sizeErrorText,
  accept,
  multiple = false,
  maxSize,
  onFilesChange,
  onBlur,
  ref,
  locale,
  name,
  form,
  disabled,
  required,
  className,
  controlClassName,
  id,
}: FileUploadProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  // Frase do role="status". O número da key muda a cada aviso: a frase é
  // montada de novo e o leitor de tela anuncia, mesmo quando o texto se repete.
  const [status, setStatus] = useState({ text: "", key: 0 });
  const input = useRef<HTMLInputElement>(null);
  // Formulário limpo (botão de limpar, form.reset() ou o React 19 depois de
  // enviar): o navegador esvazia o campo de verdade, e a lista da tela vai
  // junto. Antes ela ficava, e a pessoa enviava sem os arquivos que via
  // (auditoria de 2026-12-01)
  const resetRef = useFormReset(() => {
    setFiles([]);
    setRejected([]);
    setStatus((current) => ({ text: "", key: current.key + 1 }));
    onFilesChange?.([]);
  }, form);
  const inputRef = useMergedRefs<HTMLInputElement>(input, resetRef, ref);

  // O erro de quem usa (por exemplo, "envie pelo menos um documento") vem
  // primeiro; depois, os arquivos que ficaram de fora na última escolha.
  const messages = [error, ...rejected].filter(Boolean);
  // Uma mensagem vai direto; várias, uma por linha
  let shownError: ReactNode;
  if (messages.length === 1) shownError = messages[0];
  else if (messages.length > 1)
    shownError = (
      <span className="block space-y-1">
        {messages.map((message, index) => (
          // Pela posição: dois arquivos com o mesmo nome dão a mesma mensagem,
          // e um erro que é elemento React não tem texto para virar chave.
          // biome-ignore lint/suspicious/noArrayIndexKey: a lista é refeita inteira a cada escolha
          <span key={index} className="block">
            {message}
          </span>
        ))}
      </span>
    );
  const ids = useFieldIds(id, { label, description, error: shownError });

  // Mantém o <input> com a mesma lista da tela: assim o formulário envia
  // exatamente o que a pessoa vê, mesmo depois de remover um arquivo.
  function syncInput(next: File[]) {
    const node = input.current;
    if (!node || typeof DataTransfer === "undefined") return;
    try {
      const transfer = new DataTransfer();
      for (const file of next) transfer.items.add(file);
      node.files = transfer.files;
    } catch {
      // navegador antigo: a lista da tela continua certa
    }
  }

  function update(next: File[], removed?: string) {
    setFiles(next);
    syncInput(next);
    onFilesChange?.(next);
    const count = listText.replace("{count}", String(next.length));
    setStatus((current) => ({
      text: removed ? `${fill(removedText, removed)} ${count}` : count,
      key: current.key + 1,
    }));
  }

  function add(list: FileList | null) {
    if (!list || disabled) return;
    const accepted: File[] = [];
    const errors: string[] = [];
    // Sem `multiple`, só o primeiro arquivo conta: os outros seriam deixados
    // de lado de qualquer jeito, e um erro sobre eles só confundiria
    const picked = multiple ? Array.from(list) : Array.from(list).slice(0, 1);
    for (const file of picked) {
      if (!matchesAccept(file, accept)) errors.push(fill(typeErrorText, file.name));
      else if (maxSize !== undefined && file.size > maxSize)
        errors.push(fill(sizeErrorText, file.name));
      else accepted.push(file);
    }
    setRejected(errors);
    if (!accepted.length) {
      syncInput(files);
      return;
    }
    // Com vários, soma à lista (sem repetir o mesmo arquivo); com um, troca.
    const next = multiple
      ? [
          ...files,
          ...accepted.filter(
            (file) =>
              !files.some(
                (old) =>
                  old.name === file.name &&
                  old.size === file.size &&
                  old.lastModified === file.lastModified,
              ),
          ),
        ]
      : accepted.slice(0, 1);
    update(next);
  }

  function remove(index: number) {
    const next = files.filter((_, i) => i !== index);
    setRejected([]);
    update(next, files[index]?.name);
    // O botão clicado some: o foco volta para o campo, e não se perde no topo da página
    input.current?.focus();
  }

  // Arrastar é só atalho. preventDefault diz ao navegador que a área aceita o
  // arquivo (senão ele abriria o arquivo na aba).
  function onDragOver(event: DragEvent<HTMLDivElement>) {
    if (disabled) return;
    event.preventDefault();
    if (!dragging) setDragging(true);
  }
  function onDragLeave(event: DragEvent<HTMLDivElement>) {
    // só conta como "saiu" quando o cursor deixa a área, não um filho dela
    const to = event.relatedTarget;
    if (!(to instanceof Node && event.currentTarget.contains(to))) setDragging(false);
  }
  function onDrop(event: DragEvent<HTMLDivElement>) {
    if (disabled) return;
    event.preventDefault();
    setDragging(false);
    // Sem `multiple`, add() fica só com o primeiro
    add(event.dataTransfer.files);
  }

  return (
    <div className={cn("space-y-2", className)}>
      <FieldLabel id={ids.labelId} htmlFor={ids.fieldId} hint={hint}>
        {label}
      </FieldLabel>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a área só recebe o arrastar; clique e teclado vão direto para o <input> de verdade que a cobre */}
      <div
        className={cn(fileUploadAreaVariants(), controlClassName)}
        data-dragging={dragging || undefined}
        data-invalid={ids.invalid}
        data-disabled={disabled || undefined}
        onDragOver={onDragOver}
        onDragEnter={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        <Icon name="upload" className="text-fg-mid" />
        {/* O botão é desenho: quem recebe o clique é o <input> por cima dele.
            Fica escondido do leitor de tela (senão seria lido duas vezes), mas
            o texto dele entra no nome do campo pelo aria-labelledby. */}
        <span
          id={buttonIdOf(ids.fieldId)}
          aria-hidden="true"
          className={cn(
            buttonVariants({ variant: "secondary", size: "sm" }),
            // passar o mouse na área acende o botão desenhado, como num botão de verdade
            "group-data-disabled/area:opacity-disabled group-hover/area:bg-surface-soft bg-surface",
          )}
        >
          {buttonText}
        </span>
        <span aria-hidden="true" className="text-caption text-fg-mid">
          {dropText}
        </span>
        <input
          ref={inputRef}
          onBlur={onBlur}
          id={ids.fieldId}
          type="file"
          name={name}
          form={form}
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          required={required && files.length === 0}
          aria-labelledby={`${ids.labelId} ${buttonIdOf(ids.fieldId)}`}
          aria-describedby={ids.describedBy}
          aria-invalid={ids.invalid}
          onChange={(event: ChangeEvent<HTMLInputElement>) => add(event.target.files)}
          // Cobre a área inteira, invisível: o clique em qualquer ponto abre a
          // janela de arquivos. title vazio tira a dica "nenhum arquivo" do
          // navegador, que viria no idioma dele e não no do site.
          title=""
          className={cn(
            "absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed",
            // cobre a área: a folga de rolagem vale para ela
            fieldScrollMargin,
          )}
        />
      </div>
      {description ? (
        <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>
      ) : null}
      {shownError ? (
        <FieldError id={ids.errorId} live={errorLive}>
          {shownError}
        </FieldError>
      ) : null}
      {/* Sempre na página (vazia no começo): o leitor de tela só anuncia
          mudanças numa região que já existia */}
      <p role="status" aria-live="polite" className="sr-only">
        {status.text ? <span key={status.key}>{status.text}</span> : null}
      </p>
      {files.length ? (
        <ul className="space-y-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}`}
              className="border-soft flex items-center gap-3 rounded-md border bg-surface py-1 pr-1 pl-4"
            >
              <Icon icon={FileText} size="sm" className="text-fg-mid" />
              <span className="min-w-0 flex-1 py-2">
                {/* nome longo quebra em vez de ser cortado */}
                <span className="block text-body-md wrap-break-word text-fg-strong">
                  {file.name}
                </span>
                <span className="block text-caption text-fg-mid tabular-nums">
                  {formatFileSize(file.size, locale)}
                </span>
              </span>
              <button
                type="button"
                onClick={() => remove(index)}
                disabled={disabled}
                aria-label={fill(removeLabel, file.name)}
                className={buttonVariants({ variant: "ghost", size: "icon" })}
              >
                <Icon name="close" size="sm" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
