import { act, fireEvent, render, screen } from "@testing-library/react";
import { House, Search, User } from "lucide-react";
import type { ReactElement } from "react";
import { ptBR } from "react-day-picker/locale";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { componentNames } from "../components-list";
import {
  Alert,
  AppBar,
  Autocomplete,
  Avatar,
  Backdrop,
  BackLink,
  Badge,
  BottomNavigation,
  Breadcrumb,
  Button,
  Calendar,
  Card,
  Carousel,
  Chapter,
  Checkbox,
  CheckboxGroup,
  CodeField,
  ColorField,
  Container,
  DeviceFrame,
  Dialog,
  DialogContent,
  DialogTrigger,
  Disclosure,
  Drawer,
  DrawerContent,
  DrawerTrigger,
  Eyebrow,
  FileUpload,
  Header,
  Heading,
  Icon,
  InfoTip,
  Input,
  Kbd,
  Marquee,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  ModeToggle,
  NumberField,
  Pagination,
  PasswordField,
  PauseButton,
  Progress,
  RadioGroup,
  Rating,
  Reel,
  ReelItem,
  Section,
  Select,
  Skeleton,
  SkipLink,
  Slider,
  Spinner,
  Stepper,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsPanel,
  Text,
  Textarea,
  TextField,
  TextLink,
  ToastProvider,
  ToggleButton,
  ToggleChip,
  Tooltip,
} from "../index";
import { audit } from "./audit";

/**
 * AUDITORIA AUTOMÁTICA DE TODOS OS COMPONENTES (AccessLint, WCAG 2.2 A e AA).
 * Um exemplo de cada componente da lista (components-list.ts), como quem usa
 * escreveria, desenhado na tela simulada e auditado. O tipo do objeto exige
 * um exemplo para cada nome: componente novo sem exemplo aqui não compila, e
 * o primeiro teste confere a mesma coisa em tempo de execução.
 *
 * Antes desta lista, só 7 componentes passavam pela auditoria nos testes
 * (auditoria de 2026-12-01). Os que abrem por cima (janela, menu, dica, aviso)
 * têm também o teste aberto, com teclado, em a11y.test.tsx.
 */

// o jsdom não tem os observadores, a rolagem por código, o relógio das
// animações nem as preferências do navegador
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", NoopObserver);
  vi.stubGlobal("IntersectionObserver", NoopObserver);
  Element.prototype.scrollTo = () => {};
  Object.defineProperty(document, "timeline", { value: { currentTime: 0 }, configurable: true });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => vi.unstubAllGlobals());

type ComponentName = (typeof componentNames)[number];

const examples: Record<ComponentName, () => ReactElement> = {
  Alert: () => (
    <Alert tone="success" title="Pedido enviado">
      Vamos responder em até dois dias.
    </Alert>
  ),
  Autocomplete: () => (
    <Autocomplete label="Raça" options={["Vira-lata", "Poodle"]} emptyText="Nada encontrado." />
  ),
  AppBar: () => (
    <AppBar
      title="Pix"
      navigation={
        <Button iconOnly variant="ghost" aria-label="Voltar">
          <Icon name="arrow-left" />
        </Button>
      }
    />
  ),
  Avatar: () => <Avatar name="Marina Souza" />,
  BackLink: () => <BackLink href="/projetos">Todos os projetos</BackLink>,
  Backdrop: () => <Backdrop />,
  Badge: () => <Badge>Novo</Badge>,
  Breadcrumb: () => (
    <Breadcrumb
      label="Você está aqui"
      items={[
        { label: "Início", href: "/" },
        { label: "Pets", href: "/pets" },
      ]}
    />
  ),
  Button: () => <Button>Enviar</Button>,
  Calendar: () => (
    <Calendar
      label="Dia da visita"
      navLabel="Trocar o mês da visita"
      locale={ptBR}
      defaultMonth={new Date(2026, 10, 1)}
    />
  ),
  Card: () => <Card>Conteúdo do cartão</Card>,
  Carousel: () => (
    <Carousel
      label="Depoimentos"
      roleDescription="carrossel"
      slideRoleDescription="slide"
      slideLabel="{n} de {total}"
      previousLabel="Depoimento anterior"
      nextLabel="Próximo depoimento"
      dotLabel="Ir para o depoimento {n}"
    >
      <p>Primeiro</p>
      <p>Segundo</p>
    </Carousel>
  ),
  Chapter: () => <Chapter id="metodo" title="Como eu trabalho" lead="Do rascunho à tela." />,
  Checkbox: () => <Checkbox label="Aceito receber novidades" description="Uma vez por mês." />,
  CheckboxGroup: () => (
    <CheckboxGroup label="Porte" description="Pode marcar mais de um." error="Escolha um porte.">
      <Checkbox name="porte" value="pequeno" label="Pequeno" />
      <Checkbox name="porte" value="grande" label="Grande" indeterminate />
    </CheckboxGroup>
  ),
  CodeField: () => <CodeField label="Código do SMS" length={6} value="" onValueChange={() => {}} />,
  ColorField: () => <ColorField locale="pt-BR" label="Cor da marca" defaultValue="#7C3AED" />,
  Container: () => <Container>Conteúdo</Container>,
  DeviceFrame: () => (
    <DeviceFrame>
      <p>Tela do app</p>
    </DeviceFrame>
  ),
  Dialog: () => (
    <Dialog>
      <DialogTrigger render={<Button>Abrir janela</Button>} />
      <DialogContent title="Excluir projeto" closeLabel="Fechar">
        Essa ação não pode ser desfeita.
      </DialogContent>
    </Dialog>
  ),
  Disclosure: () => <Disclosure summary="Quanto custa adotar?">Nada.</Disclosure>,
  Drawer: () => (
    <Drawer>
      <DrawerTrigger render={<Button />}>Filtros</DrawerTrigger>
      <DrawerContent title="Filtrar pets" closeLabel="Fechar">
        Filtros
      </DrawerContent>
    </Drawer>
  ),
  Eyebrow: () => <Eyebrow>Estudo de caso</Eyebrow>,
  FileUpload: () => (
    <FileUpload
      label="Documentos"
      description="Só PDF."
      accept=".pdf"
      buttonText="Escolher arquivos"
      dropText="ou arraste os arquivos para cá"
      removeLabel="Remover {name}"
      listText="Arquivos na lista: {count}."
      removedText="{name} saiu da lista."
      typeErrorText="{name} não é PDF."
      sizeErrorText="{name} é grande demais."
    />
  ),
  BottomNavigation: () => (
    <BottomNavigation
      aria-label="Navegação do app"
      items={[
        { label: "Início", icon: House, href: "/", current: true },
        { label: "Buscar", icon: Search, href: "/buscar" },
        { label: "Perfil", icon: User, onClick: () => {} },
      ]}
    />
  ),
  Header: () => (
    <Header
      logo={<a href="/">Minha marca</a>}
      navLabel="Menu principal"
      links={[
        { href: "/", label: "Início", current: true },
        { href: "/sobre", label: "Sobre" },
      ]}
      actions={<ModeToggle label="Modo escuro" />}
      menuLabel="Menu"
      closeLabel="Fechar o menu"
    />
  ),
  Heading: () => <Heading as="h1">Projetos</Heading>,
  Kbd: () => (
    <p>
      Aperte <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> ou <Kbd label="seta para cima">↑</Kbd>.
    </p>
  ),
  Icon: () => <Icon name="check" />,
  InfoTip: () => <InfoTip label="Sobre o CPF">Usamos o CPF só para emitir a nota.</InfoTip>,
  Input: () => (
    <>
      <label htmlFor="busca">Buscar</label>
      <Input id="busca" />
    </>
  ),
  Marquee: () => (
    <Marquee items={["Design", "Pesquisa"]} label="Especialidades" pauseLabel="Pausar a faixa" />
  ),
  Menu: () => (
    <Menu>
      <MenuTrigger render={<Button variant="secondary">Opções</Button>} />
      <MenuContent>
        <MenuItem>Editar</MenuItem>
      </MenuContent>
    </Menu>
  ),
  ModeToggle: () => <ModeToggle label="Modo escuro" />,
  NumberField: () => (
    <NumberField
      label="Pessoas"
      min={1}
      max={10}
      locale="pt-BR"
      decrementLabel="Menos uma pessoa"
      incrementLabel="Mais uma pessoa"
      roleDescription="campo de número"
      defaultValue={2}
    />
  ),
  Pagination: () => (
    <Pagination
      label="Páginas da lista"
      previousLabel="Anterior"
      nextLabel="Próxima"
      pageLabel="Página {page}"
      page={2}
      pageCount={5}
      onPageChange={() => {}}
    />
  ),
  PasswordField: () => (
    <PasswordField
      label="Senha"
      toggleLabel="Mostrar a senha"
      description="Use 8 letras ou mais."
    />
  ),
  PauseButton: () => <PauseButton pauseLabel="Pausar" playLabel="Continuar" />,
  Progress: () => <Progress label="Enviando documentos" value={60} locale="pt-BR" />,
  RadioGroup: () => (
    <RadioGroup
      label="Contato"
      options={[
        { value: "email", label: "E-mail" },
        { value: "tel", label: "Telefone" },
      ]}
    />
  ),
  Rating: () => <Rating value={4.5} label="Nota 4,5 de 5" />,
  Reel: () => (
    <Reel
      label="Telas do AdotaPet"
      previousLabel="Tela anterior"
      nextLabel="Próxima tela"
      pauseLabel="Pausar"
      playLabel="Continuar"
    >
      <ReelItem>Lista de pets</ReelItem>
      <ReelItem label="Formulário de adoção">
        <span>cena</span>
      </ReelItem>
    </Reel>
  ),
  Section: () => (
    <Section aria-labelledby="secao">
      <h2 id="secao">Contato</h2>
    </Section>
  ),
  Select: () => (
    <Select
      label="Porte"
      options={[
        { value: "p", label: "Pequeno" },
        { value: "g", label: "Grande" },
      ]}
    />
  ),
  Skeleton: () => <Skeleton shape="block" />,
  SkipLink: () => <SkipLink href="#conteudo">Pular para o conteúdo</SkipLink>,
  Slider: () => (
    <Slider defaultValue={30} max={60} thumbLabels="Tempo" valueText={(n) => `${n} anos`} />
  ),
  Spinner: () => <Spinner label="Carregando projetos" />,
  Stepper: () => (
    <Stepper
      label="Etapas do pedido"
      completeLabel="concluído"
      current={1}
      steps={[{ label: "Dados" }, { label: "Sua casa" }, { label: "Confirmação" }]}
    />
  ),
  Switch: () => <Switch label="Animações" defaultChecked />,
  Table: () => (
    <Table caption="Pedidos de adoção">
      <TableHeader>
        <TableRow>
          <TableHead sort="ascending" onSort={() => {}}>
            Pet
          </TableHead>
          <TableHead numeric>Idade</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Thor</TableCell>
          <TableCell numeric>3</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
  Tabs: () => (
    <Tabs defaultValue="uso">
      <TabsList aria-label="Seções">
        <Tab value="uso">Uso</Tab>
        <Tab value="codigo">Código</Tab>
      </TabsList>
      <TabsPanel value="uso">Como usar</TabsPanel>
      <TabsPanel value="codigo">O código</TabsPanel>
    </Tabs>
  ),
  Text: () => <Text>Um parágrafo de texto.</Text>,
  TextField: () => <TextField label="Nome" description="Como no documento." error="Preencha." />,
  TextLink: () => <TextLink href="/sobre">Sobre mim</TextLink>,
  Textarea: () => (
    <>
      <label htmlFor="mensagem">Mensagem</label>
      <Textarea id="mensagem" />
    </>
  ),
  ToastProvider: () => (
    <ToastProvider closeLabel="Fechar aviso" regionLabel="Avisos">
      <p>Página</p>
    </ToastProvider>
  ),
  ToggleButton: () => (
    <ToggleButton iconOnly fillIcon aria-label="Favoritar" defaultPressed>
      <Icon name="heart" />
    </ToggleButton>
  ),
  ToggleChip: () => <ToggleChip pressed>Cães</ToggleChip>,
  Tooltip: () => (
    <Tooltip content="Copiar o link">
      <Button aria-label="Copiar o link">c</Button>
    </Tooltip>
  ),
};

describe("Auditoria de todos os componentes", () => {
  it("cada componente da lista tem um exemplo auditado", async () => {
    const { componentNames: names } = await import("../components-list");
    expect(Object.keys(examples).toSorted()).toEqual([...names].toSorted());
  });

  it.each(Object.entries(examples))("%s passa no AccessLint", (_name, Example) => {
    render(<Example />);
    expect(audit()).toEqual([]);
  });
});

/*
 * ABERTO E DESATIVADO (receita R-026, auditoria de 2026-12-09). A lista acima
 * audita cada componente fechado e ativo. As listas do Select e do
 * Autocomplete abrem num portal, no fim do body, fora do componente: a
 * auditoria olha o documento inteiro com a lista aberta. E o desativado não
 * pode levar junto o nome do campo nem a ligação com o rótulo e a ajuda. A
 * ideia vem do Carbon (Dropdown auditado aberto) e do Primer (SelectPanel
 * aberto); nenhum código copiado.
 */
async function typeInto(field: HTMLElement, value: string) {
  await act(async () => {
    fireEvent.input(field, { target: { value }, inputType: "insertText" });
  });
}

const breeds = ["Vira-lata", "Poodle"];

describe("Auditoria com a lista aberta", () => {
  it("Select com a lista aberta passa no AccessLint", async () => {
    render(examples.Select());
    fireEvent.click(screen.getByRole("combobox", { name: /Porte/ }));
    expect(await screen.findByRole("option", { name: "Pequeno" })).toBeInTheDocument();
    expect(audit()).toEqual([]);
  });

  it("Autocomplete com sugestões passa no AccessLint", async () => {
    render(examples.Autocomplete());
    await typeInto(screen.getByRole("combobox", { name: "Raça" }), "p");
    expect(await screen.findByRole("option", { name: "Poodle" })).toBeInTheDocument();
    expect(audit()).toEqual([]);
  });

  it("Autocomplete sem resultado (com o texto de nada encontrado) passa no AccessLint", async () => {
    render(examples.Autocomplete());
    await typeInto(screen.getByRole("combobox", { name: "Raça" }), "xyz");
    expect(await screen.findByText("Nada encontrado.")).toBeInTheDocument();
    expect(audit()).toEqual([]);
  });

  // A auditoria desconsidera a cobrança da ARIA 1.1 só quando o combobox
  // aponta para uma lista de verdade (ver audit.ts). Sem lista, ela reprova.
  it("combobox aberto sem lista ligada continua reprovado", () => {
    render(
      <>
        <button type="button" role="combobox" aria-expanded="true" aria-controls="sem-lista">
          Porte
        </button>
        <div id="sem-lista">Pequeno</div>
      </>,
    );
    expect(audit()).toEqual(
      expect.arrayContaining([expect.stringMatching(/^adaptable\/aria-required-children: /)]),
    );
  });
});

/** Um exemplo desativado de cada componente que aceita `disabled`. */
const disabledExamples: Record<string, () => ReactElement> = {
  Autocomplete: () => (
    <Autocomplete label="Raça" options={breeds} emptyText="Nada encontrado." disabled />
  ),
  Button: () => <Button disabled>Enviar</Button>,
  Calendar: () => (
    <Calendar
      label="Dia da visita"
      navLabel="Trocar o mês da visita"
      locale={ptBR}
      defaultMonth={new Date(2026, 10, 1)}
      disabled={{ before: new Date(2026, 10, 10) }}
    />
  ),
  Checkbox: () => (
    <Checkbox label="Aceito receber novidades" description="Uma vez por mês." disabled />
  ),
  CheckboxGroup: () => (
    <CheckboxGroup label="Porte" description="Pode marcar mais de um." disabled>
      <Checkbox name="porte" value="pequeno" label="Pequeno" />
      <Checkbox name="porte" value="grande" label="Grande" />
    </CheckboxGroup>
  ),
  CodeField: () => (
    <CodeField label="Código do SMS" length={6} value="12" onValueChange={() => {}} disabled />
  ),
  ColorField: () => (
    <ColorField locale="pt-BR" label="Cor da marca" defaultValue="#7C3AED" disabled />
  ),
  FileUpload: () => (
    <FileUpload
      label="Documentos"
      description="Só PDF."
      accept=".pdf"
      buttonText="Escolher arquivos"
      dropText="ou arraste os arquivos para cá"
      removeLabel="Remover {name}"
      listText="Arquivos na lista: {count}."
      removedText="{name} saiu da lista."
      typeErrorText="{name} não é PDF."
      sizeErrorText="{name} é grande demais."
      disabled
    />
  ),
  Input: () => (
    <>
      <label htmlFor="busca-off">Buscar</label>
      <Input id="busca-off" disabled />
    </>
  ),
  NumberField: () => (
    <NumberField
      label="Pessoas"
      min={1}
      max={10}
      locale="pt-BR"
      decrementLabel="Menos uma pessoa"
      incrementLabel="Mais uma pessoa"
      roleDescription="campo de número"
      defaultValue={2}
      disabled
    />
  ),
  // na primeira página, o botão de voltar fica desativado
  Pagination: () => (
    <Pagination
      label="Páginas da lista"
      previousLabel="Anterior"
      nextLabel="Próxima"
      pageLabel="Página {page}"
      page={1}
      pageCount={5}
      onPageChange={() => {}}
    />
  ),
  RadioGroup: () => (
    <RadioGroup
      label="Contato"
      disabled
      options={[
        { value: "email", label: "E-mail" },
        { value: "tel", label: "Telefone" },
      ]}
    />
  ),
  Select: () => (
    <Select
      label="Porte"
      disabled
      options={[
        { value: "p", label: "Pequeno" },
        { value: "g", label: "Grande" },
      ]}
    />
  ),
  Slider: () => (
    <Slider
      defaultValue={30}
      max={60}
      thumbLabels="Tempo"
      valueText={(n) => `${n} anos`}
      disabled
    />
  ),
  Switch: () => <Switch label="Animações" defaultChecked disabled />,
  TextField: () => <TextField label="Nome" description="Como no documento." disabled />,
  Textarea: () => (
    <>
      <label htmlFor="mensagem-off">Mensagem</label>
      <Textarea id="mensagem-off" disabled />
    </>
  ),
  PasswordField: () => <PasswordField label="Senha" toggleLabel="Mostrar a senha" disabled />,
  ToggleButton: () => (
    <ToggleButton defaultPressed disabled>
      Negrito
    </ToggleButton>
  ),
  ToggleChip: () => (
    <ToggleChip pressed disabled>
      Cães
    </ToggleChip>
  ),
};

describe("Auditoria dos componentes desativados", () => {
  it.each(Object.entries(disabledExamples))(
    "%s desativado passa no AccessLint",
    (_name, Example) => {
      render(<Example />);
      expect(audit()).toEqual([]);
    },
  );
});
