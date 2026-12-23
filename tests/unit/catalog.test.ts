import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Ajv } from 'ajv';
import { CATALOG, MODEL_CHOICES, PERMISSION_MODES } from '../../src/catalog';
import { DEFAULT_CONFIG, buildSettings, parseVersion } from '../../src/generate';

test('every entry has an official source, a date and an explained risk', () => {
  for (const entry of CATALOG) {
    for (const source of entry.sources) {
      assert.match(
        source.url,
        /^https:\/\/code\.claude\.com\/docs\/en\/[a-z-]+(#[a-z-]+)?$/,
        entry.id,
      );
    }
    assert.match(entry.verifiedOn, /^\d{4}-\d{2}-\d{2}$/, entry.id);
    assert.ok(entry.risk.why && entry.versions.note && entry.constraints.length > 0, entry.id);
    if (entry.versions.min !== undefined) assert.ok(parseVersion(entry.versions.min), entry.id);
  }
  assert.equal(new Set(CATALOG.map((entry) => entry.id)).size, CATALOG.length);
});

test('only Bypass is high risk, and the default mode is low risk', () => {
  assert.deepEqual(
    PERMISSION_MODES.filter((entry) => entry.risk.level === 'high').map((entry) => entry.value),
    ['bypassPermissions'],
  );
  const chosen = PERMISSION_MODES.find((entry) => entry.value === DEFAULT_CONFIG.mode);
  assert.equal(chosen?.risk.level, 'low');
});

test('every settings JSON is valid against the public schema (extract of 2026-12-23)', () => {
  const schema = JSON.parse(
    readFileSync('tests/fixtures/claude-code-settings.extract.json', 'utf8'),
  ) as object;
  const validate = new Ajv({ strict: false }).compile(schema);
  for (const { value: mode } of PERMISSION_MODES) {
    for (const model of ['account', ...MODEL_CHOICES.map((entry) => entry.value)] as const) {
      const settings = buildSettings({ ...DEFAULT_CONFIG, mode, model });
      assert.ok(validate(settings), JSON.stringify(validate.errors));
    }
  }
  assert.equal(validate({ permissions: { defaultMode: 'yolo' } }), false);
});
