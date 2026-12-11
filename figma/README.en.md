# Hyperion in Figma: the variables

The files in this folder are Hyperion's colors and sizes, ready to become
Figma variables. They come from the same source as the code (`src/tokens/`),
through `scripts/figma-variables.mjs`, together with the other tokens (`pnpm
--filter hyperion-ds tokens:build`): do not edit them by hand.

[Versão em português](./LEIAME.md)

## What is here

| File                                                    | Figma collection | Modes                                           | Contents                                                                                                                                                                                             |
| ------------------------------------------------------- | ---------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1-primitivas/Primitivas.tokens.json`                   | **Primitivas**   | 1                                               | every palette (11 steps each) and the ends `neutral/0` and `neutral/1000` (pure white and black); spacing, radius, borders, breakpoints, opacities and text sizes, in px                             |
| `2-marca/<brand>.tokens.json`                           | **Marca**        | 1 per brand (portfolio, viagens, pet, financas) | the brand's 6 palette roles (neutral, accent, accent2, success, warning, danger) × 11 steps, pointing to Primitivas; the radius the brand changes; and `papel/…`: the colors only that brand changes |
| `3-semanticas/light.tokens.json` and `dark.tokens.json` | **Semânticas**   | light and dark                                  | `color/<role>`: background, text, border, brand, states, accent and chart colors. **This is what you design with**                                                                                   |
| `hyperion.tokens-studio.json`                           | (plugin)         |                                                 | everything in one file, for the Tokens Studio plugin                                                                                                                                                 |

Each Semânticas color points to Marca or to Primitivas. So one design switches
brand (mode of the Marca collection) and light/dark (mode of the Semânticas
collection) without redoing anything. The `papel/…` variables in Marca are
internal parts: in designs, always use `color/…` from Semânticas.

## Import into Figma (no plugin)

Order matters: Marca points to Primitivas and Semânticas points to Marca **by
collection name**. Figma only links the alias if it finds the variable at
import time; if not, the plain color stays (the portfolio brand's, in
Semânticas), unlinked.

**Not tested in a real Figma file yet.** The files follow the format Figma's
help describes and are checked by tests on every `tokens:build`, but the import
itself hasn't been done in a Figma file yet. If something doesn't come in the
way the steps below say, tell whoever maintains Hyperion (see "Found a
problem?" in the package README).

1. In the Figma file, click **Variables** in the left navigation bar (opens
   the variables view).
2. Create a collection named exactly **Primitivas** and drag
   `1-primitivas/Primitivas.tokens.json` into the variables view.
3. Create the **Marca** collection and drag **all 4 files** from `2-marca/`
   together. Figma creates one mode per file.
4. Create the **Semânticas** collection and drag `light.tokens.json` and
   `dark.tokens.json` together.
5. Check the modes: one per brand in Marca, light and dark in Semânticas. If a
   mode is not named after its file, or an empty mode from the new collection
   is left over, rename or delete it (Figma's help does not say how the name
   is chosen).
6. To switch the brand or mode of a frame or page: select it, then in the
   right sidebar click **Apply variable mode** and pick the collection and
   mode.

**New Hyperion version:** in the collection, right-click the mode, choose
**Import mode**, pick the file for that mode and click **Open**. Figma updates
the variables with the same name and type. The help does not say whether it
creates new variables; if a version adds roles, check, and if any is missing,
import again into a new collection.

## Alternative: Tokens Studio plugin

Use `hyperion.tokens-studio.json`. It is in **W3C DTCG** format: in the
plugin, switch the format in Settings (the default is "legacy"). The token
sets are `primitivas`, `marca/<brand>` and `semanticas/<mode>`, and the themes
come in three groups: Primitivas, Marca and Semânticas.

- **Export using themes** (Tokens Studio Team plan): each theme group becomes
  a collection and each theme a mode, as in the import above.
- **Tokens Studio Free plan**: exports by token set; each set becomes a
  collection, with no modes and no aliases to variables in other files.
- It is a single file: use a single-file sync (for example URL sync, which is
  read-only, or GitHub pointing at the file).

## Plan limits

- **Figma**: variables exist on every plan, modes do not. Starter: no modes
  (Marca needs 4, Semânticas 2). Professional: up to 10 modes per collection.
  Organization: up to 20. Enterprise: unlimited (with extended collections).
  Publishing variables to a team library: Professional and up.
- According to the Tokens Studio docs, a file in **Drafts** is limited to 1
  mode: move the file into a project.
- **Tokens Studio**: exporting with modes needs the Team plan.

## What does not come to Figma

- Fonts, shadows, motion and pet's own button radius: they live in the CSS
  and in `tokens.json`, not here.
- Fluid text (grows with the screen) becomes two sizes: `min` (320 px screen)
  and `max` (1920 px screen). Figma variables do not grow with the screen.
- Each component's tokens (the `component` layer of `tokens.json`, such as the
  button's background and radius) are left out too: in Figma, build the
  component with the `color/…` variables from Semânticas.
- Hyperion stores colors in OKLCH; Figma imports sRGB. Each primitive's
  description has the exact OKLCH.
- Opacities come as a number from 0 to 1 (0.5 is half). Figma's help does not
  say which scale the import expects: if Figma shows 0.5 % instead of 50 %,
  change it by hand (0.5 becomes 50) and tell the Hyperion team.

## Sources

- Figma, import and export modes (format, aliases, names, steps):
  https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables
- Figma, plans: https://help.figma.com/hc/en-us/articles/360040328273-Compare-Figma-plans-and-features
- Tokens Studio, token format: https://docs.tokens.studio/manage-settings/token-format
- Tokens Studio, export using themes: https://docs.tokens.studio/figma/export/themes
- Tokens Studio, export using token sets: https://docs.tokens.studio/figma/export/token-sets
