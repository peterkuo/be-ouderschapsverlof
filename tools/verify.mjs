import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';
import { loadProfile } from './test-profile.mjs';

const require = createRequire(import.meta.url);
const { messages, detectLanguage, matchLanguage } = require('../locales.js');
const {
  LAW_META,
  isLawReviewDue,
  fmtEurCents,
  fmtSignedEurCents,
  fmtBpsPct,
  formatCentsForInput,
  parseEurCentsStrict,
  parsePctToBpsStrict,
  parseIntStrict,
  normalizeStateRuntime,
  parseScenarioHash,
  parseScenarioHashStatus,
  encodeScenarioHash,
  evaluateRuntimeWithDrafts,
  computeBeOuderschapsverlof
} = require('../app.js');

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('R219 test scope is versioned, linked and confirmed', t => {
  const plan = loadProfile(process.cwd());
  assert.ok(!plan.reasons.includes('missing'), 'Restore tools/test-profile.json');
  assert.match(read('docs/HANDOFF.md'), /\]\(\.\.\/tools\/test-profile\.json\)/);
  if (plan.status !== 'planned') t.diagnostic('R219 scope pending.');
});

test('manual update instructions, static traceRuleVal = —, and offline bundle invariants', () => {
  const page = read('index.html');
  assert.match(page, /<html\b[^>]*\blang="nl-BE"[^>]*\bdata-region="BE"/);
  assert.match(page, /<code id="traceRuleVal"[^>]*>—<\/code>/);
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('bilingual nl-BE and en dictionaries are complete and fall back safely', () => {
  assert.deepEqual(Object.keys(messages), ['nl-BE', 'en']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages['nl-BE'])) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(matchLanguage('nl-BE'), 'nl-BE');
  assert.equal(matchLanguage('nl-NL'), 'nl-BE');
  assert.equal(matchLanguage('en-GB'), 'en');
  assert.equal(detectLanguage(['fr-BE']), 'nl-BE');
});

test('all 30 independent-hand-calculation Oracles in tools/oracles/index.json match computeBeOuderschapsverlof exactly', () => {
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  assert.equal(oracleDoc.cases.length, 30);
  for (const c of oracleDoc.cases) {
    assert.equal(c.origin, 'independent-hand-calculation', c.id);
    const res = computeBeOuderschapsverlof(c.input, { evaluationDate: c.evaluationDate });
    assert.equal(res.ok, true, `${c.id} should evaluate ok (got ${res.reason})`);
    assert.equal(res.ruleSetId, c.ruleVersion, `${c.id}.ruleSetId`);
    for (const [k, exp] of Object.entries(c.expected)) {
      const actual = res[k];
      if (typeof exp === 'boolean') {
        assert.equal(actual, exp, `${c.id}.${k}`);
      } else {
        assert.equal(String(actual), String(exp), `${c.id}.${k}`);
      }
    }
  }
});

test('strict API validation, cross-field contradiction rejection (never silently clamp), and EUR formatters', () => {
  for (const badVal of ['400000', '4000.00', ['400000'], 40.5, null, true, NaN, -1, 5000001]) {
    const r = computeBeOuderschapsverlof({ currentGrossCents: badVal });
    assert.equal(r.ok, false, `should reject currentGrossCents=${JSON.stringify(badVal)}`);
    assert.equal(r.actionsAllowed, false);
    assert.equal(r.errorField, 'currentGrossCents');
  }

  // Conflicting *Eur + *Cents / *Pct + *Bps rejected
  assert.equal(computeBeOuderschapsverlof({ currentGrossEur: '4000.00', currentGrossCents: 400000 }).ok, false);
  assert.equal(computeBeOuderschapsverlof({ currentNetEur: '2550.00', currentNetCents: 255000 }).ok, false);
  assert.equal(computeBeOuderschapsverlof({ marginalTaxRatePct: '50.00', marginalTaxRateBps: 5000 }).ok, false);

  // Unknown, undefined, non-enumerable, Symbol keys rejected
  for (const badObj of [{ foo: 1 }, { taxYear: 2026 }]) {
    assert.equal(computeBeOuderschapsverlof(badObj).ok, false);
    assert.equal(evaluateRuntimeWithDrafts(badObj, {}).ok, false);
    assert.equal(evaluateRuntimeWithDrafts({}, badObj).ok, false);
    assert.throws(() => normalizeStateRuntime(badObj), TypeError);
    assert.throws(() => encodeScenarioHash(badObj), TypeError);
  }
  assert.equal(computeBeOuderschapsverlof({ currentGrossCents: undefined }).ok, false);
  const nonEnum = {};
  Object.defineProperty(nonEnum, 'leaveMonths', { value: 20, enumerable: false });
  assert.equal(computeBeOuderschapsverlof(nonEnum).ok, false);
  assert.equal(computeBeOuderschapsverlof({ [Symbol('x')]: 1 }).ok, false);

  // Cross-field contradictions strictly rejected (mirrored in descriptor.json!)
  assert.equal(computeBeOuderschapsverlof({ currentGrossCents: 200000, currentNetCents: 250000 }).reason, 'net-exceeds-gross');
  assert.equal(computeBeOuderschapsverlof({ mode: 'full', leaveMonths: 5 }).reason, 'leave-months-exceed-mode-max');
  assert.equal(computeBeOuderschapsverlof({ mode: 'half', leaveMonths: 9 }).reason, 'leave-months-exceed-mode-max');
  assert.equal(computeBeOuderschapsverlof({ mode: 'fifth', leaveMonths: 25 }).reason, 'leave-months-exceed-mode-max');
  assert.equal(computeBeOuderschapsverlof({ mode: 'half', leaveMonths: 3, employerConsent: '0' }).reason, 'leave-months-invalid-block-multiple');
  assert.equal(computeBeOuderschapsverlof({ mode: 'half', leaveMonths: 3, employerConsent: '1' }).ok, true);
  assert.equal(computeBeOuderschapsverlof({ mode: 'fifth', leaveMonths: 7 }).reason, 'leave-months-invalid-block-multiple');
  assert.equal(computeBeOuderschapsverlof({ mode: 'tenth', leaveMonths: 15, employerConsent: '1' }).reason, 'leave-months-invalid-block-multiple');

  // P1-04: Conservative single-parent age-boundary warning (11y + 11m + 10m = 153 > 144 -> true!)
  const ageWarn11_10 = computeBeOuderschapsverlof({
    mode: 'fifth', familyStatus: 'single_parent_elevated', leaveMonths: 10, childAgeYears: 11, childDisabled: '0'
  });
  assert.equal(ageWarn11_10.ok, true);
  assert.equal(ageWarn11_10.singleParentAgeBoundaryWarning, true);
  const ageSafe11_1 = computeBeOuderschapsverlof({
    mode: 'full', familyStatus: 'single_parent_elevated', leaveMonths: 1, childAgeYears: 11, childDisabled: '0'
  });
  assert.equal(ageSafe11_1.singleParentAgeBoundaryWarning, false);

  // Exact BigInt EUR formatters
  assert.equal(fmtEurCents(230179, 'nl-BE'), '€2.301,79');
  assert.equal(fmtEurCents(230179, 'en'), '€2,301.79');
  assert.equal(fmtSignedEurCents(-24821, 'nl-BE'), '−€248,21');
  assert.equal(fmtSignedEurCents(119, 'en'), '+€1.19');
  assert.equal(fmtBpsPct(9027, 'nl-BE'), '90,27%');
  assert.equal(fmtBpsPct(9027, 'en'), '90.27%');
  assert.equal(formatCentsForInput(400000), '4000.00');
  assert.equal(parseEurCentsStrict('4000.00'), 400000);
  assert.equal(parseEurCentsStrict('4,000.00'), null);
  assert.equal(parsePctToBpsStrict('50.00'), 5000);
  assert.equal(parsePctToBpsStrict('65.01'), null);
  assert.equal(parseIntStrict('20', { min: 1, max: 40 }), 20);
  assert.equal(parseIntStrict('20.5', { min: 1, max: 40 }), null);
});

test('strict scenario hash round-trip, malformed hash rejection, and empty-# recovery', () => {
  const hash = encodeScenarioHash({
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
    includeFlemishSingleSupplement: '0',
    currentGrossCents: 380000,
    currentNetCents: 245000,
    marginalTaxRateBps: 5000
  });
  const parsed = parseScenarioHashStatus(hash);
  assert.equal(parsed.status, 'valid');
  assert.equal(parsed.state.mode, 'tenth');
  assert.equal(parsed.state.bornBefore20120308, '1');
  assert.deepEqual(parseScenarioHash(hash), parsed.state);

  assert.equal(parseScenarioHashStatus('').status, 'empty');
  assert.equal(parseScenarioHashStatus('#').status, 'empty');

  for (const bad of ['#?m=fifth', '#m=fifth&&lm=20', '#m=fifth&m=full', '#bogus=1', '#cg=4,000.00', '#lm=41', '#mt=66.00']) {
    assert.equal(parseScenarioHashStatus(bad).status, 'invalid', `should reject ${bad}`);
    assert.equal(parseScenarioHash(bad), null);
  }
});

test('LAW_META & Europe/Brussels reviewDue boundary + directory/preview/offline/sw checks', () => {
  assert.equal(LAW_META.region, 'BE');
  assert.equal(LAW_META.timeZone, 'Europe/Brussels');
  assert.equal(LAW_META.reviewDue, '2027-02-01');
  // CET (UTC+1) in Jan/Feb: 2027-01-31T22:59Z is 23:59 CET; 2027-01-31T23:01Z is 2027-02-01 00:01 CET
  assert.equal(isLawReviewDue(new Date('2027-01-31T22:59:00Z')), false);
  assert.equal(isLawReviewDue(new Date('2027-01-31T23:01:00Z')), true);

  validateDirectoryNames(JSON.parse(read('tools/directory-names.json')));
  assert.equal(isAllowedPreviewFile('index.html'), true);
  assert.equal(isAllowedPreviewFile('calc.js'), true);
  assert.equal(isAllowedPreviewFile('../secret'), false);

  const off = read('offline.html');
  assert.equal(off, offlineHTML(), 'Rebuild offline.html with node tools/offline.mjs');
  assert.ok(fixedHTML(off, 'v002', read('LICENSE')).includes('be-ouderschapsverlof'));

  const files = new Set();
  const selfObj = { registration: { scope: 'https://example.org/be-ouderschapsverlof/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self: selfObj, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
    if (url === './offline.html' || url === './history/' || url === './LICENSE') continue;
    assert.ok(files.has(url), url);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.ok(new RegExp(`(['"\`#])${escaped}\\b`).test(scripts), `Orphan <${tag} id="${id}"> in index.html`);
  }
});

test('real app.js lifecycle: 0 writes pre-opt-in (incl. lang switch), 2-tab OPTIN_GEN_KEY fence, QuotaExceededError rollback, corrupt-storage fence & conflict dismiss, clean share + AbortError', async () => {
  const html = read('index.html');
  const makeEnv = (initialStorage = [], { quotaFailOnKey = null, throwOnGetItem = false } = {}) => {
    const nodes = new Map();
    for (const [, tag, id] of html.matchAll(/<([a-z0-9-]+)\b[^>]*\bid="([^"]+)"/gi)) {
      if (nodes.has(id)) continue;
      const listeners = new Map();
      const classes = new Set();
      const attrs = new Map();
      const node = {
        id,
        tagName: tag.toUpperCase(),
        value: '',
        textContent: '',
        innerHTML: '',
        hidden: id === 'storageBanner' || id === 'errorBanner' || id === 'validationMsg' || id === 'policyNotice' || id === 'dismissStorageBtn',
        disabled: false,
        open: false,
        dataset: {},
        style: {},
        classList: {
          add: c => classes.add(c),
          remove: c => classes.delete(c),
          toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
          contains: c => classes.has(c)
        },
        setAttribute: (k, v) => attrs.set(k, String(v)),
        getAttribute: k => attrs.get(k) ?? null,
        removeAttribute: k => attrs.delete(k),
        addEventListener: (ev, fn) => {
          if (!listeners.has(ev)) listeners.set(ev, []);
          listeners.get(ev).push(fn);
        },
        dispatch(ev) {
          if (typeof node['on' + ev] === 'function') node['on' + ev]({ target: node, preventDefault() {} });
          for (const fn of listeners.get(ev) || []) fn({ target: node, preventDefault() {} });
        },
        showModal() { node.open = true; },
        close() { node.open = false; },
        querySelector: () => null
      };
      nodes.set(id, node);
    }

    const winListeners = new Map();
    const storageMap = new Map(initialStorage);
    let storageWriteCount = 0;
    let activeQuotaKey = quotaFailOnKey;
    let activeThrowGet = throwOnGetItem;
    const clipboardWrites = [];
    const shareCalls = [];
    let shareThrowAbort = false;
    const csvDownloads = [];
    let printCount = 0;
    const loc = {
      href: 'https://peterkuo.github.io/be-ouderschapsverlof/?utm=1#old=1',
      hash: '',
      search: '?utm=1',
      pathname: '/be-ouderschapsverlof/',
      protocol: 'https:',
      origin: 'https://peterkuo.github.io'
    };

    const ctx = {
      RELEASE: 'v001',
      console,
      crypto: { randomUUID: () => `uuid-${Math.random().toString(36).slice(2, 10)}` },
      setTimeout,
      clearTimeout,
      Blob,
      URL: Object.assign(URL, {
        createObjectURL: blob => { csvDownloads.push(blob); return 'blob:mock-csv'; },
        revokeObjectURL: () => {}
      }),
      URLSearchParams,
      location: loc,
      history: { state: null, replaceState(_s, _t, u) { if (typeof u === 'string' && !u.includes('#')) loc.hash = ''; } },
      navigator: {
        languages: ['nl-BE'],
        language: 'nl-BE',
        clipboard: { writeText: async txt => { clipboardWrites.push(txt); } },
        share: async payload => {
          shareCalls.push(payload);
          if (shareThrowAbort) {
            const e = new Error('Cancelled');
            e.name = 'AbortError';
            throw e;
          }
        }
      },
      localStorage: {
        getItem: k => {
          if (activeThrowGet) throw new Error('SecurityError');
          return storageMap.has(k) ? storageMap.get(k) : null;
        },
        setItem: (k, v) => {
          if (activeQuotaKey && k === activeQuotaKey) {
            const err = new Error('QuotaExceededError');
            err.name = 'QuotaExceededError';
            throw err;
          }
          storageWriteCount += 1;
          storageMap.set(k, String(v));
        },
        removeItem: k => storageMap.delete(k)
      },
      document: {
        title: 'Ouderschapsverlof & RVA Uitkering',
        documentElement: { lang: 'nl-BE', dir: 'ltr' },
        body: { append: () => {}, appendChild: () => {} },
        getElementById: id => nodes.get(id) || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: tag => ({ tagName: tag.toUpperCase(), href: '', download: '', style: {}, setAttribute(k, v) { this[k] = v; }, click() { csvDownloads.push(this.download); }, remove() {} }),
        addEventListener: () => {}
      },
      window: null
    };
    ctx.window = {
      location: loc,
      addEventListener(ev, fn) {
        if (!winListeners.has(ev)) winListeners.set(ev, []);
        winListeners.get(ev).push(fn);
      },
      dispatch(ev) { for (const fn of winListeners.get(ev) || []) fn({ target: ctx.window }); },
      print() { printCount += 1; }
    };
    ctx.print = () => { printCount += 1; };
    ctx.globalThis = ctx;
    ctx.self = ctx;

    for (const file of ['locales.js', 'calc-kit.js', 'calc-descriptor.js', 'calc.js', 'app.js']) {
      runInNewContext(read(file), ctx, { filename: file });
    }
    return {
      nodes, ctx, loc, storageMap, clipboardWrites, shareCalls, csvDownloads,
      getStorageWriteCount: () => storageWriteCount,
      setShareAbort: v => { shareThrowAbort = v; },
      setQuotaKey: k => { activeQuotaKey = k; },
      setThrowGet: v => { activeThrowGet = v; },
      getPrintCount: () => printCount
    };
  };

  const env = makeEnv();
  const { nodes, ctx, loc, storageMap, clipboardWrites, shareCalls, csvDownloads } = env;

  // 1. 0 localStorage writes before opt-in — INCLUDING language switch!
  assert.equal(env.getStorageWriteCount(), 0);
  assert.equal(nodes.get('heroTotalOut').textContent, '€2.301,79');
  assert.equal(nodes.get('traceRuleVal').textContent, 'be-rva-2026-09 · 1/5');

  nodes.get('langBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€2,301.79');
  assert.equal(env.getStorageWriteCount(), 0, 'Language switch must NOT write localStorage pre-opt-in');
  nodes.get('langBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€2.301,79');

  // Preset switch still 0 writes
  nodes.get('presetSingleFullBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€1.886,11');
  assert.equal(env.getStorageWriteCount(), 0);

  // 2. Active money input mid-typing preservation
  const grossEl = nodes.get('currentGrossIn');
  grossEl.dispatch('focus');
  for (const step of ['4', '40', '400', '4000', '4000.', '4000.5', '4000.50']) {
    grossEl.value = step;
    grossEl.dispatch('input');
    assert.equal(grossEl.value, step);
  }
  grossEl.dispatch('blur');
  assert.equal(grossEl.value, '4000.50');

  // 3. Invalid draft retracts outputs & stays preserved across select change
  grossEl.value = 'abc';
  grossEl.dispatch('input');
  assert.equal(nodes.get('heroTotalOut').textContent, '—');
  assert.equal(nodes.get('traceRuleVal').textContent, '—');
  assert.equal(nodes.get('exportCsvBtn').disabled, true);
  nodes.get('familyStatusIn').value = 'standard';
  nodes.get('familyStatusIn').dispatch('change');
  assert.equal(nodes.get('heroTotalOut').textContent, '—');
  assert.equal(grossEl.value, 'abc');

  // Restore valid preset
  nodes.get('presetFifthBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€2.301,79');

  // 4. Clean share strips BOTH search (?utm=1) and hash (#old=1) + AbortError returns silently
  await nodes.get('shareBtn').onclick();
  assert.equal(shareCalls.length, 1);
  assert.equal(shareCalls[0].url, 'https://peterkuo.github.io/be-ouderschapsverlof/');
  assert.equal(shareCalls[0].text, undefined);

  env.setShareAbort(true);
  const clipBefore = clipboardWrites.length;
  await nodes.get('shareBtn').onclick();
  assert.equal(clipboardWrites.length, clipBefore);
  env.setShareAbort(false);

  // Copy, CSV, Print
  await nodes.get('copySummaryBtn').onclick();
  assert.match(clipboardWrites[0], /be-rva-2026-09/);
  nodes.get('exportCsvBtn').onclick();
  assert.ok(csvDownloads.includes('be-ouderschapsverlof-be-rva-2026-09.csv'));
  nodes.get('printBtn').onclick();
  assert.equal(env.getPrintCount(), 1);

  // 5. 2-tab OPTIN_GEN_KEY fence + conflict Dismiss NEVER deletes keys + NEVER deletes .state.v2.lock!
  storageMap.set('be-ouderschapsverlof.state.v2.lock', 'keep-lock');
  nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(storageMap.get('be-ouderschapsverlof.storageOptIn'), '1');
  assert.ok(storageMap.get('be-ouderschapsverlof.storageOptInGen'));
  assert.ok(storageMap.has('be-ouderschapsverlof.state.v2'));

  // Simulate Tab 2 overwriting OPTIN_GEN_KEY with newer generation
  storageMap.set('be-ouderschapsverlof.storageOptIn', '1');
  storageMap.set('be-ouderschapsverlof.storageOptInGen', 'tab2-newer-gen');
  const tab2State = storageMap.get('be-ouderschapsverlof.state.v2');

  // Stale Tab 1 clicks opt-out -> MUST NOT delete Tab 2's keys, MUST show conflict banner, MUST clear Undo!
  nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(storageMap.get('be-ouderschapsverlof.storageOptInGen'), 'tab2-newer-gen');
  assert.equal(storageMap.get('be-ouderschapsverlof.state.v2'), tab2State);
  assert.equal(nodes.get('storageBanner').hidden, false);
  assert.equal(nodes.get('dismissStorageBtn').hidden, false);
  assert.equal(nodes.get('recoverStorageBtn').hidden, true);
  assert.equal(nodes.get('undoStepBtn').disabled, true);

  // Conflict Dismiss NEVER deletes keys!
  nodes.get('dismissStorageBtn').dispatch('click');
  assert.equal(nodes.get('storageBanner').hidden, true);
  assert.equal(storageMap.get('be-ouderschapsverlof.storageOptInGen'), 'tab2-newer-gen');
  assert.equal(storageMap.get('be-ouderschapsverlof.state.v2.lock'), 'keep-lock');

  // Check live generation before initial opt-in: Tab 1 tries to opt-in while Tab 2 holds live gen -> conflict!
  nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(nodes.get('storageBanner').hidden, false);
  assert.equal(storageMap.get('be-ouderschapsverlof.storageOptInGen'), 'tab2-newer-gen');

  // 6. P1-01: 4-stage atomic QuotaExceededError rollback (OPTIN_GEN_KEY, OPTIN_KEY, STORAGE_V2_KEY, LANG_KEY) leaves 0 residual keys & preserves .state.v2.lock!
  for (const failKey of [
    'be-ouderschapsverlof.storageOptInGen',
    'be-ouderschapsverlof.storageOptIn',
    'be-ouderschapsverlof.state.v2',
    'be-ouderschapsverlof.language'
  ]) {
    const qEnv = makeEnv([['be-ouderschapsverlof.state.v2.lock', 'keep-lock']], { quotaFailOnKey: failKey });
    qEnv.nodes.get('saveLocalBtn').dispatch('click');
    assert.equal(qEnv.storageMap.has('be-ouderschapsverlof.storageOptIn'), false, `stage ${failKey} must roll back OPTIN_KEY`);
    assert.equal(qEnv.storageMap.has('be-ouderschapsverlof.storageOptInGen'), false, `stage ${failKey} must roll back OPTIN_GEN_KEY`);
    assert.equal(qEnv.storageMap.has('be-ouderschapsverlof.state.v2'), false, `stage ${failKey} must roll back STORAGE_V2_KEY`);
    assert.equal(qEnv.storageMap.has('be-ouderschapsverlof.language'), false, `stage ${failKey} must roll back LANG_KEY`);
    assert.equal(qEnv.storageMap.get('be-ouderschapsverlof.state.v2.lock'), 'keep-lock', `stage ${failKey} must preserve lock`);
    assert.equal(qEnv.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');
  }

  // P1-01: Reset must preserve quota-failure toast (never overwrite with toastReset!)
  const resetQuotaEnv = makeEnv();
  resetQuotaEnv.nodes.get('saveLocalBtn').dispatch('click');
  resetQuotaEnv.setQuotaKey('be-ouderschapsverlof.state.v2');
  resetQuotaEnv.nodes.get('resetBtn').dispatch('click');
  assert.equal(resetQuotaEnv.nodes.get('toastText').textContent, messages['nl-BE'].storageQuotaMsg);

  // P1-02: getItem() throwing while removeItem() works -> MUST NOT delete ANY keys on opt-out or Clear!
  const throwGetEnv = makeEnv();
  throwGetEnv.nodes.get('saveLocalBtn').dispatch('click');
  const savedKeysBefore = [...throwGetEnv.storageMap.keys()].sort();
  throwGetEnv.setThrowGet(true);
  throwGetEnv.nodes.get('saveLocalBtn').dispatch('click');
  assert.deepEqual([...throwGetEnv.storageMap.keys()].sort(), savedKeysBefore, 'getItem() throwing on opt-out must delete 0 keys');
  assert.equal(throwGetEnv.nodes.get('storageBanner').hidden, false);
  throwGetEnv.nodes.get('clearSavedBtn').dispatch('click');
  assert.deepEqual([...throwGetEnv.storageMap.keys()].sort(), savedKeysBefore, 'getItem() throwing on clearSaved must delete 0 keys');

  // 7. Corrupt V2 snapshot: #resetBtn & #saveLocalBtn NEVER bypass storageCorruptError; generation-fenced recovery!
  const corruptEnv = makeEnv([
    ['be-ouderschapsverlof.storageOptIn', '1'],
    ['be-ouderschapsverlof.storageOptInGen', 'corrupt-g1'],
    ['be-ouderschapsverlof.state.v2', JSON.stringify({ schemaVersion: 2, leaveMonths: 999 })],
    ['be-ouderschapsverlof.state.v2.lock', 'keep-lock']
  ]);
  assert.equal(corruptEnv.nodes.get('storageBanner').hidden, false);
  assert.equal(corruptEnv.nodes.get('heroTotalOut').textContent, '—');
  assert.equal(corruptEnv.nodes.get('traceRuleVal').textContent, '—');

  // #resetBtn & #saveLocalBtn MUST NOT bypass storageCorruptError!
  corruptEnv.nodes.get('resetBtn').dispatch('click');
  assert.equal(corruptEnv.nodes.get('heroTotalOut').textContent, '—');
  corruptEnv.nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(corruptEnv.nodes.get('heroTotalOut').textContent, '—');

  // Explicit recovery on same gen clears corrupt state but preserves .state.v2.lock
  corruptEnv.nodes.get('recoverStorageBtn').dispatch('click');
  assert.equal(corruptEnv.nodes.get('storageBanner').hidden, true);
  assert.equal(corruptEnv.nodes.get('heroTotalOut').textContent, '€2.301,79');
  assert.equal(corruptEnv.storageMap.get('be-ouderschapsverlof.state.v2.lock'), 'keep-lock');

  // Generation-fenced corrupt recovery: if newer tab replaced gen before click, MUST NOT delete newer tab's keys!
  const fencedCorruptEnv = makeEnv([
    ['be-ouderschapsverlof.storageOptIn', '1'],
    ['be-ouderschapsverlof.storageOptInGen', 'old-corrupt-g'],
    ['be-ouderschapsverlof.state.v2', '{broken-json']
  ]);
  fencedCorruptEnv.storageMap.set('be-ouderschapsverlof.storageOptInGen', 'newer-tab-g');
  fencedCorruptEnv.storageMap.set('be-ouderschapsverlof.state.v2', '{"fresh":1}');
  fencedCorruptEnv.nodes.get('recoverStorageBtn').dispatch('click');
  assert.equal(fencedCorruptEnv.storageMap.get('be-ouderschapsverlof.storageOptInGen'), 'newer-tab-g');
  assert.equal(fencedCorruptEnv.storageMap.get('be-ouderschapsverlof.state.v2'), '{"fresh":1}');
  assert.equal(fencedCorruptEnv.nodes.get('storageBanner').hidden, false);
});
