# Hyperion Design System

The visual and component base of Franklin Alves's portfolio and of every
project inside it. Components use the color's role (`bg-brand-strong`, the
strong brand shade), never the color itself. That is why the same base switches brands
through the theme, without any component being rebuilt.

- React 19, Tailwind CSS 4 and Base UI in the interactive components. The
  `Calendar` uses react-day-picker.
- Four ready-made brands, each with light and dark mode, or your own brand,
  built from up to three colors (the "Create your brand" page in the docs).
- WCAG 2.2: AA floor everywhere and an AAA goal for text contrast, measured on
  every change.

The full documentation, with live examples, is at
<https://franklindesigner.com/en/design-system> (in Portuguese:
<https://franklindesigner.com/pt/design-system>).

_Versão em português: [README.md](./README.md)._

## Status

Version 0.9.0. The package is called `hyperion-ds` and is on npm
(<https://www.npmjs.com/package/hyperion-ds>). The code for each version is
open on GitHub (<https://github.com/luuuster/hyperion-ds>). The full walkthrough is on the docs
**Installation** page
(<https://franklindesigner.com/en/design-system/start/installation>).

## How to use

It needs Node.js 20, React 19 and Tailwind CSS 4.1, or newer. It works with
Next.js, Vite or any React project with Tailwind: the package ships ready to use
(JavaScript plus the TypeScript types), and a new project doesn't need to
change anything in the compiler. Since 0.5.0, Next's `transpilePackages` and `tsconfig.json`'s
`allowImportingTsExtensions` are no longer needed; you can remove both.

The package is ESM only, the JavaScript module format that uses `import` and
`export`; there is no copy in the older format, the one with `require`. Your
app doesn't need `"type": "module"` in `package.json`, because the one reading
the package is Next or Vite, and both understand ESM. In `tsconfig.json`,
`moduleResolution` (the rule TypeScript uses to find a package) must be
`"bundler"` or `"nodenext"`. New Next and Vite projects already come with
`"bundler"`. In an older project:

- with `"node"` (or `"node10"`), TypeScript 5 doesn't find the types and shows
  `Cannot find module 'hyperion-ds' or its corresponding type declarations`
  (error TS2307), and TypeScript 7 no longer accepts that option at all (error
  TS5108);
- with `"node16"`, in an app without `"type": "module"`, it shows error
  TS1479, which says the file is CommonJS (the `require` format) and can't
  import an ECMAScript module.

In both cases, switch to `"bundler"` (in a Next or Vite project) or to
`"nodenext"`.

The short version of the Installation page (the examples come from a Next.js
project; for Vite, see the "In Vite" section, after step 6):

1. In the project folder (the one with `package.json`), install Hyperion and
   `lucide-react` (Hyperion icons come from it, and you import from it the
   icons that have no name in Hyperion):

   ```
   npm install hyperion-ds lucide-react
   ```

   To install from a file instead, use `hyperion-ds-0.9.0.tgz`, the whole
   package compressed into a single file
   (<https://franklindesigner.com/downloads/hyperion-ds-0.9.0.tgz>). Put the
   file in the project folder and run:

   ```
   npm install ./hyperion-ds-0.9.0.tgz lucide-react
   ```

   The `./` at the start tells npm the package is a file in this folder. Keep
   the file where it is, because `package.json` now points to it and the next
   `npm install` needs it.

   Using the motion module (`hyperion-ds/motion`: reveals on scroll, smooth
   scrolling, cursor effects)? Also install GSAP and Lenis, which only it
   uses:

   ```
   npm install gsap @gsap/react lenis
   ```

   Inside this repository the package is already linked, and this step does
   not exist.

2. Nothing to do in `next.config.ts` or `tsconfig.json`.

3. Replace everything in `app/globals.css` with these lines, in this order
   (Tailwind, system, themes):

   ```css
   @import "tailwindcss";
   @import "hyperion-ds/styles.css";
   @import "hyperion-ds/themes/portfolio.css";
   ```

   Import only the brands you will use, one line each:
   `themes/portfolio.css`, `viagens.css`, `pet.css` or `financas.css`. The
   old `themes/projects.css`, with the last three together, still works, but
   goes away in 1.0: replace it with one line per brand.

   With your own brand, replace the theme lines with the CSS that the "Create
   your brand" generator builds (for example, `@import "./my-brand.css";`).

4. Hook up the fonts. Hyperion does not load fonts on its own: point the
   tokens to the fonts the app already loads (in Next, with `next/font`). At
   the end of `app/globals.css`:

   ```css
   :root {
     --ds-font-display: var(--font-geist-sans), sans-serif;
     --ds-font-body: var(--font-geist-sans), sans-serif;
     --ds-font-mono: var(--font-geist-mono), monospace;
   }
   ```

   If your brand came out of "Create your brand" with fonts picked, keep only
   the `--ds-font-mono` line here: the other two would override the brand's
   fonts.

   The `pet` theme has its own fonts: Poppins for headings and Figtree for
   text. Going to use that theme? Load both too. In Next, `next/font` creates
   the `--font-pet-display` and `--font-pet-body` variables the theme looks
   for. Poppins needs a list of weights because it is not a variable font
   (the kind that carries every weight in one file). Without them, the theme
   falls back to the system font.

   ```tsx
   // app/layout.tsx
   import { Figtree, Poppins } from "next/font/google";

   const petDisplay = Poppins({ variable: "--font-pet-display", weight: ["600", "700"], subsets: ["latin"] });
   const petBody = Figtree({ variable: "--font-pet-body", subsets: ["latin"] });
   // on the html tag, next to the variables already in className:
   // className={`${petDisplay.variable} ${petBody.variable}`}
   ```

   Inside a part with `data-theme="pet"`, the pet fonts override the `:root`
   ones above. With `data-theme="pet"` on the `html` tag, it is the other way
   around: your `:root` and the pet theme are equally strong in CSS, and the
   one that comes last wins, which is your `:root`. In that case, keep only
   the `--ds-font-mono` line in `:root`. If the site switches themes, write
   the other two lines in `:root:not([data-theme="pet"])`.

5. Pick the theme and the mode in `app/layout.tsx`, both on the `html` tag.
   With nothing set, the mode is light and the theme is `portfolio`. The other
   ready-made brands are `viagens`, `pet` and `financas`; with your own brand,
   use the id the generator shows. A section can have another brand or
   another mode; a section with its own mode also takes `data-theme`:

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

   `<TextWrap />` (from `hyperion-ds`) is optional: it keeps a paragraph from
   ending with one or two lonely words.

   **Dark mode the person picks.** For the mode button (`ModeToggle`) to
   remember the choice, and for the page not to flash light before turning
   dark, put `modeScript` in the `<head>` and `suppressHydrationWarning` on
   the `html` tag (the script sets `data-mode` before React):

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

   **Motion.** With GSAP and Lenis installed (step 1), put `<Motion />` once,
   at the end of each page, and use the `motion-*` classes on blocks
   (`motion-reveal`, `motion-stagger`, `motion-text`…). Everything follows the
   system's "reduce motion" setting, and without JavaScript everything shows
   up ready:

   ```tsx
   import { Motion } from "hyperion-ds/motion";

   <section className="motion-reveal">…</section>
   <Motion />
   ```

6. Use the components (in a new Next project, replace the whole
   `app/page.tsx` with this and run `npm run dev`):

   ```tsx
   import { Button, Heading, Text } from "hyperion-ds";

   export default function Home() {
     return (
       <main className="space-y-4 p-8">
         <Heading as="h1" size="display-lg">Hello</Heading>
         <Text size="body-lg">Everything here comes from the design system.</Text>
         <Button>Get started</Button>
       </main>
     );
   }
   ```

   Did the button show up without color? Check step 3: the Hyperion and
   theme imports come after the Tailwind import.

   **Text in other languages.** Some components write text on their own
   (numbers, file sizes, months, names for screen readers) and come out in
   English when you don't set the language. For another language, pass
   `locale`. Brazilian Portuguese, for example:
   - `locale="pt-BR"`, a string: on `ColorField`, `Progress` and
     `FileUpload`. On `NumberField` it is required. `ColorField` only has
     Portuguese and English text: any other value stays in English. For
     another language, pass its text in `texts` (the type is
     `ColorFieldTexts`).
   - `locale={ptBR}`, an object from `hyperion-ds/locale`: on `Calendar`. In
     Next, that `Calendar` goes in a file with `"use client"` on the first
     line: `ptBR` carries functions, and a server page can't pass functions to
     a browser component (the build stops with "Functions cannot be passed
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

   The `useState` keeps the chosen day at hand for the rest of the screen. In
   a form that only sends the date, `Calendar` keeps the day on its own, like
   the other fields: swap `selected` and `onSelect` for a `name`, and the date
   goes with the submission as 2026-12-24.

   English is the default on purpose, and fixed: the server and the browser
   write the same text, whatever the browser's language.

   `Calendar` draws the month only in the browser, because the month depends
   on today's date. The HTML from the server has the calendar's name and a
   space the size of the month, so it needs no `<Suspense>` around it, even
   with Next 16's Cache Components. Cache Components is a Next 16 option
   (`cacheComponents: true` in `next.config.ts`) that builds the page ahead of
   time, at build, and asks for a `<Suspense>` around whatever changes on each
   visit, like today's date. That covers `Calendar`, not your code: if it
   also reads today's date (as in `disabled={{ before: new Date() }}`), read
   the date in a `useEffect`, which only runs in the browser, or keep the
   `<Suspense>` around it. In the `Form` above, the `useEffect` takes two
   lines right after the day's `useState`, plus `disabled` on `Calendar`:

   ```tsx
   // in the react import, bring useEffect too:
   // import { useEffect, useState } from "react";
   const [today, setToday] = useState<Date>();
   useEffect(() => setToday(new Date()), []);

   // on Calendar, next to the other props:
   disabled={today ? { before: today } : undefined}
   ```

   While `today` is empty, no day is disabled; the `useEffect` fills in the
   date right after the page shows up in the browser.

   Want a component's code downloaded only when the page is about to show
   it, like a menu that appears after a click? That is called lazy loading:
   the browser only downloads the code for a part of the page when that part
   is about to show up. In Next, `next/dynamic` does that. Import from the
   component's own file, like
   `hyperion-ds/components/menu`. The path uses the file name in
   `src/components`, and one file may bring several components: `TextField`,
   `Checkbox` and `Switch` come from `hyperion-ds/components/field`; `Heading`
   and `Text`, from `hyperion-ds/components/typography`.

   These files export each component by name (`Menu`, `MenuTrigger`,
   `MenuContent`, `MenuItem`) and have no `export default`. `export default`
   is a file's main export, the one you import without curly braces, and it
   is what `next/dynamic` looks for. So a bare
   `dynamic(() => import("hyperion-ds/components/menu"))` doesn't work. Use
   three files of your own, all with `"use client"` at the top. `"use client"`
   tells Next the file also runs in the browser, where clicks and state
   exist. In the first one, build the menu:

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
   loading guide warns that, in a server page, `dynamic()` doesn't split the
   code on its own, so it goes in a file with `"use client"`:

   ```tsx
   // app/lazy-menu.tsx
   "use client";

   import dynamic from "next/dynamic";

   export const LazyMenu = dynamic(() =>
     import("./dynamic-menu").then((m) => m.DynamicMenu),
   );
   ```

   In the third, the button that asks for the menu. The `useState` keeps
   whether it was asked for, and `LazyMenu` only enters the screen after the
   click:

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

   On the page, import the third file and use `MoreActions` where it goes.
   The page stays without `"use client"`:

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

   The menu's code comes in a separate file, and the browser only downloads
   that file after the click on "More actions". A `LazyMenu` that shows as
   soon as the page opens, without the `open &&` in front, downloads with the
   page.

### In Vite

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

3. Follow the steps above with three changes: the CSS goes in
   `src/index.css`; `data-theme` and `data-mode` go on the `html` tag in
   `index.html`; the components go in `App.tsx`. On that same `html` tag,
   change the `lang="en"` that Vite creates to your site's language if it
   isn't English: it tells screen readers which language to read in.

   Using dark mode the person picks (`ModeToggle`)? In Vite, the `<head>`
   lives in `index.html`, which is plain HTML: paste this `<script>` into it,
   before any other script. It is the same text as `modeScript`:

   ```html
   <script>(function(){var d=document.documentElement,m,o;try{m=localStorage.getItem("hyperion-mode");if(m!=="light"&&m!=="dark"){o=localStorage.getItem("mode");if(o==="light"||o==="dark")m=o}}catch(e){}if(m!=="light"&&m!=="dark"){m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}d.setAttribute("data-mode",m)})()</script>
   ```

   The `suppressHydrationWarning` from the Next example isn't needed here:
   Vite doesn't write the page on the server.

4. Fonts: Vite has no `next/font`. Load the font with a Google Fonts
   `<link>` in `index.html` (or with Fontsource, in `main.tsx`) and put its
   name in the tokens, at the end of `src/index.css`:

   ```css
   :root {
     --ds-font-display: "Inter", sans-serif;
     --ds-font-body: "Inter", sans-serif;
     --ds-font-mono: "JetBrains Mono", monospace;
   }
   ```

   With the `pet` theme, also load Poppins (weights 600 and 700) and Figtree
   from Google Fonts: the theme already looks for both by those names. The
   care with `data-theme="pet"` on the `html` tag is the same as in Next's
   step 4.

## Accessibility

The components already handle the keyboard, the visible focus, contrast and
what the screen reader announces. What stays with whoever builds the screen is
in [A11Y.en.md](./A11Y.en.md), which ships inside the package, with a list to
check before you hand anything over. Four things need attention from the
start.

**The names a screen reader reads.** A control with no text on screen, like
the button that closes a dialog, needs a name for the screen reader (the
program that reads the screen aloud for people who can't see it). Hyperion
doesn't pick that text for you, because it has to be in your site's language.
These names are required:

| Component          | What to pass                        | Example                                                 |
| ------------------ | ----------------------------------- | ------------------------------------------------------- |
| `ToastProvider`    | `closeLabel` and `regionLabel`      | `closeLabel="Close notice" regionLabel="Notifications"` |
| `DialogContent`    | `title` and `closeLabel`            | `title="Delete the account?" closeLabel="Close"`        |
| `InfoTip`          | `label`                             | `label="Why do we ask for your ID?"`                    |
| `TabsList`         | `aria-label` (or `aria-labelledby`) | `aria-label="Profile sections"`                         |
| `Autocomplete`     | `emptyText`                         | `emptyText="Nothing found."`                            |
| `Stepper`          | `label` and `completeLabel`         | `label="Order steps" completeLabel="complete"`          |
| Icon-only `Button` | `aria-label`                        | `aria-label="Copy the link"`                            |

There are other required names besides these, like `closeLabel` on
`DrawerContent`, `navLabel` on `Calendar` and `pauseLabel` on `Marquee`; each
component's page, in the docs, shows its own.

TypeScript warns you when one of them is missing, except on the icon-only
button: there, you're the one who checks. A `Tooltip` around the button
doesn't name it (on a phone, the tip doesn't even show up). The button still
needs its `aria-label`:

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

**The button that opens a menu or a dialog.** `MenuTrigger`, `DialogTrigger`
and `DrawerTrigger` are already buttons, but without Hyperion's look. Pass
`Button` through `render` and keep the text inside:

```tsx
<MenuTrigger render={<Button variant="secondary" />}>Options</MenuTrigger>
<DialogTrigger render={<Button />}>Delete account</DialogTrigger>
```

Written as `<MenuTrigger>Options</MenuTrigger>`, the button works but comes
out bare: no color, no border and no 44 px touch area.

**The "Skip to content" link.** Keyboard users go through the whole menu on
every page. `SkipLink`, placed at the very start of `body`, is the first stop
for Tab and jumps straight to the main content. It only shows up when it gets
focus. In the `app/layout.tsx` you already have, add the import at the top:

```tsx
import { SkipLink } from "hyperion-ds";
```

Then put `SkipLink` as the first thing inside `<body>` and give the main
content the `id` the link points to (here, `content`). The rest of `<body>`,
with the attributes it already has, stays the same:

<!-- biome-ignore format: a piece of the layout's return, with no semicolon -->

```tsx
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
attributes (step 5). With `data-mode` alone, the brand colors stay those of
the outer mode while the `dark:` classes switch, and text can lose the right
contrast.

## Commands (for Hyperion maintainers)

They run inside the portfolio repository, where Hyperion is made; if you only
install the package, you don't need them.

```
pnpm --filter hyperion-ds test              component and token tests
pnpm --filter hyperion-ds test:contrast     contrast of every theme (AA floor, AAA goal)
pnpm --filter hyperion-ds typecheck         checks the types
pnpm --filter hyperion-ds tokens:build      builds the CSS and the JSON from src/tokens
pnpm --filter hyperion-ds tokens:check      fails if a generated file was edited by hand
pnpm --filter hyperion-ds icons:build       checks and builds the custom icons
pnpm --filter hyperion-ds create-component  scaffolds a new component
```

## Where things live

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
tokens.json                 every token in the DTCG format, with aliases
figma/                      the colors and sizes as Figma variables, to import
                            with no plugin (the steps: figma/README.en.md)
A11Y.en.md                  the accessibility rules for anyone building screens
```

What's new in each version is in [CHANGELOG.md](./CHANGELOG.md) (in
Portuguese).

## Found a problem?

Open a request in the GitHub Issues tab (<https://github.com/luuuster/hyperion-ds/issues>) and tell
me what happened, in which component, and the package version (in
`package.json`). No GitHub account? Use the site's contact section
(<https://franklindesigner.com/en#contato>). The docs Governance
page explains how the system changes.

## License

MIT, by Franklin Alves. See the `LICENSE` file. In short: you can use it,
change it and include it in your own projects, personal or for clients, as long
as you keep the copyright notice.

### Third-party licenses

Hyperion uses other libraries, which your project installs along with it. Each
one has its own license, which ships inside its own package:

| Library                                             | What for                   | License                                                                                                                                                 |
| --------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Lucide](https://lucide.dev) (`lucide-react`)       | the icons                  | ISC, © Lucide Icons and contributors; some drawings derive from Feather (MIT, © Cole Bemis)                                                             |
| [Base UI](https://base-ui.com) (`@base-ui/react`)   | the interactive components | MIT                                                                                                                                                     |
| [react-day-picker](https://daypicker.dev)           | the `Calendar`             | MIT                                                                                                                                                     |
| [GSAP](https://gsap.com) (`gsap` and `@gsap/react`) | the motion module          | its own free license, which **is not MIT**: [gsap.com/standard-license](https://gsap.com/standard-license). Read the terms before using it in a product |
| [Lenis](https://lenis.darkroom.engineering)         | smooth scrolling           | MIT                                                                                                                                                     |
| `class-variance-authority`                          | component variants         | Apache 2.0                                                                                                                                              |
| `clsx` and `tailwind-merge`                         | joining classes            | MIT                                                                                                                                                     |

`lucide-react` is a peer dependency: your project installs it next to
Hyperion, so there is a single copy, the same one Hyperion uses and the one you
import.
