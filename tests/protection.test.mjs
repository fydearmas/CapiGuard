import assert from 'node:assert/strict';
import test from 'node:test';

const filters = ['tracker_rules', 'easylist', 'easyprivacy', 'reputation'];
let visitRules = [];
let dynamicRules = [];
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
    getDynamicRules: async ({ ruleIds } = {}) => dynamicRules.filter(({ id }) => !ruleIds || ruleIds.includes(id)),
    updateDynamicRules: async ({ addRules = [], removeRuleIds = [] }) => {
      dynamicRules = [...dynamicRules.filter(({ id }) => !removeRuleIds.includes(id)), ...addRules];
    },
    getSessionRules: async ({ ruleIds } = {}) => visitRules.filter(({ id }) => !ruleIds || ruleIds.includes(id)),
    updateSessionRules: async ({ addRules = [], removeRuleIds = [] }) => {
      visitRules = [...visitRules.filter(({ id }) => !removeRuleIds.includes(id)), ...addRules];
    },
  },
};
const {
  changeResourceException, changeScriptBlock, changeVisitPause, endVisitPause, isPrivacyLevel, isScriptBlockRule, pagePolicy, readProtection,
  setGlobalProtection, setPrivacyLevel, setRegionalProtection, setSiteLevel
} = await import('../background/protection.js');

test('la pausa temporal pertenece a una pestaña y termina al cambiar de dominio', async () => {
  await changeVisitPause(17, 'example.test.', true);
  const protection = await readProtection();
  assert.deepEqual(pagePolicy(protection, 'example.test', 17), { enabled: false, pause: null, visitPaused: true, level: "moderate", override: null });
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
  assert.ok(dynamicRules.some(rule => rule.priority === 3));
  assert.ok(!dynamicRules.some(rule => rule.priority === 1));
  await setPrivacyLevel('severe');
  assert.ok(filters.every(id => enabledRulesets.includes(id)));
  assert.ok(dynamicRules.some(rule => rule.priority === 1));

  await setGlobalProtection(false);
  assert.equal((await readProtection()).privacyLevelPreferred, 'severe');
  assert.deepEqual(enabledRulesets, []);
  assert.deepEqual(dynamicRules, []);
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

test('el dominio más específico gana y el nivel heredado vuelve al borrar la preferencia', async () => {
  await setPrivacyLevel('severe');
  await setSiteLevel('example.test', 'moderate');
  await setSiteLevel('sub.example.test', 'medium');
  const policy = await readProtection();
  assert.equal(pagePolicy(policy, 'nested.sub.example.test', 1).level, 'medium');
  assert.equal(pagePolicy(policy, 'www.example.test', 1).level, 'moderate');
  assert.equal(pagePolicy(policy, 'elsewhere.test', 1).level, 'severe');
  assert.ok(dynamicRules.some(rule => rule.priority === 1 && rule.condition.excludedTopDomains.includes('example.test')));
  assert.ok(dynamicRules.some(rule => rule.action.type === 'redirect' &&
    rule.condition.requestDomains?.[0] === 'sub.example.test'));
  rejectPreference = true;
  try {
    await assert.rejects(setSiteLevel('example.test', 'severe'), /fallo de escritura/);
    assert.equal(pagePolicy(await readProtection(), 'www.example.test', 1).level, 'moderate');
    assert.equal((await readProtection()).partial, false);
  } finally {
    rejectPreference = false;
  }
  await setSiteLevel('sub.example.test', null);
  assert.equal(pagePolicy(await readProtection(), 'sub.example.test', 1).level, 'moderate');
  await setSiteLevel('example.test', null);
  assert.equal(pagePolicy(await readProtection(), 'sub.example.test', 1).level, 'severe');
  assert.ok(dynamicRules.every(rule => !rule.condition.excludedTopDomains && !rule.condition.excludedRequestDomains));
});

test('una regla de script guarda una ruta exacta, acompaña a la protección y puede deshacerse', async () => {
  const origin = 'https://example.test:8443';
  const path = '/js/banner.js';
  for (const invalid of ['//other.test/x.js', '/a/../x.js', '/x.*.js', '/x.js?token=test']) {
    await assert.rejects(changeScriptBlock(origin, invalid, true), /scriptBlockInvalid/);
  }
  await changeScriptBlock(origin, path, true);
  await changeScriptBlock(origin, path, true);
  assert.deepEqual((await readProtection()).scriptBlocks, [{ origin, path, registered: true }]);
  const [rule] = dynamicRules.filter(({ id }) => isScriptBlockRule(id));
  assert.equal(dynamicRules.filter(({ id }) => isScriptBlockRule(id)).length, 1);
  const condition = rule.condition;
  assert.deepEqual(condition.topDomains, ['example.test']);
  assert.deepEqual(condition.initiatorDomains, ['example.test']);
  assert.deepEqual(condition.resourceTypes, ['script']);
  const pattern = new RegExp(condition.regexFilter);
  assert.ok(pattern.test(origin + path + '?v=2'));
  for (const other of ['http://example.test:8443/js/banner.js', 'https://example.test/js/banner.js',
    'https://sub.example.test:8443/js/banner.js', origin + '/js/banner.js.map', origin + '/js/bannerXjs']) {
    assert.ok(!pattern.test(other), other);
  }
  rejectPreference = true;
  try {
    await assert.rejects(changeScriptBlock(origin, path, false), /fallo de escritura/);
    assert.ok(dynamicRules.some(({ id }) => isScriptBlockRule(id)));
    assert.equal((await readProtection()).partial, false);
  } finally {
    rejectPreference = false;
  }
  await setGlobalProtection(false);
  assert.ok(!dynamicRules.some(({ id }) => isScriptBlockRule(id)));
  assert.deepEqual((await readProtection()).scriptBlocks, [{ origin, path, registered: false }]);
  await setGlobalProtection(true);
  assert.ok(dynamicRules.some(({ id }) => isScriptBlockRule(id)));
  await changeScriptBlock(origin, path, false);
  assert.ok(!dynamicRules.some(({ id }) => isScriptBlockRule(id)));
  assert.deepEqual((await readProtection()).scriptBlocks, []);
});
