'use strict';

// Single-source-of-truth adapter delegating all 2026 Belgium RVA/ONEM Ouderschapsverlof
// (2026-09-01 barema), optional Vlaamse Aanmoedigingspremie Zorgkrediet (2026-07-01),
// and simplified marginal net salary retention BigInt calculations to calculator-kit v1.1.0.
const BeOuderschapsverlofCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const P = DESCRIPTOR.params.be2026_09;

const LAW_META = Object.freeze({
  region: 'BE',
  jurisdiction: DESCRIPTOR.LAW_META.jurisdiction,
  taxYear: Number(DESCRIPTOR.LAW_META.taxYear),
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  effectiveTo: DESCRIPTOR.LAW_META.effectiveTo,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  timeZone: DESCRIPTOR.LAW_META.timeZone,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function isLawReviewDue(now = new Date()) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('isLawReviewDue requires a valid Date');
  }
  const parsedDue = CK.parseStrictIsoDate(LAW_META.reviewDue);
  if (parsedDue.status !== 'ok') {
    throw new Error(`Invalid LAW_META.reviewDue: ${LAW_META.reviewDue}`);
  }
  const dueIso = parsedDue.value.iso;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: LAW_META.timeZone || 'Europe/Brussels',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now).map(p => [p.type, p.value])
  );
  const localIso = `${parts.year}-${parts.month}-${parts.day}`;
  return localIso >= dueIso;
}

const MAX_SALARY_CENTS = Number(P.maxSalaryCents); // 5000000 (€50,000.00/mo)
const DEFAULT_EVAL_DATE = '2026-09-15';

const VALID_MODES = Object.freeze(['full', 'half', 'fifth', 'tenth']);
const VALID_FAMILY_STATUSES = Object.freeze(['standard', 'single_parent_elevated', 'single_intermediate']);
const VALID_BOOL_FLAGS = Object.freeze(['0', '1']);

const MAX_MONTHS_BY_MODE = Object.freeze({ full: 4, half: 8, fifth: 20, tenth: 40 });

const RUNTIME_STATE_ALLOWED_KEYS = Object.freeze([
  'mode',
  'familyStatus',
  'leaveMonths',
  'bornBefore20120308',
  'childAgeYears',
  'childDisabled',
  'seniorityMonths',
  'employerConsent',
  'includeFlemishPremie',
  'vlaamsGewestWorkplace',
  'remainingZorgkredietMonths',
  'includeFlemishSingleSupplement',
  'currentGrossCents',
  'currentNetCents',
  'marginalTaxRateBps'
]);
const RUNTIME_STATE_KEY_SET = new Set(RUNTIME_STATE_ALLOWED_KEYS);

const RUNTIME_DRAFT_ALLOWED_KEYS = Object.freeze([
  'leaveMonths',
  'childAgeYears',
  'seniorityMonths',
  'remainingZorgkredietMonths',
  'currentGrossEur',
  'currentNetEur',
  'marginalTaxRatePct'
]);
const RUNTIME_DRAFT_KEY_SET = new Set(RUNTIME_DRAFT_ALLOWED_KEYS);

const COMPUTE_INPUT_ALLOWED_KEYS = Object.freeze([
  ...RUNTIME_STATE_ALLOWED_KEYS,
  'currentGrossEur',
  'currentNetEur',
  'marginalTaxRatePct',
  'evaluationDate'
]);
const COMPUTE_INPUT_KEY_SET = new Set(COMPUTE_INPUT_ALLOWED_KEYS);

const OPTIONS_ALLOWED_KEYS = Object.freeze(['evaluationDate', 'now']);
const OPTIONS_KEY_SET = new Set(OPTIONS_ALLOWED_KEYS);

const HASH_ALLOWED_KEYS = Object.freeze([
  'm', 'fs', 'lm', 'b12', 'ca', 'cd', 'sm', 'ec',
  'vl', 'vg', 'zk', 'vs', 'cg', 'cn', 'mt'
]);
const HASH_KEY_SET = new Set(HASH_ALLOWED_KEYS);

const DEFAULT_STATE = Object.freeze({
  mode: 'fifth',
  familyStatus: 'standard',
  leaveMonths: 20,
  bornBefore20120308: '0',
  childAgeYears: 4,
  childDisabled: '0',
  seniorityMonths: 24,
  employerConsent: '0',
  includeFlemishPremie: '0',
  vlaamsGewestWorkplace: '1',
  remainingZorgkredietMonths: 12,
  includeFlemishSingleSupplement: '0',
  currentGrossCents: 400000,
  currentNetCents: 255000,
  marginalTaxRateBps: 5000
});

const SCENARIO_PRESETS = Object.freeze({
  fifthWednesdayOff: DEFAULT_STATE,
  singleParentFullVl: Object.freeze({
    ...DEFAULT_STATE,
    mode: 'full',
    familyStatus: 'single_parent_elevated',
    leaveMonths: 4,
    childAgeYears: 2,
    seniorityMonths: 18,
    includeFlemishPremie: '1',
    vlaamsGewestWorkplace: '1',
    remainingZorgkredietMonths: 12,
    currentGrossCents: 350000,
    currentNetCents: 235000,
    marginalTaxRateBps: 5000
  }),
  halfTime8m: Object.freeze({
    ...DEFAULT_STATE,
    mode: 'half',
    familyStatus: 'standard',
    leaveMonths: 8,
    childAgeYears: 6,
    seniorityMonths: 36,
    currentGrossCents: 360000,
    currentNetCents: 235000,
    marginalTaxRateBps: 4500
  }),
  tenthPre2012Disabled: Object.freeze({
    ...DEFAULT_STATE,
    mode: 'tenth',
    familyStatus: 'single_parent_elevated',
    leaveMonths: 40,
    bornBefore20120308: '1',
    childAgeYears: 15,
    childDisabled: '1',
    seniorityMonths: 60,
    employerConsent: '1',
    includeFlemishPremie: '1',
    vlaamsGewestWorkplace: '1',
    remainingZorgkredietMonths: 12,
    currentGrossCents: 380000,
    currentNetCents: 245000,
    marginalTaxRateBps: 5000
  })
});

function fmtEurCents(cents, lang = 'nl-BE') {
  const isNl = lang !== 'en';
  return CK.formatMinorCurrencyBigInt(cents, {
    digits: 2,
    decimal: isNl ? ',' : '.',
    group: isNl ? '.' : ',',
    symbol: '€',
    symbolPosition: 'prefix',
    space: '',
    signed: false
  });
}

function fmtSignedEurCents(cents, lang = 'nl-BE') {
  const isNl = lang !== 'en';
  return CK.formatMinorCurrencyBigInt(cents, {
    digits: 2,
    decimal: isNl ? ',' : '.',
    group: isNl ? '.' : ',',
    symbol: '€',
    symbolPosition: 'prefix',
    space: '',
    signed: true
  });
}

function fmtBpsPct(bps, lang = 'nl-BE') {
  const isNl = lang !== 'en';
  const s = CK.formatMinorCurrencyBigInt(bps, {
    digits: 2,
    decimal: isNl ? ',' : '.',
    group: '',
    symbol: '',
    signed: false
  });
  return `${s}%`;
}

function formatCentsForInput(cents) {
  return CK.formatMinorCurrencyBigInt(cents, {
    digits: 2,
    decimal: '.',
    group: '',
    symbol: '',
    signed: false
  });
}

function formatBpsForInput(bps) {
  return CK.formatMinorCurrencyBigInt(bps, {
    digits: 2,
    decimal: '.',
    group: '',
    symbol: '',
    signed: false
  });
}

function parseEurCentsStrict(raw, { min = 0, max = MAX_SALARY_CENTS } = {}) {
  if (raw === undefined || raw === null || typeof raw !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(raw, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function parsePctToBpsStrict(raw, { min = 0, max = 6500 } = {}) {
  if (raw === undefined || raw === null || typeof raw !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(raw, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function parseIntStrict(raw, { min = 0, max = 600 } = {}) {
  if (raw === undefined || raw === null) return null;
  const str = typeof raw === 'number' && Number.isSafeInteger(raw) ? String(raw) : raw;
  if (typeof str !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(str, {
    digits: 0,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function assertSafeIntInRange(val, min, max, label) {
  if (typeof val !== 'number' || !Number.isSafeInteger(val) || val < min || val > max) {
    throw new RangeError(`${label} must be a safe integer in [${min}, ${max}]`);
  }
  return val;
}

function normalizeStateRuntime(input = {}) {
  CK.assertPlainObjectKeys(input, RUNTIME_STATE_KEY_SET, {
    allowUndefinedValues: false,
    rejectAccessors: true,
    label: 'state'
  });
  const m = { ...DEFAULT_STATE, ...input };
  if (!VALID_MODES.includes(m.mode)) throw new RangeError(`Invalid mode: ${m.mode}`);
  if (!VALID_FAMILY_STATUSES.includes(m.familyStatus)) throw new RangeError(`Invalid familyStatus: ${m.familyStatus}`);
  for (const k of ['bornBefore20120308', 'childDisabled', 'employerConsent', 'includeFlemishPremie', 'vlaamsGewestWorkplace', 'includeFlemishSingleSupplement']) {
    if (!VALID_BOOL_FLAGS.includes(m[k])) throw new RangeError(`Invalid ${k}: ${m[k]}`);
  }
  assertSafeIntInRange(m.leaveMonths, 1, 40, 'leaveMonths');
  assertSafeIntInRange(m.childAgeYears, 0, 25, 'childAgeYears');
  assertSafeIntInRange(m.seniorityMonths, 0, 600, 'seniorityMonths');
  assertSafeIntInRange(m.remainingZorgkredietMonths, 0, 12, 'remainingZorgkredietMonths');
  assertSafeIntInRange(m.currentGrossCents, 0, MAX_SALARY_CENTS, 'currentGrossCents');
  assertSafeIntInRange(m.currentNetCents, 0, MAX_SALARY_CENTS, 'currentNetCents');
  assertSafeIntInRange(m.marginalTaxRateBps, 0, 6500, 'marginalTaxRateBps');

  return Object.freeze({
    mode: m.mode,
    familyStatus: m.familyStatus,
    leaveMonths: m.leaveMonths,
    bornBefore20120308: m.bornBefore20120308,
    childAgeYears: m.childAgeYears,
    childDisabled: m.childDisabled,
    seniorityMonths: m.seniorityMonths,
    employerConsent: m.employerConsent,
    includeFlemishPremie: m.includeFlemishPremie,
    vlaamsGewestWorkplace: m.vlaamsGewestWorkplace,
    remainingZorgkredietMonths: m.remainingZorgkredietMonths,
    includeFlemishSingleSupplement: m.includeFlemishSingleSupplement,
    currentGrossCents: m.currentGrossCents,
    currentNetCents: m.currentNetCents,
    marginalTaxRateBps: m.marginalTaxRateBps
  });
}

function encodeScenarioHash(stateInput) {
  const s = normalizeStateRuntime(stateInput);
  return '#' + [
    `m=${encodeURIComponent(s.mode)}`,
    `fs=${encodeURIComponent(s.familyStatus)}`,
    `lm=${encodeURIComponent(String(s.leaveMonths))}`,
    `b12=${encodeURIComponent(s.bornBefore20120308)}`,
    `ca=${encodeURIComponent(String(s.childAgeYears))}`,
    `cd=${encodeURIComponent(s.childDisabled)}`,
    `sm=${encodeURIComponent(String(s.seniorityMonths))}`,
    `ec=${encodeURIComponent(s.employerConsent)}`,
    `vl=${encodeURIComponent(s.includeFlemishPremie)}`,
    `vg=${encodeURIComponent(s.vlaamsGewestWorkplace)}`,
    `zk=${encodeURIComponent(String(s.remainingZorgkredietMonths))}`,
    `vs=${encodeURIComponent(s.includeFlemishSingleSupplement)}`,
    `cg=${encodeURIComponent(formatCentsForInput(s.currentGrossCents))}`,
    `cn=${encodeURIComponent(formatCentsForInput(s.currentNetCents))}`,
    `mt=${encodeURIComponent(formatBpsForInput(s.marginalTaxRateBps))}`
  ].join('&');
}

function parseScenarioHashStatus(rawHash) {
  const parsed = CK.parseStrictScenarioHash(rawHash, HASH_KEY_SET);
  if (parsed.status === 'empty') return { status: 'empty', state: null, reason: null };
  if (parsed.status !== 'valid') return { status: 'invalid', state: null, reason: parsed.reason || 'invalid-hash' };

  const p = parsed.params;
  const has = k => Object.prototype.hasOwnProperty.call(p, k);
  const next = { ...DEFAULT_STATE };

  if (has('m')) {
    if (!VALID_MODES.includes(p.m)) return { status: 'invalid', state: null, reason: 'invalid-mode' };
    next.mode = p.m;
  }
  if (has('fs')) {
    if (!VALID_FAMILY_STATUSES.includes(p.fs)) return { status: 'invalid', state: null, reason: 'invalid-family-status' };
    next.familyStatus = p.fs;
  }
  if (has('lm')) {
    const v = parseIntStrict(p.lm, { min: 1, max: 40 });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-leave-months' };
    next.leaveMonths = v;
  }
  for (const [hk, sk] of [
    ['b12', 'bornBefore20120308'],
    ['cd', 'childDisabled'],
    ['ec', 'employerConsent'],
    ['vl', 'includeFlemishPremie'],
    ['vg', 'vlaamsGewestWorkplace'],
    ['vs', 'includeFlemishSingleSupplement']
  ]) {
    if (has(hk)) {
      if (!VALID_BOOL_FLAGS.includes(p[hk])) return { status: 'invalid', state: null, reason: `invalid-${sk}` };
      next[sk] = p[hk];
    }
  }
  if (has('ca')) {
    const v = parseIntStrict(p.ca, { min: 0, max: 25 });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-child-age' };
    next.childAgeYears = v;
  }
  if (has('sm')) {
    const v = parseIntStrict(p.sm, { min: 0, max: 600 });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-seniority' };
    next.seniorityMonths = v;
  }
  if (has('zk')) {
    const v = parseIntStrict(p.zk, { min: 0, max: 12 });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-zorgkrediet-months' };
    next.remainingZorgkredietMonths = v;
  }
  if (has('cg')) {
    const v = parseEurCentsStrict(p.cg, { min: 0, max: MAX_SALARY_CENTS });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-current-gross' };
    next.currentGrossCents = v;
  }
  if (has('cn')) {
    const v = parseEurCentsStrict(p.cn, { min: 0, max: MAX_SALARY_CENTS });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-current-net' };
    next.currentNetCents = v;
  }
  if (has('mt')) {
    const v = parsePctToBpsStrict(p.mt, { min: 0, max: 6500 });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-marginal-rate' };
    next.marginalTaxRateBps = v;
  }

  return { status: 'valid', state: Object.freeze(next), reason: null };
}

function parseScenarioHash(rawHash) {
  const res = parseScenarioHashStatus(rawHash);
  return res.status === 'valid' ? res.state : null;
}

function failResult(errorField, reason) {
  return Object.freeze({
    ok: false,
    actionsAllowed: false,
    errorField: errorField || null,
    reason: reason || 'invalid-input'
  });
}

function resolveMoneyField(rawInput, eurKey, centsKey, maxCents, defaultCents) {
  const has = k => Object.prototype.hasOwnProperty.call(rawInput, k);
  if (has(eurKey) && has(centsKey)) {
    return { ok: false, field: eurKey, reason: `conflicting-${eurKey}-fields` };
  }
  if (has(centsKey)) {
    const v = rawInput[centsKey];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > maxCents) {
      return { ok: false, field: centsKey, reason: `invalid-${centsKey}` };
    }
    return { ok: true, str: formatCentsForInput(v), cents: v };
  }
  if (has(eurKey)) {
    const v = rawInput[eurKey];
    if (typeof v === 'string') {
      const parsed = parseEurCentsStrict(v, { min: 0, max: maxCents });
      if (parsed === null) return { ok: false, field: eurKey, reason: `invalid-${eurKey}` };
      return { ok: true, str: v, cents: parsed };
    }
    if (typeof v === 'number' && Number.isFinite(v)) {
      const minor = CK.roundMajorNumberToMinorBigInt(v, 2, 'HALF_UP');
      if (minor < 0n || minor > BigInt(maxCents)) {
        return { ok: false, field: eurKey, reason: `out-of-range-${eurKey}` };
      }
      return { ok: true, str: formatCentsForInput(minor), cents: Number(minor) };
    }
    return { ok: false, field: eurKey, reason: `invalid-${eurKey}` };
  }
  return { ok: true, str: formatCentsForInput(defaultCents), cents: defaultCents };
}

function resolveMarginalField(rawInput) {
  const has = k => Object.prototype.hasOwnProperty.call(rawInput, k);
  if (has('marginalTaxRatePct') && has('marginalTaxRateBps')) {
    return { ok: false, field: 'marginalTaxRatePct', reason: 'conflicting-marginal-rate-fields' };
  }
  if (has('marginalTaxRateBps')) {
    const v = rawInput.marginalTaxRateBps;
    const parsed = parseIntStrict(v, { min: 0, max: 6500 });
    if (parsed === null) return { ok: false, field: 'marginalTaxRateBps', reason: 'invalid-marginalTaxRateBps' };
    return { ok: true, str: String(parsed), bps: parsed };
  }
  if (has('marginalTaxRatePct')) {
    const v = rawInput.marginalTaxRatePct;
    if (typeof v === 'string') {
      const parsed = parsePctToBpsStrict(v, { min: 0, max: 6500 });
      if (parsed === null) return { ok: false, field: 'marginalTaxRatePct', reason: 'invalid-marginalTaxRatePct' };
      return { ok: true, str: String(parsed), bps: parsed };
    }
    if (typeof v === 'number' && Number.isFinite(v)) {
      const bps = CK.roundMajorNumberToMinorBigInt(v, 2, 'HALF_UP');
      if (bps < 0n || bps > 6500n) return { ok: false, field: 'marginalTaxRatePct', reason: 'out-of-range-marginalTaxRatePct' };
      return { ok: true, str: String(bps), bps: Number(bps) };
    }
    return { ok: false, field: 'marginalTaxRatePct', reason: 'invalid-marginalTaxRatePct' };
  }
  return { ok: true, str: String(DEFAULT_STATE.marginalTaxRateBps), bps: DEFAULT_STATE.marginalTaxRateBps };
}

function resolveIntField(rawInput, key, min, max, defaultVal) {
  if (!Object.prototype.hasOwnProperty.call(rawInput, key)) {
    return { ok: true, str: String(defaultVal), num: defaultVal };
  }
  const parsed = parseIntStrict(rawInput[key], { min, max });
  if (parsed === null) return { ok: false, field: key, reason: `invalid-${key}` };
  return { ok: true, str: String(parsed), num: parsed };
}

function blockMultipleFor(mode, employerConsent) {
  if (mode === 'full') return 1;
  if (mode === 'half') return employerConsent === '1' ? 1 : 2;
  if (mode === 'fifth') return 5;
  return 10;
}

function computeBeOuderschapsverlof(rawInput = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(rawInput, COMPUTE_INPUT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'input'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(null, err.message);
  }

  const dateRes = CK.resolveEvaluationDateStrict(rawInput.evaluationDate, options.evaluationDate, DEFAULT_EVAL_DATE);
  if (!dateRes.ok) return failResult('evaluationDate', dateRes.reason);

  const has = k => Object.prototype.hasOwnProperty.call(rawInput, k);
  const mode = has('mode') ? rawInput.mode : DEFAULT_STATE.mode;
  if (!VALID_MODES.includes(mode)) return failResult('mode', 'invalid-mode');
  const familyStatus = has('familyStatus') ? rawInput.familyStatus : DEFAULT_STATE.familyStatus;
  if (!VALID_FAMILY_STATUSES.includes(familyStatus)) return failResult('familyStatus', 'invalid-familyStatus');

  const flags = {};
  for (const k of ['bornBefore20120308', 'childDisabled', 'employerConsent', 'includeFlemishPremie', 'vlaamsGewestWorkplace', 'includeFlemishSingleSupplement']) {
    const val = has(k) ? rawInput[k] : DEFAULT_STATE[k];
    if (!VALID_BOOL_FLAGS.includes(val)) return failResult(k, `invalid-${k}`);
    flags[k] = val;
  }

  const lm = resolveIntField(rawInput, 'leaveMonths', 1, 40, DEFAULT_STATE.leaveMonths);
  if (!lm.ok) return failResult(lm.field, lm.reason);
  const ca = resolveIntField(rawInput, 'childAgeYears', 0, 25, DEFAULT_STATE.childAgeYears);
  if (!ca.ok) return failResult(ca.field, ca.reason);
  const sm = resolveIntField(rawInput, 'seniorityMonths', 0, 600, DEFAULT_STATE.seniorityMonths);
  if (!sm.ok) return failResult(sm.field, sm.reason);
  const zk = resolveIntField(rawInput, 'remainingZorgkredietMonths', 0, 12, DEFAULT_STATE.remainingZorgkredietMonths);
  if (!zk.ok) return failResult(zk.field, zk.reason);

  const cg = resolveMoneyField(rawInput, 'currentGrossEur', 'currentGrossCents', MAX_SALARY_CENTS, DEFAULT_STATE.currentGrossCents);
  if (!cg.ok) return failResult(cg.field, cg.reason);
  const cn = resolveMoneyField(rawInput, 'currentNetEur', 'currentNetCents', MAX_SALARY_CENTS, DEFAULT_STATE.currentNetCents);
  if (!cn.ok) return failResult(cn.field, cn.reason);
  const mt = resolveMarginalField(rawInput);
  if (!mt.ok) return failResult(mt.field, mt.reason);

  // Strict cross-field guards (mirrored inside descriptor.json — never silently clamp!)
  if (cn.cents > cg.cents) {
    return failResult('currentNetEur', 'net-exceeds-gross');
  }
  const maxLeave = MAX_MONTHS_BY_MODE[mode];
  if (lm.num > maxLeave) {
    return failResult('leaveMonths', 'leave-months-exceed-mode-max');
  }
  const blockMult = blockMultipleFor(mode, flags.employerConsent);
  if (lm.num % blockMult !== 0) {
    return failResult('leaveMonths', 'leave-months-invalid-block-multiple');
  }

  const engineInput = {
    mode,
    familyStatus,
    leaveMonths: lm.str,
    bornBefore20120308: flags.bornBefore20120308,
    childAgeYears: ca.str,
    childDisabled: flags.childDisabled,
    seniorityMonths: sm.str,
    employerConsent: flags.employerConsent,
    includeFlemishPremie: flags.includeFlemishPremie,
    vlaamsGewestWorkplace: flags.vlaamsGewestWorkplace,
    remainingZorgkredietMonths: zk.str,
    includeFlemishSingleSupplement: flags.includeFlemishSingleSupplement,
    currentGrossEur: cg.str,
    currentNetEur: cn.str,
    marginalTaxRateBps: mt.str
  };

  const res = kitEngine.evaluate(engineInput, { evaluationDate: dateRes.date });
  if (!res.actionsAllowed) {
    return failResult(res.errorField, res.reason);
  }

  const out = res.snapshot.outputs;
  const toNum = v => (typeof v === 'bigint' ? Number(v) : v);

  let eligibilityCode = 'ELIGIBLE';
  if (!out.ageEligible) eligibilityCode = 'INELIGIBLE_CHILD_AGE';
  else if (!out.seniorityEligible) eligibilityCode = 'INELIGIBLE_SENIORITY';
  else if (!out.consentEligible) eligibilityCode = 'INELIGIBLE_EMPLOYER_CONSENT';

  return Object.freeze({
    ok: true,
    actionsAllowed: true,
    errorField: null,
    reason: null,
    ruleSetId: res.ruleSetId,
    evaluationDate: dateRes.date,
    mode,
    familyStatus,
    leaveMonths: lm.num,
    blockMultiple: blockMult,
    eligible: Boolean(out.eligible),
    ageEligible: Boolean(out.ageEligible),
    seniorityEligible: Boolean(out.seniorityEligible),
    consentEligible: Boolean(out.consentEligible),
    eligibilityCode,
    maxLeaveMonths: toNum(out.maxLeaveMonths),
    paidRvaCapMonths: toNum(out.paidRvaCapMonths),
    paidRvaMonths: toNum(out.paidRvaMonths),
    unpaidLeaveMonths: toNum(out.unpaidLeaveMonths),
    fteTenthsUsed: toNum(out.fteTenthsUsed),
    rvaMonthlyGrossCents: toNum(out.rvaMonthlyGrossCents),
    rvaMonthlyNetCents: toNum(out.rvaMonthlyNetCents),
    rvaMonthlyTaxCents: toNum(out.rvaMonthlyTaxCents),
    rvaTotalGrossCents: toNum(out.rvaTotalGrossCents),
    rvaTotalNetCents: toNum(out.rvaTotalNetCents),
    vlaamseMonths: toNum(out.vlaamseMonths),
    vlaamseMonthlyGrossCents: toNum(out.vlaamseMonthlyGrossCents),
    vlaamseMonthlyNetCents: toNum(out.vlaamseMonthlyNetCents),
    vlaamseTotalGrossCents: toNum(out.vlaamseTotalGrossCents),
    vlaamseTotalNetCents: toNum(out.vlaamseTotalNetCents),
    totalBenefitsNetCents: toNum(out.totalBenefitsNetCents),
    grossSalaryDropCents: toNum(out.grossSalaryDropCents),
    estimatedNetSalaryDropCents: toNum(out.estimatedNetSalaryDropCents),
    estimatedReducedWorkNetCents: toNum(out.estimatedReducedWorkNetCents),
    combinedMonthlyNetRvaOnlyCents: toNum(out.combinedMonthlyNetRvaOnlyCents),
    combinedMonthlyNetWithVlaamseCents: toNum(out.combinedMonthlyNetWithVlaamseCents),
    netMonthlyGapCents: toNum(out.netMonthlyGapCents),
    totalLeaveNetIncomeCents: toNum(out.totalLeaveNetIncomeCents),
    netRetentionAvailable: Boolean(out.netRetentionAvailable),
    netRetentionBps: toNum(out.netRetentionBps),
    singleParentAgeBoundaryWarning: Boolean(out.singleParentAgeBoundaryWarning),
    snapshot: res.snapshot
  });
}

function evaluateRuntimeWithDrafts(stateInput = {}, drafts = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(stateInput, RUNTIME_STATE_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'state'
    });
    CK.assertPlainObjectKeys(drafts, RUNTIME_DRAFT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'drafts'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(null, err.message);
  }

  let norm;
  try {
    norm = normalizeStateRuntime(stateInput);
  } catch (err) {
    return failResult(null, err.message);
  }

  const has = k => Object.prototype.hasOwnProperty.call(drafts, k);
  const ci = {
    mode: norm.mode,
    familyStatus: norm.familyStatus,
    bornBefore20120308: norm.bornBefore20120308,
    childDisabled: norm.childDisabled,
    employerConsent: norm.employerConsent,
    includeFlemishPremie: norm.includeFlemishPremie,
    vlaamsGewestWorkplace: norm.vlaamsGewestWorkplace,
    includeFlemishSingleSupplement: norm.includeFlemishSingleSupplement,
    leaveMonths: has('leaveMonths') ? drafts.leaveMonths : norm.leaveMonths,
    childAgeYears: has('childAgeYears') ? drafts.childAgeYears : norm.childAgeYears,
    seniorityMonths: has('seniorityMonths') ? drafts.seniorityMonths : norm.seniorityMonths,
    remainingZorgkredietMonths: has('remainingZorgkredietMonths') ? drafts.remainingZorgkredietMonths : norm.remainingZorgkredietMonths
  };

  if (has('currentGrossEur')) ci.currentGrossEur = drafts.currentGrossEur;
  else ci.currentGrossCents = norm.currentGrossCents;

  if (has('currentNetEur')) ci.currentNetEur = drafts.currentNetEur;
  else ci.currentNetCents = norm.currentNetCents;

  if (has('marginalTaxRatePct')) ci.marginalTaxRatePct = drafts.marginalTaxRatePct;
  else ci.marginalTaxRateBps = norm.marginalTaxRateBps;

  return computeBeOuderschapsverlof(ci, options);
}

const api = Object.freeze({
  LAW_META,
  isLawReviewDue,
  MAX_SALARY_CENTS,
  MAX_MONTHS_BY_MODE,
  VALID_MODES,
  VALID_FAMILY_STATUSES,
  VALID_BOOL_FLAGS,
  DEFAULT_STATE,
  SCENARIO_PRESETS,
  fmtEurCents,
  fmtSignedEurCents,
  fmtBpsPct,
  formatCentsForInput,
  formatBpsForInput,
  parseEurCentsStrict,
  parsePctToBpsStrict,
  parseIntStrict,
  normalizeStateRuntime,
  encodeScenarioHash,
  parseScenarioHash,
  parseScenarioHashStatus,
  computeBeOuderschapsverlof,
  evaluateRuntimeWithDrafts
});

if (isNodeCjs) {
  module.exports = api;
}
return api;
})();
