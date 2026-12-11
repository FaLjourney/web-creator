# Lean code

Rules for `build-page`, `build-feature`, and the audits. The goal is less code that is easier to maintain and faster to load, without lowering security or quality.

## Before writing

Find every place the change touches: callers of a function, components that use it, tests, configuration, migrations, and documents in `docs/`. A change that reaches only some of those places will break the rest.

## The smallest complete change

Try this order and stop at the first step that is enough:

1. No code needed: the feature is not asked for in the brief or build plan, or it already exists in the project.
2. Reuse what exists: design system components, helpers, services, or queries already written.
3. Use what the platform or framework provides: HTML elements like `<dialog>`, `<details>`, and `<input type="date">`, CSS before JavaScript, the framework's built-in validation and auth, database features such as constraints and RLS.
4. Use a dependency that is already installed.
5. Add a new dependency only when the steps above are not enough. Tell the user why, its size when it is shipped to the browser, and whether it is still actively maintained.
6. Write the least new code that fully meets the need.

Features nobody asked for are not added. If an addition looks useful, offer it to the user and record it as a later feature in the brief.

## Never reduced

Saving applies to the method, not the scope. The following are never cut for the sake of shorter code: server-side input validation, permission and ownership checks, data protection (transactions, backups, confirmation before deleting), security, accessibility, loading, empty, and error states, and anything the user asked for.

## Recording shortcuts

When you deliberately choose a simple solution that has a limit, write a comment in the code in this format:

```text
TODO(shortcut): <the limit>; upgrade when <condition>
```

Example: `TODO(shortcut): search uses plain text matching; switch to full-text search when there are more than 10,000 products`. Use the comment syntax of the language at hand.

Shortcuts are collected by the audits and shown to the user before release, so the decision to postpone stays visible instead of forgotten.

## Reporting

Every time a page or feature is finished, end the report to the user with one or two sentences about what was deliberately skipped or not yet checked, and the risk.

## Signs of excess code (for audits)

- Dependencies that are not used, or large libraries for needs that platform built-ins can meet.
- Abstractions (interfaces, factories, wrappers, custom hooks) with only one user.
- Near-identical components or functions in several places.
- Configuration, flags, or options that are never used.
- Dead code: functions, routes, files, or styles that nothing refers to.

Exception: the payment layer with one adapter per provider is deliberately built as an interface even when there is only one provider, following `references/integrations/payments.md`.
