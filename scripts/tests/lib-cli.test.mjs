// Tests for the shared helpers in scripts/lib/cli.mjs that the parsers rely on (#44).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startsWithWord, tableCells } from '../lib/cli.mjs';

test('a heading or Progress label matches its name only as a whole word', () => {
  assert.equal(startsWithWord('Voice', 'Voice'), true);
  assert.equal(startsWithWord('Voice and tone', 'voice'), true);
  assert.equal(startsWithWord('Voice: formal', 'Voice'), true);
  assert.equal(startsWithWord('Voiceover', 'Voice'), false);
  assert.equal(startsWithWord('Review-ready', 'Review'), false);
  assert.equal(startsWithWord('Design system (quick)', 'Design system'), true);
  assert.equal(startsWithWord('Pages and features', 'Pages'), true);
  assert.equal(startsWithWord('Suara', 'Voice'), false);
  assert.equal(startsWithWord('a.b', 'a.b'), true, 'regex characters in the name are literal');
  assert.equal(startsWithWord('axb', 'a.b'), false);
});

test('table cells keep an escaped pipe inside the cell and the columns after it in place', () => {
  assert.deepEqual(tableCells('| a \\| b | c |'), ['a | b', 'c']);
  assert.deepEqual(tableCells('|x|y|'), ['x', 'y']);
  assert.deepEqual(tableCells('| only |'), ['only']);
  assert.deepEqual(tableCells('| last cell ends with a literal pipe \\|'), ['last cell ends with a literal pipe |']);
  assert.deepEqual(tableCells('| `npm run dev` | `a \\|\\| b` |'), ['`npm run dev`', '`a || b`']);
});
