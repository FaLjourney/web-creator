---
name: add-3d
description: Adds an optional 3D element to a website, for example a product model you can rotate, a 3D hero, or an interactive scene, from the user's model file (including .blend files exported through headless Blender), Blender through MCP when available, or licensed assets, then exports to GLB, shrinks it, and shows it in the project's stack with a fallback for weak devices. Use when the brief lists 3D elements or the user asks for a 3D model on a page.
argument-hint: "[3D element and its page]"
---

# Adding a 3D element

Request: $ARGUMENTS (empty = the next unfinished 3D item in the **3D elements** section of `docs/site-brief.md`).

Read `${CLAUDE_PLUGIN_ROOT}/references/integrations/3d.md` before starting. That file holds the 3D levels, model sources, Blender rules, optimization commands, size budgets, how to display per stack, fallbacks, and a checklist. Also read `docs/site-brief.md`, `docs/stack.md`, `docs/design-system.md`, and `docs/3d.md` when it exists.

## 1. Make sure 3D is really needed

Ask, or take from the brief: which page, what for, and what visitors do with the element. If it is only decoration, explain the cost once (bigger download, phones heat up, battery) and offer a lighter alternative. Follow the user's decision.

Decide the level (A single model, B custom scene, C full experience) and how it is displayed for the stack in `docs/stack.md`. Explain the choice to the user in one or two simple sentences.

## 2. Get the model

Follow the order of sources in the reference file:

1. A file from the user. Ask the user to put the file in the project folder rather than sending a link to a service that needs a sign-in. If the file is `.blend` or another format that is not GLB and Blender is installed, convert it in headless mode as described in "Blender without MCP (headless mode)", with no MCP needed.
2. Blender through MCP, to create or change a model. Check whether Blender tools exist in this session. If not, tell the user this path needs a Blender MCP they install themselves (see "Optional MCP servers" in `${CLAUDE_PLUGIN_ROOT}/docs/user-guide.md`), then offer another source. Never install an MCP, add-on, or system package on the user's behalf. If the tools exist, follow "Working with Blender through MCP", including asking the user to save their work first.
3. Sculta through MCP for simple geometric objects (packaging, simple furniture, 3D logos or text), when its tools are in the session. Follow "Models from code with Sculta", including the rule against installing its package in the website.
4. Asset libraries or model generation services, with the source and license recorded.

Result of this stage: one GLB file and one poster image.

## 3. Optimize

1. Run `inspect` from glTF Transform and record the original size, triangle count, and texture sizes.
2. Run `optimize` with a compression the chosen display method supports.
3. Compare the result with the budgets in the reference file. If it is still too big, report it to the user with the options to fix it. Never quietly reduce quality until the shape breaks.
4. Keep the source file and the output file in the locations recorded in `docs/stack.md`. Optimize the poster image too, with the stack's image optimization.

## 4. Show it on the page

- Install the needed packages with the package manager in `docs/stack.md`, with pinned versions. Read the official documentation for the installed version before writing code.
- Build one reusable 3D component or partial, in the component location from `docs/stack.md`, and record it in `docs/design-system.md`.
- Apply every rule in the "Showing it on the website", "Fallbacks for weak devices", and "Accessibility" sections of the reference file: poster first, lazy loaded in the browser only, capped pixel ratio, `prefers-reduced-motion` respected, and important information kept as HTML text.
- Background color, lighting, and controls follow the design system tokens.

## 5. Test

Run the tests in the reference file: build and lint, Lighthouse before and after, throttled mobile mode, the fallback path, and reduced motion. When a browser tool is available (for example the Playwright MCP), open the page and make sure the poster shows, the model loads, and the page still scrolls at 360 px wide.

## 6. Record and report

1. Fill in or update `docs/3d.md` with the table from the reference file.
2. Set the 3D item's status in the brief or build plan to done.
3. Report to the user in simple language: size before and after, how the fallback works, and the effect on the performance score.
