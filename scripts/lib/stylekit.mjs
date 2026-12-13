// The StyleKit shortlist diversity rule (references/stylekit.md, "Step 4 — shortlist of three genuinely
// different directions"). Shared by stylekit-shortlist.mjs --check-shortlist, which checks a shortlist before
// a direction is chosen from it, and check-project.mjs, which checks the recorded shortlist afterwards, so the
// two can never disagree. Node.js standard library only; reads and writes nothing.

export const DIVERSITY_AXES = ['temperature', 'density', 'typography', 'color_behavior', 'shape', 'texture'];

const axisValue = (e, axis) => (Array.isArray(e[axis]) ? [...e[axis]].sort().join(',') : String(e[axis] ?? ''));

// Why two annotated catalog directions are not genuinely different; an empty list means they are.
export function sameDirectionReasons(a, b) {
  const reasons = [];
  if (a.family && a.family === b.family) reasons.push(`they share the family "${a.family}"`);
  if (a.category === b.category && a.primary_temperature === b.primary_temperature) {
    reasons.push(`they share category "${a.category}" and primary temperature "${a.primary_temperature}"`);
  }
  const differing = DIVERSITY_AXES.filter((axis) => axisValue(a, axis) !== axisValue(b, axis));
  if (differing.length < 3) reasons.push(`they differ on only ${differing.length} of the axes ${DIVERSITY_AXES.join(', ')} (at least three)`);
  return reasons;
}
