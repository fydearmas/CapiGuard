import assert from 'node:assert/strict';
import test from 'node:test';

const filters = ['tracker_rules', 'easylist', 'easyprivacy', 'reputation'];
let visitRules = [];
let preferences = {};
let enabledRulesets = [...filters];
let rejectPreference = false;
globalThis.chrome = {
  i18n: { getMessage: (key) => key },
  storage: {
    local: {
      setAccessLevel: async () => {},
      get: async () => ({ ...preferences }),
      remove: async () => {},
      set: async (change) => {
        if (rejectPreference) throw new Error('fallo de escritura de prueba');
        preferences = { ...preferences, ...change };
      },
    },
  },
  declarativeNetRequest: {
    getEnabledRulesets: async () => enabledRulesets,
    updateEnabledRulesets: async ({ enableRulesetIds, disableRulesetIds }) => {
      enabledRulesets = [...enabledRulesets.filter((id) => !disableRulesetIds.includes(id)), ...enableRulesetIds];
    },
    getDynamicRules: async () => [],
    getSessionRules: async ({ ruleIds } = {}) => visitRules.filter(({ id }) => !ruleIds || ruleIds.includes(id)),
    updateSessionRules: async ({ addRules = [], removeRuleIds = [] }) => {
      visitRules = [...visitRules.filter(({ id }) => !removeRuleIds.includes(id)), ...addRules];
    },
  },
};
const {
  changeResourceException, changeVisitPause, endVisitPause, isPrivacyLevel, pagePolicy, readProtection,
  setGlobalProtection, setPrivacyLevel, setRegionalProtection
} = await import('../background/protection.js');

test('la pausa temporal pertenece a una pestaña y termina al cambiar de dominio', async () => {
  await changeVisitPause(17, 'example.test.', true);
  const protection = await readProtection();
  assert.deepEqual(pagePolicy(protection, 'example.test', 17), { enabled: false, pause: null, visitPaused: true });
  assert.equal(pagePolicy(protection, 'example.test', 18).enabled, true);
  assert.equal(pagePolicy(protection, 'other.test', 17).enabled, true);
  assert.deepEqual(visitRules[0].condition.excludedResourceTypes, ['main_frame']);
  await endVisitPause(17, 'example.test');
  assert.equal((await readProtection()).visits.length, 1);
  await endVisitPause(17, 'other.test');
  assert.deepEqual((await readProtection()).visits, []);
});

test('guarda la elección regional y revierte las reglas si falla el guardado', async () => {
  await setRegionalProtection(true);
  assert.equal((await readProtection()).regionalEnabled, true);
  await setGlobalProtection(false);
  assert.equal((await readProtection()).regionalEnabled, false);
  assert.equal((await readProtection()).regionalPreferred, true);
  await setGlobalProtection(true);
  assert.equal((await readProtection()).regionalEnabled, true);

  rejectPreference = true;
  try {
    await assert.rejects(setRegionalProtection(false), /fallo de escritura/);
    const protection = await readProtection();
    assert.equal(protection.regionalEnabled, true);
    assert.equal(protection.regionalPreferred, true);
  } finally {
    rejectPreference = false;
  }
});

test('actualiza desde el nivel moderado, activa los niveles acumulativos y conserva la elección durante las pausas', async () => {
  assert.equal((await readProtection()).privacyLevelPreferred, 'moderate');
  assert.equal(isPrivacyLevel('constructor'), false);
  assert.equal(isPrivacyLevel(['medium']), false);
  await setPrivacyLevel('medium');
  assert.ok(enabledRulesets.includes('privacy_medium'));
  assert.ok(!enabledRulesets.includes('privacy_severe'));
  await setPrivacyLevel('severe');
  assert.ok([...filters, 'privacy_medium', 'privacy_severe'].every((id) => enabledRulesets.includes(id)));

  await setGlobalProtection(false);
  assert.equal((await readProtection()).privacyLevelPreferred, 'severe');
  assert.deepEqual(enabledRulesets, []);
  await setPrivacyLevel('medium');
  assert.deepEqual(enabledRulesets, []);
  await setGlobalProtection(true);
  assert.equal((await readProtection()).privacyLevel, 'medium');
  assert.equal((await readProtection()).partial, false);
});

test('una excepción de Severa es exacta, temporal y compatible con la pausa por pestaña', async () => {
  await assert.rejects(changeResourceException(1, 'example.test', '*.cdn.test', true), /invalidResourceDomain/);
  await changeResourceException(1, 'example.test', 'CDN.test.', true);
  await changeResourceException(1, 'example.test', 'cdn.test', true);
  await changeVisitPause(1, 'example.test', true);
  assert.equal(new Set(visitRules.map(({ id }) => id)).size, 2);
  assert.deepEqual((await readProtection()).exceptions, [{ tabId: 1, host: 'example.test', domain: 'cdn.test' }]);
  const pattern = new RegExp(visitRules[0].condition.regexFilter);
  assert.ok(pattern.test('https://cdn.test:8443/styles.css'));
  assert.ok(!pattern.test('https://a.cdn.test/styles.css'));
  await changeVisitPause(1, 'example.test', false);
  assert.equal((await readProtection()).exceptions.length, 1);
  await endVisitPause(1, 'example.test');
  assert.equal((await readProtection()).exceptions.length, 1);
  await endVisitPause(1, 'other.test');
  assert.deepEqual((await readProtection()).exceptions, []);
});
