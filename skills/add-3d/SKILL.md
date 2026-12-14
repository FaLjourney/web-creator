---
name: add-3d
description: Adds a 3D element to a web page, such as a product model to rotate, a 3D hero, or an interactive scene. Use when the brief lists 3D elements, the user asks for a 3D model on a page or has a .glb or .blend file, or a 3D model is invisible, black, too big, or not animating. Not for ordinary images, video, or CSS animation (use build-page) or for reviewing a finished site (use audit-frontend).
argument-hint: "[3D element and its page]"
---

# Adding a 3D element

Request: $ARGUMENTS (empty = the next unfinished 3D item in the **3D elements** section of `docs/site-brief.md`).

Read `${CLAUDE_PLUGIN_ROOT}/references/integrations/3d.md` before starting. That file holds the 3D levels, model sources, checks for models you did not make, the Blender export checklist, optimization commands, size budgets, how to display per stack, fallbacks, the smoke test, Gotchas, and dated Version notes. Library facts change between releases, so check the installed versions against those notes. Also read `docs/site-brief.md`, `docs/stack.md`, `docs/design-system.md`, and `docs/3d.md` when it exists.

**Contract check on entry.** When `docs/site-brief.md` holds an autonomous `## Execution` contract that the user has not approved or re-confirmed in this session's conversation (a new session, a cloned project, this skill called directly), act on none of its permissions: show the summary and ask once, as in "Approval in this session" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`, and work `guided` until the user says yes.

## 1. Make sure 3D is really needed

When `docs/experience-plan.md` exists, the element must be in it as `add-3d` with its section, limits, poster, and `no_webgl` fallback; if it is not, ask for a plan revision with the `visual-director` skill before building. Otherwise ask, or take from the brief: which page, what for, and what visitors do with the element. If it is only decoration, explain the cost once (bigger download, phones heat up, battery) and offer a lighter alternative. Follow the user's decision.

Decide the level (A single model, B custom scene, C full experience) and how it is displayed for the stack in `docs/stack.md`. Explain the choice to the user in one or two simple sentences.

In an autonomous run (`autonomous-preview` or `autonomous-production`, see `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`), 3D is built only when the contract's `Allowed capabilities` names `add-3d`. The model comes from the user's files or a source the contract's `Assets` line allows; a paid model or a model with an unclear license is a stop. The Blender or Sculta MCP and other tools are used only when already installed or named in the `Companions` line. Level C, or a level B scene without a time estimate in the brief or the contract, is a stop. The size budgets in the reference and the contract's performance budget both apply; when the model cannot meet them, show the poster and record it instead of quietly cutting quality.

## 2. Get the model

Follow the order of sources in the reference file:

1. A file from the user. Ask the user to put the file in the project folder rather than sending a link to a service that needs a sign-in. If the file is `.blend` or another format that is not GLB and Blender is installed, convert it in headless mode as described in "Blender without MCP (headless mode)", with no MCP needed.
2. Blender through MCP, to create or change a model. Check whether Blender tools exist in this session. If not, tell the user this path needs a Blender MCP they install themselves (see "Optional MCP servers" in `${CLAUDE_PLUGIN_ROOT}/docs/user-guide.md`), then offer another source. Never install an MCP, add-on, or system package on the user's behalf. If the tools exist, follow "Working with Blender through MCP", including asking the user to save their work first.
3. Sculta through MCP for simple geometric objects (packaging, simple furniture, 3D logos or text), when its tools are in the session. Follow "Models from code with Sculta", including the rule against installing its package in the website.
4. Asset libraries or model generation services, with the source and license recorded.

When `docs/content-assets.md` exists, the model and its poster are entries in its asset registry (`kind: model-3d`, with source, license, `poster`, and `fallback`); the model must represent the real product being sold, never a look-alike. A model whose license is unclear stays `pending` and is not shown in production.

Every model you did not make yourself goes through "Checking a model you did not make" in the reference file, including `inspect`, `validate`, scale, pivot, license, and recording the tool and prompt for generated models. Give the user the "Export checklist (Blender to glTF)" when they will export the model themselves.

Result of this stage: one GLB file that passes `validate`, and one poster image.

## 3. Optimize

1. Run `inspect` from glTF Transform before writing any display code, and record the original size, triangle count, texture sizes, animations, and compression extensions.
2. Run `optimize` with a compression the chosen display method supports (the reference file has one command for Three.js and one for `<model-viewer>`). If the website code will look up parts or animations by name, add `--flatten false --join-named false --instance false` and confirm with `inspect` that the names survived.
3. Run `validate` on the output. Compare the result with the budgets in the reference file. If it is still too big, report it to the user with the options to fix it. Never quietly reduce quality until the shape breaks.
4. Keep the source file and the output file in the locations recorded in `docs/stack.md`. Optimize the poster image too, with the stack's image optimization.

## 4. Show it on the page

- Install the needed packages with the package manager in `docs/stack.md`, with pinned versions. Read the official documentation for the installed version before writing code.
- Build one reusable 3D component or partial, in the component location from `docs/stack.md`, and record it in `docs/design-system.md`.
- Apply every rule in the "Showing it on the website", "Fallbacks for weak devices", and "Accessibility" sections of the reference file: poster first, lazy loaded in the browser only, pixel ratio capped at about 1.5, render on demand for still scenes, GPU resources disposed on unmount, `prefers-reduced-motion` respected, and important information kept as HTML text.
- With Three.js, use one shared loader with the decoders the model needs, and give PBR models an environment map or lights.
- Background color, lighting, and controls follow the design system tokens.

## 5. Test

Run the tests in the reference file: `validate`, build and lint, Lighthouse before and after, throttled mobile mode, the fallback path, and reduced motion.

Then run the check yourself instead of assuming it works:

- When Playwright is available, run the smoke test from the reference file against the dev server. Pass: exit code 0 (no page errors), draw calls and triangles within budget, the model visible in the first screenshot, and still visible after the lost-context step.
- When a browser tool is available, also make sure the poster shows first and the page still scrolls at 360 px wide.
- Without browser automation, ask the user to open the page on a phone and report whether the poster shows, the model loads and turns, and any console errors. Say in the report that the check was done by the user.

## 6. Record and report

1. Fill in or update `docs/3d.md` with the table from the reference file; its Asset ID column names the registry entry, and the source and license are kept there, not repeated. Update `final_kb` in the registry entry.
2. Set the 3D item's status in the brief or build plan to done.
3. Report to the user in simple language: size before and after, how the fallback works, and the effect on the performance score.

## Gotchas

Each item is symptom, then cause, then fix. Rendering problems (invisible, black, washed out, decoder errors, no animation, lost context) are in the Gotchas section of the reference file; follow its order for a black model.

- **The shape looks broken after optimizing** → the default simplify step or strong compression went too far. → Run `optimize` again with `--simplify false` and compare before and after.
- **Code can no longer find a part or animation by name** → `optimize` flattened and joined the hierarchy. → Use `--flatten false --join-named false --instance false` and check names with `inspect`.
- **The poster and the 3D view do not line up when the poster is dismissed** → the poster was rendered from a different camera angle or size. → Render the poster from the initial web camera, at the same aspect ratio as the box.
- **The model is fine on the dev server but 404 in production** → the file is outside the public folder, the letter case of the path differs, or the site runs under a base path. → Check the build output for the `.glb` and decoder files.
- **A generated model looks fine in the preview but breaks on the page** → previews hide holes, inside-out faces, and bad UVs. → Run the checks in "Checking a model you did not make" before display code.
