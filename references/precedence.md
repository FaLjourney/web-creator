# Precedence

The one place where the order for conflicting advice is written. `companions.md`, `stylekit.md`, and `inspo.md` point here and keep no copy of their own, so two copies cannot drift apart and a new reference does not bring its own version.

## When advice conflicts

Decide in this order, highest first:

1. The brief and the user's own brand and assets.
2. web-creator's accessibility and security rules.
3. The stack contract in `docs/stack.md`.
4. The tokens and components in `docs/design-system.md`.
5. A companion's advice.

For example, brand colors in the brief beat a palette suggested by `frontend-design`, and a polish suggestion that drops contrast below WCAG 2.2 AA is rejected or adjusted.

Catalog advice (a chosen StyleKit style, an accepted Inspo reference) and background recipes sit at level 5 with other companion advice: they never beat the brief, the accessibility and security rules, the stack contract, or the project's own tokens.

## Visual decisions

For visual decisions, highest first:

1. The brief and the user's brand colors and assets, including Do not want.
2. Real material and asset readiness (`content-and-assets`, the registry, its vetoes).
3. The experience plan: main moment, section intensities, Energy ceiling, `style_constraints`.
4. The chosen StyleKit style (or `none`) and its deviations.
5. An accepted Inspo reference's structural decision and proportions.
6. Background recipes and other decorative detail.

In particular, a catalog style outranks a background recipe for texture and color behavior, and a background recipe never overrides the chosen style, the experience plan's section intensities, or the brief's Energy ceiling. A reference never revives a capability the experience plan rejected and never overrides the brief's Do not want.

## Version notes

v0.29.6 (2026-12-13), after the audit of v0.29.5: moved here from rule 3 of `companions.md` and its StyleKit paragraph, "Precedence" in `stylekit.md`, and "Precedence" in `inspo.md`. No level was added, removed, or reordered. The two sources never placed levels 2 and 3 of the visual order (material and the experience plan) against the accessibility and security rules, the stack contract, or the tokens, and this file does not either.
