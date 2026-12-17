# Hyperion

Ready-made components for React projects with Tailwind CSS. They were born for
Franklin Alves's portfolio and work in any project.

[![npm version](https://img.shields.io/npm/v/hyperion-ds?label=npm&color=552fca)](https://www.npmjs.com/package/hyperion-ds)
[![MIT license](https://img.shields.io/badge/license-MIT-552fca)](./LICENSE)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2-AA-552fca)](./A11Y.en.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/luuuster/hyperion-ds/main/media/marcas-dark-en.png">
  <img alt="The same sign-up card four times, with an email field, a switch, buttons, a success notice and a progress bar. Each copy wears a different brand, with Portfolio in violet, Travel in magenta, Pet in coral and Finance in green." src="https://raw.githubusercontent.com/luuuster/hyperion-ds/main/media/marcas-light-en.png">
</picture>

The same card in the four brands that come ready. Components use the color's
role, like "the main button's color", and never the color itself. That is why
the same base switches brands without any component being rebuilt.

**[See the documentation](https://franklindesigner.com/en/design-system)**,
with every component working and its code right beside it.

_Versão em português: [README.md](./README.md)._

## What's inside

- **60 components**, from button and form field to dialog, menu, tabs and
  calendar.
- **4 ready-made brands**, Portfolio, Travel, Pet and Finance, each with light
  and dark mode.
- **Your own brand**, built from up to three colors on the
  [Create your brand](https://franklindesigner.com/en/design-system/tokens/create-brand)
  page.
- **Accessibility**, with everything at level AA of WCAG 2.2, the
  international standard for web accessibility. For text, the goal is AAA,
  the standard's highest level, and the contrast of every color is measured
  on every change.
- **Optional motion**, with reveals on scroll and smooth scrolling, which stop
  for anyone who asked their system for less motion.
- **Figma variables**, with the system's colors and sizes to import, in the
  `figma/` folder. The walkthrough is in
  [figma/README.en.md](./figma/README.en.md), and the import hasn't been
  tested in a real Figma file yet.

## Get started in three steps

It works in any project with React 19 and Tailwind CSS 4 (4.1 or later), like
a new Next.js app created with Tailwind. A new Vite app comes without
Tailwind, so install it first, as the "In Vite" topic in the Full guide
shows.

**1. Install Hyperion.** In the terminal, inside the project folder, run the
command below. It also installs `lucide-react`, where the icons come from.

```
npm install hyperion-ds lucide-react
```

**2. Hook up the styles.** In a new project, replace everything in your main
CSS file (in Next.js, `app/globals.css`) with these three lines, in this
order. In a project that already has styles, add only the two Hyperion lines,
right after `@import "tailwindcss";`. The third line is the Portfolio brand,
which applies when you don't pick another one.

```css
@import "tailwindcss";
@import "hyperion-ds/styles.css";
@import "hyperion-ds/themes/portfolio.css";
```

**3. Use the components.** Import them by name and put them on the page. In
a new Next project, replace all of `app/page.tsx` with this:

```tsx
import { Button } from "hyperion-ds";

export default function Home() {
  return <Button>Get started</Button>;
}
```

Run `npm run dev` and open the address the terminal shows (in Next,
http://localhost:3000). The button shows up in the brand's color. If it shows
up without color, check step 2. The Tailwind line has to come before the other
two.

Fonts, dark mode and the Vite walkthrough are in the full guide, right below,
and on the docs
[Installation](https://franklindesigner.com/en/design-system/start/installation)
page.

## Accessibility

The components already handle the keyboard, the visible focus, contrast and
what the screen reader announces. A screen reader is the program that reads
the screen aloud for people who can't see it. What stays with whoever builds
the screen is in [A11Y.en.md](./A11Y.en.md), with a list to check before you
hand anything over.

**The names a screen reader reads.** A control with no text on screen, like
the button that closes a dialog, needs a name. Hyperion doesn't pick that text
for you, because it has to be in your site's language. These are the
required names that come up most:

| Component          | What to pass                        | Example                                                 |
| ------------------ | ----------------------------------- | ------------------------------------------------------- |
| `ToastProvider`    | `closeLabel` and `regionLabel`      | `closeLabel="Close notice" regionLabel="Notifications"` |
| `DialogContent`    | `title` and `closeLabel`            | `title="Delete the account?" closeLabel="Close"`        |
| `InfoTip`          | `label`                             | `label="Why do we ask for your ID?"`                    |
| `TabsList`         | `aria-label` (or `aria-labelledby`) | `aria-label="Profile sections"`                         |
| `Autocomplete`     | `emptyText`                         | `emptyText="Nothing found."`                            |
| `Stepper`          | `label` and `completeLabel`         | `label="Order steps" completeLabel="complete"`          |
| Icon-only `Button` | `aria-label`                        | `aria-label="Copy the link"`                            |

Other components ask for names too, like `DrawerContent`, `Calendar`,
`Header` and `PasswordField`, and each one's page, in the docs, shows which.
TypeScript (JavaScript with types, which checks the code as you write) warns
you when a name is missing, except on the icon-only button. There, you're the
one who checks.

**The button that opens a menu or a dialog.** `MenuTrigger`, `DialogTrigger`
and `DrawerTrigger` are already buttons, but without Hyperion's look. Pass
`Button` through `render` and keep the text inside:

```tsx
<MenuTrigger render={<Button variant="secondary" />}>Options</MenuTrigger>
<DialogTrigger render={<Button />}>Delete account</DialogTrigger>
```

Without `render`, the button works but comes out bare, with no color, no
border and no 44 px touch area.

<details>
<summary><strong>Three more things to watch, with the icon-only button, "Skip to content" and a section's mode</strong></summary>

**The icon-only button.** A `Tooltip` around the button doesn't name it (on a
phone, the tip doesn't even show up). The button still needs its
`aria-label`:

```tsx
import { Button, Icon, Tooltip } from "hyperion-ds";

export function CopyLink() {
  return (
    <Tooltip content="Copy the link">
      <Button iconOnly variant="ghost" aria-label="Copy the link">
        <Icon name="copy" />
      </Button>
    </Tooltip>
  );
}
```

**The "Skip to content" link.** Keyboard users go through the whole menu on
every page. `SkipLink`, placed at the very start of `body`, is the first stop
for Tab and jumps straight to the main content. It only shows up when it gets
focus. In `app/layout.tsx`, import `SkipLink`, put it as the first thing
inside `<body>` and give the main content the `id` the link points to:

<!-- biome-ignore format: a piece of the layout's return, with no semicolon -->

```tsx
import { SkipLink } from "hyperion-ds";

<body>
  <SkipLink href="#content">Skip to content</SkipLink>
  {/* the header and menu you already have */}
  <main id="content">{children}</main>
</body>
```

If `<main>` lives in the page (`app/page.tsx`), as in a new Next project, the
`id="content"` goes on it, and the layout doesn't get a second `<main>`.

**Theme and mode go together.** Each brand's contrast was measured for the
`data-theme` and `data-mode` pair. A section with its own mode takes both
attributes. With `data-mode` alone, the brand colors stay those of the outer
mode, and text can lose the right contrast.

</details>

## Full guide

To go beyond the three steps, click a topic to open it.

<details>
<summary><strong>What your project needs</strong></summary>

Node.js 20 or newer, React 19 and Tailwind CSS 4 (4.1 or later). It works with Next.js,
Vite or any React project with Tailwind. The package ships ready to use, with
the JavaScript and the TypeScript types, and a new project doesn't need to
change anything in the compiler. Coming from 0.4? You can remove Next's
`transpilePackages` and `tsconfig.json`'s `allowImportingTsExtensions`, which
are no longer needed since 0.5.0.

The package is ESM only, the JavaScript module format that uses `import` and
`export`. There is no copy in the older format, the one with `require`. Your
app doesn't need `"type": "module"` in `package.json`, because the one reading
the package is Next or Vite, and both understand ESM.

In `tsconfig.json`, `moduleResolution` (the rule TypeScript uses to find a
package) must be `"bundler"` or `"nodenext"`. New Next and Vite projects
already come with `"bundler"`. In an older project:

- with `"node"` (or `"node10"`), TypeScript 5 doesn't find the types and shows
  `Cannot find module 'hyperion-ds' or its corresponding type declarations`
  (error TS2307), and TypeScript 7 no longer accepts that option at all (error
  TS5108);
- with `"node16"`, in an app without `"type": "module"`, it shows error
  TS1479, which says the file is CommonJS (the `require` format) and can't
  import an ECMAScript module.

In both cases, switch to `"bundler"` (in a Next or Vite project) or to
`"nodenext"`.

</details>

<details>
<summary><strong>Picking the brand and dark mode</strong></summary>

Import only the brands you will use, one line each, after the first two lines
of step 2. The ready-made brands are `themes/portfolio.css`, `viagens.css`
(Travel), `pet.css` and `financas.css` (Finance). The old `themes/projects.css`, with the last three together,
still works, but goes away in 1.0. With your own brand, replace the theme
lines with the CSS that the "Create your brand" generator builds (for example,
`@import "./my-brand.css";`).

The theme and the mode go on the `html` tag, in `app/layout.tsx`. With
nothing set, the mode is light and the theme is `portfolio`. The other
ready-made brands are `viagens` (Travel), `pet` and `financas` (Finance). With your own brand,
use the id the generator shows. A section can have another brand or another
mode, and a section with its own mode also takes `data-theme`:

<!-- biome-ignore format: a piece of the layout's return, with no semicolon -->

```tsx
import { TextWrap } from "hyperion-ds";

// in the existing app/layout.tsx, add data-theme and data-mode to the
// html tag and TextWrap to the body, and set lang to the site's language
// (Next creates lang="en"); the rest stays as Next created it
<html
  lang="en"
  data-theme="portfolio"
  data-mode="light"
  className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
>
  <body className="min-h-full flex flex-col">
    <TextWrap />
    {children}
  </body>
</html>
```

`<TextWrap />` is optional. It keeps a paragraph from ending with one or two
lonely words.

**Dark mode the person picks.** For the mode button (`ModeToggle`) to remember
the choice, and for the page not to flash light before turning dark, put
`modeScript` in the `<head>` and `suppressHydrationWarning` on the `html` tag.
The script sets `data-mode` before React:

<!-- biome-ignore format: a piece of the layout's return, with no semicolon -->

```tsx
import { ModeToggle, modeScript } from "hyperion-ds";

<html lang="en" data-theme="portfolio" data-mode="light" suppressHydrationWarning>
  <head>
    <script dangerouslySetInnerHTML={{ __html: modeScript }} />
  </head>
  <body>
    <ModeToggle label="Dark mode" />
    {children}
  </body>
</html>
```

The choice is kept in the browser under the `hyperion-mode` key
(`modeStorageKey`). With nothing saved, the system mode wins.
`preferredMode()` tells which mode applies right now.

</details>

<details>
<summary><strong>Hooking up the fonts</strong></summary>

Hyperion doesn't load fonts on its own. Point the font tokens (the CSS
variables that hold the font for each role) to the fonts the app already
loads (in Next, with `next/font`). At the end of `app/globals.css`:

```css
:root {
  --ds-font-display: var(--font-geist-sans), sans-serif;
  --ds-font-body: var(--font-geist-sans), sans-serif;
  --ds-font-mono: var(--font-geist-mono), monospace;
}
```

If your brand came out of "Create your brand" with fonts picked, keep only the
`--ds-font-mono` line here. The other two would override the brand's fonts.

The `pet` theme has its own fonts, Poppins for headings and Figtree for text.
Going to use that theme? Load both too. In Next, `next/font` creates the
`--font-pet-display` and `--font-pet-body` variables the theme looks for.
Poppins needs a list of weights because it is not a variable font (the kind
that carries every weight in one file). Without them, the theme falls back to
the system font.

```tsx
// app/layout.tsx
import { Figtree, Poppins } from "next/font/google";

const petDisplay = Poppins({
  variable: "--font-pet-display",
  weight: ["600", "700"],
  subsets: ["latin"],
});
const petBody = Figtree({ variable: "--font-pet-body", subsets: ["latin"] });
// on the html tag, next to the variables already in className:
// className={`${petDisplay.variable} ${petBody.variable}`}
```

Inside a section with `data-theme="pet"`, the pet fonts override the `:root`
ones above. With `data-theme="pet"` on the `html` tag, it is the other way
around. Your `:root` and the pet theme are equally strong in CSS, and the one
that comes last wins, which is your `:root`. In that case, keep only the
`--ds-font-mono` line in `:root`. If the site switches themes, write the
other two lines in `:root:not([data-theme="pet"])`.

</details>

<details>
<summary><strong>Motion</strong></summary>

The motion module (`hyperion-ds/motion`) does the reveals on scroll, the
smooth scrolling and the cursor effects, and has the momentum math of a
drag (`createVelocityTracker` and `projectMomentum`). It uses GSAP and
Lenis, which you
install separately:

```
npm install gsap @gsap/react lenis
```

Put `<Motion />` once, at the end of each page, and use the `motion-*`
classes on blocks (`motion-reveal`, `motion-stagger`, `motion-text`…).
Everything follows the system's "reduce motion" setting, and without
JavaScript everything shows up ready:

```tsx
import { Motion } from "hyperion-ds/motion";

<section className="motion-reveal">…</section>
<Motion />
```

</details>

<details>
<summary><strong>Text in other languages</strong></summary>

Some components write text on their own (numbers, file sizes, months, names
for screen readers) and come out in English when you don't set the language.
For another language, pass `locale`. Brazilian Portuguese, for example:

- `locale="pt-BR"`, a string, on `ColorField`, `Progress` and `FileUpload`.
  On `NumberField` it is required. `ColorField` only has Portuguese and
  English text, and any other value stays in English. For another language,
  pass its text in `texts` (the type is `ColorFieldTexts`).
- `locale={ptBR}`, an object from `hyperion-ds/locale`, on `Calendar`. In
  Next, that `Calendar` goes in a file with `"use client"` on the first line,
  the mark of a file that also runs in the browser. `ptBR` carries functions, and a server page can't pass functions to a
  browser component (the build stops with "Functions cannot be passed
  directly to Client Components").

A ready file, `app/form.tsx`. On the page, import it with
`import { Form } from "./form";` and use `<Form />`:

```tsx
"use client";

import { Calendar, ColorField, NumberField } from "hyperion-ds";
import { ptBR } from "hyperion-ds/locale";
import { useState } from "react";

export function Form() {
  const [day, setDay] = useState<Date>();
  return (
    <form className="space-y-6">
      <ColorField label="Cor da marca" locale="pt-BR" />
      <NumberField
        label="Pessoas"
        min={1}
        max={10}
        defaultValue={2}
        locale="pt-BR"
        decrementLabel="Menos uma pessoa"
        incrementLabel="Mais uma pessoa"
        roleDescription="campo de número"
      />
      <Calendar
        label="Dia da visita"
        navLabel="Trocar o mês da visita"
        locale={ptBR}
        selected={day}
        onSelect={setDay}
      />
    </form>
  );
}
```

The `useState` keeps the chosen day at hand for the rest of the screen. In a
form that only sends the date, `Calendar` keeps the day on its own, like the
other fields. Swap `selected` and `onSelect` for a `name`, and the date goes
with the submission as 2026-12-24.

English is the default on purpose, and fixed. That way the server and the
browser write the same text, whatever the browser's language.

`Calendar` draws the month only in the browser, because the month depends on
today's date. The HTML from the server has the calendar's name and a space
the size of the month, so it needs no `<Suspense>` around it, even with Next
16's Cache Components. Cache Components is a Next 16 option
(`cacheComponents: true` in `next.config.ts`) that builds the page ahead of
time, at build, and asks for a `<Suspense>` around whatever changes on each
visit, like today's date. That covers `Calendar`, not your code. If your code
also reads today's date (as in `disabled={{ before: new Date() }}`), read the
date in a `useEffect`, which only runs in the browser, or keep the
`<Suspense>` around it. In the `Form` above, the `useEffect` takes two lines
right after the day's `useState`, plus `disabled` on `Calendar`:

```tsx
// in the react import, bring useEffect too:
// import { useEffect, useState } from "react";
const [today, setToday] = useState<Date>();
useEffect(() => setToday(new Date()), []);

// on Calendar, next to the other props:
disabled={today ? { before: today } : undefined}
```

While `today` is empty, no day is disabled. The `useEffect` fills in the date
right after the page shows up in the browser.

</details>

<details>
<summary><strong>Downloading a component only when it shows up</strong></summary>

That is called lazy loading. The browser only downloads the code for a part
of the page when that part is about to show up, like a menu that appears
after a click. In Next, `next/dynamic` does that.

Import from the component's own file, like `hyperion-ds/components/menu`. The
path uses the file name in `src/components`, and one file may bring several
components. `TextField`, `Checkbox` and `Switch` come from
`hyperion-ds/components/field`, and `Heading` and `Text`, from
`hyperion-ds/components/typography`.

These files export each component by name (`Menu`, `MenuTrigger`,
`MenuContent`, `MenuItem`) and have no `export default`. `export default` is a
file's main export, the one you import without curly braces, and it is what
`next/dynamic` looks for. So a bare
`dynamic(() => import("hyperion-ds/components/menu"))` doesn't work. Use three
files of your own, all with `"use client"` at the top. `"use client"` tells
Next the file also runs in the browser, where clicks and state exist. In the
first one, build the menu:

```tsx
// app/dynamic-menu.tsx
"use client";

import { Button } from "hyperion-ds/components/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "hyperion-ds/components/menu";

export function DynamicMenu() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="secondary" />}>Options</MenuTrigger>
      <MenuContent>
        <MenuItem>Edit</MenuItem>
        <MenuItem>Duplicate</MenuItem>
      </MenuContent>
    </Menu>
  );
}
```

In the second, load the first one by the component's name. Next's lazy
loading guide warns that, in a server page, `dynamic()` doesn't split the code
on its own, so it goes in a file with `"use client"`:

```tsx
// app/lazy-menu.tsx
"use client";

import dynamic from "next/dynamic";

export const LazyMenu = dynamic(() => import("./dynamic-menu").then((m) => m.DynamicMenu));
```

In the third, the button that asks for the menu. The `useState` keeps whether
it was asked for, and `LazyMenu` only enters the screen after the click:

```tsx
// app/more-actions.tsx
"use client";

import { Button } from "hyperion-ds/components/button";
import { useState } from "react";
import { LazyMenu } from "./lazy-menu";

export function MoreActions() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex gap-2">
      <Button variant="ghost" onClick={() => setOpen(true)}>
        More actions
      </Button>
      {open && <LazyMenu />}
    </div>
  );
}
```

On the page, import the third file and use `MoreActions` where it goes. The
page stays without `"use client"`:

```tsx
// app/page.tsx
import { MoreActions } from "./more-actions";

export default function Page() {
  return (
    <main>
      <MoreActions />
    </main>
  );
}
```

The menu's code comes in a separate file, and the browser only downloads that
file after the click on "More actions". A `LazyMenu` that shows as soon as
the page opens, without the `open &&` in front, downloads with the page.

</details>

<details>
<summary><strong>In Vite</strong></summary>

1. Create the project and install Tailwind with its Vite plugin:

   ```
   npm create vite@latest hyperion-app -- --template react-ts
   cd hyperion-app
   npm install tailwindcss @tailwindcss/vite
   ```

2. Turn the plugin on in `vite.config.ts`:

   ```ts
   import tailwindcss from "@tailwindcss/vite";
   import react from "@vitejs/plugin-react";
   import { defineConfig } from "vite";

   export default defineConfig({
     plugins: [react(), tailwindcss()],
   });
   ```

3. Follow the three steps at the top with three changes. The CSS goes in
   `src/index.css`, `data-theme` and `data-mode` go on the `html` tag in
   `index.html` (see "Picking the brand and dark mode"), and the components go in `App.tsx`. On that same `html` tag,
   change the `lang="en"` that Vite creates to your site's language if it
   isn't English. It tells screen readers which language to read in.

   Using dark mode the person picks (`ModeToggle`)? In Vite, the `<head>`
   lives in `index.html`, which is plain HTML. Paste this `<script>` into it,
   before any other script. It is the same text as `modeScript`:

   ```html
   <script>(function(){var d=document.documentElement,m,o;try{m=localStorage.getItem("hyperion-mode");if(m!=="light"&&m!=="dark"){o=localStorage.getItem("mode");if(o==="light"||o==="dark")m=o}}catch(e){}if(m!=="light"&&m!=="dark"){m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}d.setAttribute("data-mode",m)})()</script>
   ```

   The `suppressHydrationWarning` from the Next example isn't needed here,
   because Vite doesn't write the page on the server.

4. Fonts. Vite has no `next/font`. Load the font with a Google Fonts `<link>`
   in `index.html` (or with Fontsource, in `main.tsx`) and put its name in the
   tokens, at the end of `src/index.css`:

   ```css
   :root {
     --ds-font-display: "Inter", sans-serif;
     --ds-font-body: "Inter", sans-serif;
     --ds-font-mono: "JetBrains Mono", monospace;
   }
   ```

   With the `pet` theme, also load Poppins (weights 600 and 700) and Figtree
   from Google Fonts. The theme already looks for both by those names. The
   care with `data-theme="pet"` on the `html` tag is the same as in "Hooking
   up the fonts".

</details>

<details>
<summary><strong>Installing from a file</strong></summary>

The same package also comes as a file, `hyperion-ds-0.11.0.tgz`, the whole
package compressed into a single file
(<https://franklindesigner.com/downloads/hyperion-ds-0.11.0.tgz>). Put the file
in the project folder and run:

```
npm install ./hyperion-ds-0.11.0.tgz lucide-react
```

The `./` at the start tells npm the package is a file in this folder. Keep
the file where it is, because `package.json` now points to it and the next
`npm install` needs it.

</details>

<details>
<summary><strong>For Hyperion maintainers</strong></summary>

Run these in the Hyperion folder, which is the root of the GitHub repository.
There, `pnpm check` runs everything at once. If you only install the package,
you don't need them.

```
pnpm test               component and token tests
pnpm test:contrast      contrast of every theme (AA floor, AAA goal)
pnpm typecheck          checks the types
pnpm tokens:build       builds the CSS and the JSON from src/tokens
pnpm tokens:check       fails if a generated file was edited by hand
pnpm icons:build        checks and builds the custom icons
pnpm create-component   scaffolds a new component
```

Where things live:

```
src/tokens/                 the single source: palettes, brands, roles, foundations,
                            component tokens, contrast and the brand generator
src/styles/tokens.css       starting fonts, layers, widths and layout sizes
                            (written by hand; the space scale and the shadows
                            live in src/tokens/foundations.ts)
src/tokens/themes/          one brand per file (a new theme goes here)
src/styles/                 the rest of the CSS, generated (primitives, semantic,
                            components, foundations, themes) and index.css, which
                            links the tokens to the Tailwind classes
src/components/             the components
src/icons/svg/              the custom icons, drawn by Lucide's rules
src/motion/                 the motion module
src/__tests__/              the automated tests
tokens.json                 every token in the W3C's open format (DTCG), with aliases
figma/                      the colors and sizes as Figma variables, to import
                            with no plugin (the steps: figma/README.en.md)
A11Y.en.md                  the accessibility rules for anyone building screens
media/                      the images in this readme
```

</details>

## What's new

What changed in each version is in [CHANGELOG.md](./CHANGELOG.md) (in
Portuguese) and on the docs
[What's new](https://franklindesigner.com/en/design-system/changelog) page.

## Found a problem?

Open a request in the GitHub
[Issues](https://github.com/luuuster/hyperion-ds/issues) tab. Tell me what
happened, in which component, and the package version (it's in your
`package.json`). No GitHub account? Use the site's
[contact section](https://franklindesigner.com/en#contato).

## License

MIT, by Franklin Alves ([LICENSE](./LICENSE) file). You can use it, change it
and include it in your own projects, personal or for clients, as long as you
keep the copyright notice.

<details>
<summary><strong>Licenses of the libraries that come with it</strong></summary>

Hyperion uses other libraries, which your project installs along with it.
Each one has its own license, which ships inside its own package:

| Library                                             | What for                   | License                                                                                                                                                  |
| --------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Lucide](https://lucide.dev) (`lucide-react`)       | the icons                  | ISC, © Lucide Icons and contributors; some drawings derive from Feather (MIT, © Cole Bemis)                                                              |
| [Base UI](https://base-ui.com) (`@base-ui/react`)   | the interactive components | MIT                                                                                                                                                      |
| [react-day-picker](https://daypicker.dev)           | the `Calendar`             | MIT                                                                                                                                                      |
| [GSAP](https://gsap.com) (`gsap` and `@gsap/react`) | the motion module          | its own free license, which **is not MIT** ([gsap.com/standard-license](https://gsap.com/standard-license)). Read the terms before using it in a product |
| [Lenis](https://lenis.darkroom.engineering)         | smooth scrolling           | MIT                                                                                                                                                      |
| `class-variance-authority`                          | component variants         | Apache 2.0                                                                                                                                               |
| `clsx` and `tailwind-merge`                         | joining classes            | MIT                                                                                                                                                      |

`lucide-react` is a peer dependency. Your project installs it next to
Hyperion, so there is a single copy, the same one Hyperion uses and the one
you import.

</details>
