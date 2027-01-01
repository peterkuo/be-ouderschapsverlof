'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const calcMod = isNodeCjs
  ? require('./calc.js')
  : (typeof BeOuderschapsverlofCalc !== 'undefined' ? BeOuderschapsverlofCalc : null);
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);

if (!calcMod || !CK) {
  throw new Error('BeOuderschapsverlofCalc (calc.js) and CalculatorKit (calc-kit.js) must be loaded before app.js');
}

const {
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
} = calcMod;

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  const OPTIN_KEY = 'be-ouderschapsverlof.storageOptIn';
  const OPTIN_GEN_KEY = 'be-ouderschapsverlof.storageOptInGen';
  const STORAGE_V2_KEY = 'be-ouderschapsverlof.state.v2';
  const STORAGE_V1_KEY = 'be-ouderschapsverlof.state.v1';
  const STORAGE_MIRROR_KEY = 'be-ouderschapsverlof.state.v2.mirror';
  const LANG_KEY = 'be-ouderschapsverlof.language';

  // R266 guardrail: EVERY derived output node (including #traceRuleVal) retracts to '—' on invalid state/draft/hash/corrupt storage.
  const DERIVED_OUTPUT_IDS = Object.freeze([
    'heroTotalOut', 'heroSubOut',
    'barWorkVal', 'barRvaVal', 'barVlVal', 'barTotalVal',
    'rvaMoOut', 'rvaMoSub',
    'vlMoOut', 'vlMoSub',
    'benefitsTotOut', 'benefitsTotSub',
    'retentionOut', 'retentionSub',
    'paidMonthsOut', 'rvaGrossTaxOut', 'vlStatusOut', 'salaryEstOut',
    'traceRuleVal'
  ]);

  // Strict v1.1.0 schema using `options: [...]` on all enum fields
  const stateSchema = CK.createStrictStateSchema({
    mode: { type: 'enum', options: [...VALID_MODES], default: DEFAULT_STATE.mode },
    familyStatus: { type: 'enum', options: [...VALID_FAMILY_STATUSES], default: DEFAULT_STATE.familyStatus },
    leaveMonths: { type: 'int', min: 1, max: 40, default: DEFAULT_STATE.leaveMonths },
    bornBefore20120308: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.bornBefore20120308 },
    childAgeYears: { type: 'int', min: 0, max: 25, default: DEFAULT_STATE.childAgeYears },
    childDisabled: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.childDisabled },
    seniorityMonths: { type: 'int', min: 0, max: 600, default: DEFAULT_STATE.seniorityMonths },
    employerConsent: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.employerConsent },
    includeFlemishPremie: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.includeFlemishPremie },
    vlaamsGewestWorkplace: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.vlaamsGewestWorkplace },
    remainingZorgkredietMonths: { type: 'int', min: 0, max: 12, default: DEFAULT_STATE.remainingZorgkredietMonths },
    includeFlemishSingleSupplement: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.includeFlemishSingleSupplement },
    currentGrossCents: { type: 'int', min: 0, max: MAX_SALARY_CENTS, default: DEFAULT_STATE.currentGrossCents, v2String: true },
    currentNetCents: { type: 'int', min: 0, max: MAX_SALARY_CENTS, default: DEFAULT_STATE.currentNetCents, v2String: true },
    marginalTaxRateBps: { type: 'int', min: 0, max: 6500, default: DEFAULT_STATE.marginalTaxRateBps }
  });

  let lang = typeof detectLanguage === 'function'
    ? detectLanguage(typeof navigator !== 'undefined' ? (navigator.languages || [navigator.language]) : ['nl-BE'])
    : 'nl-BE';
  let storageOptIn = false;
  let optInGen = null;
  let storageCorruptError = false;
  let corruptSeenGen = null;
  let storageBannerMode = 'none'; // 'none' | 'corrupt' | 'conflict'
  let shareIncludeScenario = false;
  let state = { ...DEFAULT_STATE };
  let drafts = {};
  let editingDomId = null;
  let activeHashError = null;
  let lastValidResult = null;
  let toastUndoSnapshot = null;
  let toastTimer = null;

  function t(key) {
    const dict = (typeof messages !== 'undefined' && (messages[lang] || messages['nl-BE'])) || {};
    return dict[key] ?? key;
  }

  function newGenToken() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const b = new Uint8Array(16);
      crypto.getRandomValues(b);
      b[6] = (b[6] & 0x0f) | 0x40;
      b[8] = (b[8] & 0x3f) | 0x80;
      const hex = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
    return `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0').slice(-12)}`;
  }

  function safeGetStorageItem(key) {
    try {
      return { ok: true, value: localStorage.getItem(key) };
    } catch {
      return { ok: false, value: null };
    }
  }

  function setStorageBanner(mode, customMsg = null) {
    storageBannerMode = mode;
    const banner = el('storageBanner');
    const msgEl = el('storageBannerMsg');
    const recBtn = el('recoverStorageBtn');
    const disBtn = el('dismissStorageBtn');
    if (!banner) return;
    if (mode === 'none') {
      banner.hidden = true;
      return;
    }
    if (msgEl) {
      msgEl.textContent = customMsg || (mode === 'corrupt' ? t('storageRecoveryMsg') : t('storageConflictMsg'));
    }
    if (recBtn) recBtn.hidden = mode !== 'corrupt';
    if (disBtn) disBtn.hidden = mode !== 'conflict';
    banner.hidden = false;
  }

  // Gated adapter: checks live OPTIN_KEY === '1' && OPTIN_GEN_KEY === ctrlGen right before EVERY write!
  function createGatedAdapter(ctrlGen) {
    return {
      isLive() {
        if (!ctrlGen) return false;
        const opt = safeGetStorageItem(OPTIN_KEY);
        const gen = safeGetStorageItem(OPTIN_GEN_KEY);
        return opt.ok && gen.ok && opt.value === '1' && gen.value === ctrlGen;
      },
      writeItem(key, value) {
        if (!this.isLive()) return { ok: false, reason: 'conflict' };
        try {
          localStorage.setItem(key, String(value));
          return { ok: true, reason: null };
        } catch (err) {
          return { ok: false, reason: (err && err.name === 'QuotaExceededError') ? 'quota' : 'write-error' };
        }
      }
    };
  }

  // NEVER delete .state.v2.lock
  function clearAllAppStorage() {
    try {
      for (const k of [OPTIN_KEY, OPTIN_GEN_KEY, STORAGE_V2_KEY, STORAGE_V1_KEY, STORAGE_MIRROR_KEY, LANG_KEY]) {
        localStorage.removeItem(k);
      }
    } catch { /* ignore */ }
  }

  function applyLanguageToDom() {
    if (document.documentElement) document.documentElement.lang = lang;
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.getAttribute('data-text');
      if (key) node.textContent = t(key);
    }
    if (el('langBtn')) el('langBtn').textContent = lang === 'nl-BE' ? 'EN' : 'NL';
    if (storageBannerMode === 'corrupt') setStorageBanner('corrupt');
    else if (storageBannerMode === 'conflict') setStorageBanner('conflict');
  }

  function handleCrossTabConflict() {
    storageOptIn = false;
    optInGen = null;
    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
    clearAllHistory(state);
    setStorageBanner('conflict');
  }

  // Strict opt-in persistence: 0 localStorage writes before user opts in!
  function persistIfOptIn({ isInitial = false } = {}) {
    if (!storageOptIn || !optInGen) return { ok: false, reason: 'not-opted-in' };
    if (storageCorruptError || activeHashError || Object.keys(drafts).length > 0) return { ok: false, reason: 'blocked' };
    if (!lastValidResult || !lastValidResult.ok) return { ok: false, reason: 'invalid-result' };

    const myGen = optInGen;
    const adapter = createGatedAdapter(myGen);
    if (!adapter.isLive()) {
      handleCrossTabConflict();
      return { ok: false, reason: 'conflict' };
    }

    const rollbackInitial = () => {
      const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
      storageOptIn = false;
      optInGen = null;
      if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
      if (liveGenRes.ok && (liveGenRes.value === myGen || liveGenRes.value === null)) {
        clearAllAppStorage();
      }
    };

    const payload = JSON.stringify(stateSchema.runtimeToV2(state));
    const wState = adapter.writeItem(STORAGE_V2_KEY, payload);
    if (!wState.ok) {
      if (wState.reason === 'conflict') {
        handleCrossTabConflict();
        return { ok: false, reason: 'conflict' };
      }
      if (isInitial) rollbackInitial();
      showToast(t('storageQuotaMsg'));
      return { ok: false, reason: wState.reason };
    }

    const wLang = adapter.writeItem(LANG_KEY, lang);
    if (!wLang.ok) {
      if (wLang.reason === 'conflict') {
        handleCrossTabConflict();
        return { ok: false, reason: 'conflict' };
      }
      if (isInitial) rollbackInitial();
      showToast(t('storageQuotaMsg'));
      return { ok: false, reason: wLang.reason };
    }
    return { ok: true, reason: null };
  }

  function loadInitialStorageAndHash() {
    try {
      if (localStorage.getItem(OPTIN_KEY) === '1') {
        const storedGen = localStorage.getItem(OPTIN_GEN_KEY);
        const raw = localStorage.getItem(STORAGE_V2_KEY);
        const storedLang = localStorage.getItem(LANG_KEY);
        if (storedLang === 'nl-BE' || storedLang === 'en') lang = storedLang;

        if (!storedGen) {
          storageCorruptError = true;
          corruptSeenGen = null;
          setStorageBanner('corrupt');
        } else {
          storageOptIn = true;
          optInGen = storedGen;
          if (raw !== null) {
            const parsed = JSON.parse(raw);
            if (stateSchema.isValidV2(parsed)) {
              const candidate = { ...stateSchema.v2ToRuntime(parsed) };
              if (computeBeOuderschapsverlof(candidate).ok) {
                state = candidate;
              } else {
                storageCorruptError = true;
                corruptSeenGen = storedGen;
                setStorageBanner('corrupt');
              }
            } else {
              storageCorruptError = true;
              corruptSeenGen = storedGen;
              setStorageBanner('corrupt');
            }
          }
        }
      }
    } catch {
      storageCorruptError = true;
      try { corruptSeenGen = localStorage.getItem(OPTIN_GEN_KEY); } catch { corruptSeenGen = null; }
      setStorageBanner('corrupt');
    }

    const initHash = parseScenarioHashStatus(location.hash);
    if (initHash.status === 'invalid') {
      activeHashError = initHash.reason || 'invalid-hash';
    } else if (initHash.status === 'valid' && initHash.state) {
      state = { ...initHash.state };
    }
  }

  loadInitialStorageAndHash();

  const historyStack = CK.createHistoryStack({
    limit: 50,
    initial: { state: { ...state }, drafts: {} }
  });

  function syncUndoButtons() {
    if (el('undoStepBtn')) el('undoStepBtn').disabled = !historyStack.canUndo();
    if (el('redoStepBtn')) el('redoStepBtn').disabled = !historyStack.canRedo();
  }

  function clearAllHistory(cleanState) {
    toastUndoSnapshot = null;
    if (el('undoBtn')) el('undoBtn').hidden = true;
    historyStack.clear({ state: { ...cleanState }, drafts: {} });
    syncUndoButtons();
  }

  function showToast(msg, { withUndo = false } = {}) {
    const toast = el('toast');
    const txt = el('toastText');
    const uBtn = el('undoBtn');
    if (!toast || !txt) return;
    txt.textContent = String(msg ?? '');
    if (uBtn) uBtn.hidden = !withUndo;
    if (typeof toast.showPopover === 'function') {
      try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, 2800);
  }

  function clearHashErrorOnUserAction() {
    if (activeHashError) {
      activeHashError = null;
      if (typeof history !== 'undefined' && typeof history.replaceState === 'function' && location.hash) {
        try { history.replaceState(history.state, '', location.pathname + location.search); } catch {}
      }
    }
  }

  const PRESET_BTN_MAP = [
    ['fifthWednesdayOff', 'presetFifthBtn'],
    ['singleParentFullVl', 'presetSingleFullBtn'],
    ['halfTime8m', 'presetHalfBtn'],
    ['tenthPre2012Disabled', 'presetTenthOldBtn']
  ];

  function statesMatch(a, b) {
    for (const k of Object.keys(DEFAULT_STATE)) {
      if (a[k] !== b[k]) return false;
    }
    return true;
  }

  function syncControlsFromState() {
    const setSel = (id, v) => { if (el(id)) el(id).value = String(v); };
    setSel('modeIn', state.mode);
    setSel('familyStatusIn', state.familyStatus);
    setSel('bornBefore2012In', state.bornBefore20120308);
    setSel('childDisabledIn', state.childDisabled);
    setSel('employerConsentIn', state.employerConsent);
    setSel('includeVlIn', state.includeFlemishPremie);
    setSel('vlaamsGewestIn', state.vlaamsGewestWorkplace);
    setSel('vlSingleSuppIn', state.includeFlemishSingleSupplement);

    const syncMoney = (domId, draftKey, valCents) => {
      const inp = el(domId);
      if (!inp) return;
      if (editingDomId !== domId && !Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatCentsForInput(valCents);
      }
      inp.classList.toggle('is-invalid', Object.prototype.hasOwnProperty.call(drafts, draftKey));
    };
    const syncPct = (domId, draftKey, valBps) => {
      const inp = el(domId);
      if (!inp) return;
      if (editingDomId !== domId && !Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatBpsForInput(valBps);
      }
      inp.classList.toggle('is-invalid', Object.prototype.hasOwnProperty.call(drafts, draftKey));
    };
    const syncInt = (domId, draftKey, valInt) => {
      const inp = el(domId);
      if (!inp) return;
      if (editingDomId !== domId && !Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = String(valInt);
      }
      inp.classList.toggle('is-invalid', Object.prototype.hasOwnProperty.call(drafts, draftKey));
    };

    syncInt('leaveMonthsIn', 'leaveMonths', state.leaveMonths);
    syncInt('childAgeIn', 'childAgeYears', state.childAgeYears);
    syncInt('seniorityIn', 'seniorityMonths', state.seniorityMonths);
    syncInt('remainingZkIn', 'remainingZorgkredietMonths', state.remainingZorgkredietMonths);
    syncMoney('currentGrossIn', 'currentGrossEur', state.currentGrossCents);
    syncMoney('currentNetIn', 'currentNetEur', state.currentNetCents);
    syncPct('marginalRateIn', 'marginalTaxRatePct', state.marginalTaxRateBps);

    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', storageOptIn ? 'true' : 'false');
    if (el('shareIncludeScenarioBtn')) el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');

    const hasDraft = Object.keys(drafts).length > 0;
    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.classList.toggle('is-active', !activeHashError && !storageCorruptError && !hasDraft && statesMatch(state, SCENARIO_PRESETS[presetKey]));
    }
  }

  function setRetracted(message) {
    lastValidResult = null;
    for (const id of DERIVED_OUTPUT_IDS) {
      const node = el(id);
      if (node) node.textContent = '—';
    }
    const pill = el('statusPill');
    if (pill) {
      pill.textContent = t('statusInvalid');
      pill.dataset.status = 'error';
    }
    for (const id of ['barWorkFill', 'barRvaFill', 'barVlFill', 'barTotalFill']) {
      const bar = el(id);
      if (bar) bar.style.width = '0%';
    }
    const msgEl = el('validationMsg');
    if (msgEl) {
      msgEl.textContent = message;
      msgEl.hidden = false;
    }
    if (el('policyNotice')) el('policyNotice').hidden = true;
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = true;
    }
  }

  function errorMessageForReason(reason) {
    switch (reason) {
      case 'net-exceeds-gross': return t('errNetExceedsGross');
      case 'leave-months-exceed-mode-max': return t('errLeaveExceedsMax');
      case 'leave-months-invalid-block-multiple': return t('errBlockMultiple');
      default: return t('errInvalidInput');
    }
  }

  function render() {
    syncControlsFromState();
    syncUndoButtons();

    if (storageCorruptError) {
      setRetracted(t('errCorruptStorage'));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }
    if (activeHashError) {
      setRetracted(t('errInvalidHash'));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }

    const res = evaluateRuntimeWithDrafts(state, drafts);
    if (!res.ok) {
      setRetracted(errorMessageForReason(res.reason));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }

    lastValidResult = res;
    if (el('validationMsg')) {
      el('validationMsg').textContent = '';
      el('validationMsg').hidden = true;
    }
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = false;
    }

    const isNl = lang !== 'en';
    const bvLabel = res.mode === 'full' ? (isNl ? '10,13%' : '10.13%') : (isNl ? '17,15%' : '17.15%');
    const modeShort = res.mode === 'full' ? (isNl ? 'Voltijds' : 'Full') : (res.mode === 'half' ? '1/2' : (res.mode === 'fifth' ? '1/5' : '1/10'));
    const fteStr = `${(res.fteTenthsUsed / 10).toFixed(1).replace('.', isNl ? ',' : '.')} ${isNl ? 'VTE' : 'FTE'}`;

    if (el('traceRuleVal')) el('traceRuleVal').textContent = `${res.snapshot.ruleSetId} · ${modeShort}`;

    const pill = el('statusPill');
    if (pill) {
      if (res.eligible) {
        pill.textContent = t('statusEligible');
        pill.dataset.status = 'ok';
      } else if (res.eligibilityCode === 'INELIGIBLE_CHILD_AGE') {
        pill.textContent = t('statusIneligibleAge');
        pill.dataset.status = 'warn';
      } else if (res.eligibilityCode === 'INELIGIBLE_SENIORITY') {
        pill.textContent = t('statusIneligibleSeniority');
        pill.dataset.status = 'warn';
      } else {
        pill.textContent = t('statusIneligibleConsent');
        pill.dataset.status = 'warn';
      }
    }

    const notices = [];
    if (res.singleParentAgeBoundaryWarning) notices.push(t('noticeAgeBoundary'));
    if (res.eligible && state.bornBefore20120308 === '1' && res.unpaidLeaveMonths > 0) notices.push(t('noticePre2012'));
    if (state.includeFlemishPremie === '1' && state.vlaamsGewestWorkplace === '0') notices.push(t('noticeBrusselsVl'));
    const noticeEl = el('policyNotice');
    if (noticeEl) {
      noticeEl.textContent = notices.join(' ');
      noticeEl.hidden = notices.length === 0;
    }

    const retStr = res.netRetentionAvailable ? fmtBpsPct(res.netRetentionBps, lang) : 'N/A';
    el('heroTotalOut').textContent = fmtEurCents(res.combinedMonthlyNetWithVlaamseCents, lang);
    el('heroSubOut').textContent = res.netRetentionAvailable
      ? `${retStr} ${isNl ? 'nettobehoud' : 'net retention'} · ${fmtSignedEurCents(res.netMonthlyGapCents, lang)}/${isNl ? 'mnd' : 'mo'} · ${modeShort} (${res.leaveMonths}m)`
      : `N/A (${isNl ? 'nettoloon €0' : 'net salary €0'}) · RVA ${fmtEurCents(res.rvaMonthlyNetCents, lang)}/${isNl ? 'mnd' : 'mo'} · ${modeShort} (${res.leaveMonths}m)`;

    const maxBar = Math.max(res.combinedMonthlyNetWithVlaamseCents, res.estimatedReducedWorkNetCents, res.rvaMonthlyNetCents, res.vlaamseMonthlyNetCents, 1);
    const pct = v => (res.combinedMonthlyNetWithVlaamseCents > 0 ? `${Math.min(100, Math.max(0, (v / maxBar) * 100)).toFixed(1)}%` : '0%');
    el('barWorkVal').textContent = fmtEurCents(res.estimatedReducedWorkNetCents, lang);
    el('barRvaVal').textContent = fmtEurCents(res.rvaMonthlyNetCents, lang);
    el('barVlVal').textContent = fmtEurCents(res.vlaamseMonthlyNetCents, lang);
    el('barTotalVal').textContent = fmtEurCents(res.combinedMonthlyNetWithVlaamseCents, lang);
    el('barWorkFill').style.width = pct(res.estimatedReducedWorkNetCents);
    el('barRvaFill').style.width = pct(res.rvaMonthlyNetCents);
    el('barVlFill').style.width = pct(res.vlaamseMonthlyNetCents);
    el('barTotalFill').style.width = pct(res.combinedMonthlyNetWithVlaamseCents);

    el('rvaMoOut').textContent = fmtEurCents(res.rvaMonthlyNetCents, lang);
    el('rvaMoSub').textContent = res.eligible
      ? `${isNl ? 'Bruto' : 'Gross'} ${fmtEurCents(res.rvaMonthlyGrossCents, lang)} · BV ${bvLabel}`
      : (isNl ? 'Geen recht op RVA-uitkering' : 'Not eligible for RVA');

    el('vlMoOut').textContent = fmtEurCents(res.vlaamseMonthlyNetCents, lang);
    el('vlMoSub').textContent = res.vlaamseMonths > 0
      ? `${res.vlaamseMonths}m · ${isNl ? 'Bruto' : 'Gross'} ${fmtEurCents(res.vlaamseMonthlyGrossCents, lang)} (11% BV)`
      : (state.includeFlemishPremie === '1' && state.vlaamsGewestWorkplace === '0'
        ? (isNl ? 'Uitgesloten (buiten Vlaams Gewest)' : 'Excluded (outside Vlaams Gewest)')
        : (isNl ? 'Uitgeschakeld (optioneel)' : 'Disabled (optional)'));

    el('benefitsTotOut').textContent = fmtEurCents(res.totalBenefitsNetCents, lang);
    el('benefitsTotSub').textContent = `${res.paidRvaMonths} ${isNl ? 'betaalde RVA-mnd' : 'paid RVA mo'} · ${fteStr}`;

    el('retentionOut').textContent = retStr;
    el('retentionSub').textContent = `${isNl ? 'Totaal verlof' : 'Total leave'}: ${fmtEurCents(res.totalLeaveNetIncomeCents, lang)}`;

    el('paidMonthsOut').textContent = isNl
      ? `${res.paidRvaMonths} / ${res.leaveMonths} mnd betaald (${res.unpaidLeaveMonths} onbetaald)`
      : `${res.paidRvaMonths} / ${res.leaveMonths} mo paid (${res.unpaidLeaveMonths} unpaid)`;

    el('rvaGrossTaxOut').textContent = `${fmtEurCents(res.rvaMonthlyGrossCents, lang)} − ${fmtEurCents(res.rvaMonthlyTaxCents, lang)} BV = ${fmtEurCents(res.rvaMonthlyNetCents, lang)}`;

    el('vlStatusOut').textContent = res.vlaamseMonths > 0
      ? `${fmtEurCents(res.vlaamseMonthlyNetCents, lang)}/${isNl ? 'mnd' : 'mo'} × ${res.vlaamseMonths}m = ${fmtEurCents(res.vlaamseTotalNetCents, lang)}`
      : (state.includeFlemishPremie === '1' && state.vlaamsGewestWorkplace === '0'
        ? (isNl ? '€0,00 (enkel Vlaams Gewest)' : '€0.00 (Vlaams Gewest only)')
        : (isNl ? 'Niet actief (actief in Vlaams Gewest in 2026)' : 'Inactive (active in Vlaams Gewest in 2026)'));

    el('salaryEstOut').textContent = res.mode === 'full'
      ? (isNl ? `Volledige schorsing → €0,00 deeltijdloon` : `Full suspension → €0.00 reduced work net`)
      : `${isNl ? 'Bruto' : 'Gross'} −${fmtEurCents(res.grossSalaryDropCents, lang)} → ${isNl ? 'Netto' : 'Net'} −${fmtEurCents(res.estimatedNetSalaryDropCents, lang)} (${fmtBpsPct(state.marginalTaxRateBps, lang)})`;

    return { ok: true, actionsAllowed: true, snapshot: res.snapshot, result: res };
  }

  function buildSummaryText() {
    if (!lastValidResult) return '';
    const r = lastValidResult;
    const retStr = r.netRetentionAvailable ? fmtBpsPct(r.netRetentionBps, lang) : 'N/A';
    return [
      `Belgium Ouderschapsverlof (${r.snapshot.ruleSetId}, mode=${r.mode}, ${r.leaveMonths}m)`,
      `Eligibility: ${r.eligibilityCode} (Paid RVA: ${r.paidRvaMonths}m, Unpaid: ${r.unpaidLeaveMonths}m)`,
      `Official RVA Monthly: ${fmtEurCents(r.rvaMonthlyGrossCents, lang)} gross / ${fmtEurCents(r.rvaMonthlyNetCents, lang)} net`,
      `Official RVA Total Net: ${fmtEurCents(r.rvaTotalNetCents, lang)}`,
      `Flemish Premie (${r.vlaamseMonths}m): ${fmtEurCents(r.vlaamseMonthlyNetCents, lang)}/mo · Total ${fmtEurCents(r.vlaamseTotalNetCents, lang)}`,
      `Est. Reduced Work Net: ${fmtEurCents(r.estimatedReducedWorkNetCents, lang)}/mo`,
      `Est. Combined Monthly Net: ${fmtEurCents(r.combinedMonthlyNetWithVlaamseCents, lang)} (${retStr} retention)`,
      `Est. Total Leave Net Income: ${fmtEurCents(r.totalLeaveNetIncomeCents, lang)}`
    ].join('\n');
  }

  function buildCleanUrl() {
    if (!/^https?:$/.test(location.protocol)) return '';
    try {
      const u = new URL(location.href);
      u.search = '';
      u.hash = '';
      return u.toString();
    } catch {
      return `${location.origin}${location.pathname}`;
    }
  }

  async function copyTextSafe(text, successMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return true;
      } catch { /* fallback */ }
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
      area.remove();
      showToast(ok ? successMsg : t('shareFailed'));
      return ok;
    } catch {
      showToast(t('shareFailed'));
      return false;
    }
  }

  function exportCsv() {
    if (!lastValidResult) return;
    const r = lastValidResult;
    const rows = [
      [{ kind: 'text', value: 'Metric' }, { kind: 'text', value: 'Value' }, { kind: 'text', value: 'Unit' }],
      [{ kind: 'text', value: 'Rule Set' }, { kind: 'text', value: r.snapshot.ruleSetId }, { kind: 'text', value: 'code' }],
      [{ kind: 'text', value: 'Mode' }, { kind: 'text', value: r.mode }, { kind: 'text', value: 'enum' }],
      [{ kind: 'text', value: 'Eligibility' }, { kind: 'text', value: r.eligibilityCode }, { kind: 'text', value: 'code' }],
      [{ kind: 'text', value: 'Leave Months' }, { kind: 'validated-number', minor: BigInt(r.leaveMonths), digits: 0 }, { kind: 'text', value: 'months' }],
      [{ kind: 'text', value: 'Paid RVA Months' }, { kind: 'validated-number', minor: BigInt(r.paidRvaMonths), digits: 0 }, { kind: 'text', value: 'months' }],
      [{ kind: 'text', value: 'RVA Monthly Gross' }, { kind: 'validated-number', minor: BigInt(r.rvaMonthlyGrossCents), digits: 2 }, { kind: 'text', value: 'EUR/mo' }],
      [{ kind: 'text', value: 'RVA Monthly Net' }, { kind: 'validated-number', minor: BigInt(r.rvaMonthlyNetCents), digits: 2 }, { kind: 'text', value: 'EUR/mo' }],
      [{ kind: 'text', value: 'RVA Total Net' }, { kind: 'validated-number', minor: BigInt(r.rvaTotalNetCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: 'Flemish Premie Monthly Net' }, { kind: 'validated-number', minor: BigInt(r.vlaamseMonthlyNetCents), digits: 2 }, { kind: 'text', value: 'EUR/mo' }],
      [{ kind: 'text', value: 'Flemish Premie Total Net' }, { kind: 'validated-number', minor: BigInt(r.vlaamseTotalNetCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: 'Est. Reduced Work Net' }, { kind: 'validated-number', minor: BigInt(r.estimatedReducedWorkNetCents), digits: 2 }, { kind: 'text', value: 'EUR/mo' }],
      [{ kind: 'text', value: 'Est. Combined Monthly Net' }, { kind: 'validated-number', minor: BigInt(r.combinedMonthlyNetWithVlaamseCents), digits: 2 }, { kind: 'text', value: 'EUR/mo' }],
      [{ kind: 'text', value: 'Est. Total Leave Net Income' }, { kind: 'validated-number', minor: BigInt(r.totalLeaveNetIncomeCents), digits: 2 }, { kind: 'text', value: 'EUR' }]
    ];
    const csvText = CK.serializeCsvWithBom(rows);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `be-ouderschapsverlof-${r.snapshot.ruleSetId}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t('csvDownloaded'));
  }

  // Mutate state while PRESERVING any active invalid numeric drafts! Never auto-mutate user inputs on select toggles!
  function commitStatePatch(patch, mergeKey = null) {
    clearHashErrorOnUserAction();
    state = { ...state, ...patch };
    historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey });
    const out = render();
    if (out.ok && Object.keys(drafts).length === 0) persistIfOptIn();
  }

  function wireMoneyInput(domId, draftKey, stateKey, maxCents) {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('input', e => {
      editingDomId = domId;
      clearHashErrorOnUserAction();
      const raw = e.target.value;
      const parsed = parseEurCentsStrict(raw, { min: 0, max: maxCents });
      if (parsed === null) {
        drafts = { ...drafts, [draftKey]: raw };
      } else {
        const nextDrafts = { ...drafts };
        delete nextDrafts[draftKey];
        drafts = nextDrafts;
        state = { ...state, [stateKey]: parsed };
      }
      historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey: `in-${draftKey}` });
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) persistIfOptIn();
    });
    inp.addEventListener('blur', () => {
      if (editingDomId === domId) editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatCentsForInput(state[stateKey]);
      }
    });
  }

  function wirePctInput(domId, draftKey, stateKey, minBps, maxBps) {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('input', e => {
      editingDomId = domId;
      clearHashErrorOnUserAction();
      const raw = e.target.value;
      const parsed = parsePctToBpsStrict(raw, { min: minBps, max: maxBps });
      if (parsed === null) {
        drafts = { ...drafts, [draftKey]: raw };
      } else {
        const nextDrafts = { ...drafts };
        delete nextDrafts[draftKey];
        drafts = nextDrafts;
        state = { ...state, [stateKey]: parsed };
      }
      historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey: `in-${draftKey}` });
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) persistIfOptIn();
    });
    inp.addEventListener('blur', () => {
      if (editingDomId === domId) editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatBpsForInput(state[stateKey]);
      }
    });
  }

  function wireIntInput(domId, draftKey, stateKey, min, max) {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('input', e => {
      editingDomId = domId;
      clearHashErrorOnUserAction();
      const raw = e.target.value;
      const parsed = parseIntStrict(raw, { min, max });
      if (parsed === null) {
        drafts = { ...drafts, [draftKey]: raw };
      } else {
        const nextDrafts = { ...drafts };
        delete nextDrafts[draftKey];
        drafts = nextDrafts;
        state = { ...state, [stateKey]: parsed };
      }
      historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey: `in-${draftKey}` });
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) persistIfOptIn();
    });
    inp.addEventListener('blur', () => {
      if (editingDomId === domId) editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = String(state[stateKey]);
      }
    });
  }

  function wireEvents() {
    el('langBtn')?.addEventListener('click', () => {
      lang = lang === 'nl-BE' ? 'en' : 'nl-BE';
      applyLanguageToDom();
      const out = render();
      // 0 localStorage writes before opt-in!
      if (storageOptIn && out.ok) persistIfOptIn();
    });

    el('modeIn')?.addEventListener('change', e => commitStatePatch({ mode: e.target.value }, 'mode'));
    el('familyStatusIn')?.addEventListener('change', e => commitStatePatch({ familyStatus: e.target.value }, 'familyStatus'));
    el('bornBefore2012In')?.addEventListener('change', e => commitStatePatch({ bornBefore20120308: e.target.value }, 'bornBefore20120308'));
    el('childDisabledIn')?.addEventListener('change', e => commitStatePatch({ childDisabled: e.target.value }, 'childDisabled'));
    el('employerConsentIn')?.addEventListener('change', e => commitStatePatch({ employerConsent: e.target.value }, 'employerConsent'));
    el('includeVlIn')?.addEventListener('change', e => commitStatePatch({ includeFlemishPremie: e.target.value }, 'includeFlemishPremie'));
    el('vlaamsGewestIn')?.addEventListener('change', e => commitStatePatch({ vlaamsGewestWorkplace: e.target.value }, 'vlaamsGewestWorkplace'));
    el('vlSingleSuppIn')?.addEventListener('change', e => commitStatePatch({ includeFlemishSingleSupplement: e.target.value }, 'includeFlemishSingleSupplement'));

    wireIntInput('leaveMonthsIn', 'leaveMonths', 'leaveMonths', 1, 40);
    wireIntInput('childAgeIn', 'childAgeYears', 'childAgeYears', 0, 25);
    wireIntInput('seniorityIn', 'seniorityMonths', 'seniorityMonths', 0, 600);
    wireIntInput('remainingZkIn', 'remainingZorgkredietMonths', 'remainingZorgkredietMonths', 0, 12);
    wireMoneyInput('currentGrossIn', 'currentGrossEur', 'currentGrossCents', MAX_SALARY_CENTS);
    wireMoneyInput('currentNetIn', 'currentNetEur', 'currentNetCents', MAX_SALARY_CENTS);
    wirePctInput('marginalRateIn', 'marginalTaxRatePct', 'marginalTaxRateBps', 0, 6500);

    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.addEventListener('click', () => {
        editingDomId = null;
        clearHashErrorOnUserAction();
        drafts = {};
        state = { ...SCENARIO_PRESETS[presetKey] };
        if (state.includeFlemishPremie === '1' && el('vlDetails')) el('vlDetails').open = true;
        historyStack.push({ state: { ...state }, drafts: {} }, presetKey);
        const out = render();
        if (out.ok) persistIfOptIn();
      });
    }

    el('undoStepBtn')?.addEventListener('click', () => {
      const prev = historyStack.undo();
      if (!prev) return;
      editingDomId = null;
      state = { ...prev.state };
      drafts = { ...(prev.drafts || {}) };
      clearHashErrorOnUserAction();
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) persistIfOptIn();
    });

    el('redoStepBtn')?.addEventListener('click', () => {
      const next = historyStack.redo();
      if (!next) return;
      editingDomId = null;
      state = { ...next.state };
      drafts = { ...(next.drafts || {}) };
      clearHashErrorOnUserAction();
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) persistIfOptIn();
    });

    el('saveLocalBtn')?.addEventListener('click', () => {
      // Save toggle NEVER bypasses storageCorruptError!
      if (storageCorruptError) {
        setStorageBanner('corrupt');
        return;
      }
      if (!storageOptIn) {
        // Check live generation before initial opt-in (distinguish getItem() throwing from null)!
        const liveOptRes = safeGetStorageItem(OPTIN_KEY);
        const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
        if (!liveOptRes.ok || !liveGenRes.ok) {
          handleCrossTabConflict();
          return;
        }
        if (liveOptRes.value === '1' && liveGenRes.value && liveGenRes.value !== optInGen) {
          handleCrossTabConflict();
          return;
        }
        // 4-stage atomic write: OPTIN_GEN_KEY -> OPTIN_KEY -> STORAGE_V2_KEY -> LANG_KEY
        const nextGen = newGenToken();
        try {
          localStorage.setItem(OPTIN_GEN_KEY, nextGen);
          localStorage.setItem(OPTIN_KEY, '1');
        } catch {
          const checkGen = safeGetStorageItem(OPTIN_GEN_KEY);
          if (checkGen.ok && (checkGen.value === nextGen || checkGen.value === null)) {
            clearAllAppStorage();
          }
          storageOptIn = false;
          optInGen = null;
          el('saveLocalBtn').setAttribute('aria-pressed', 'false');
          showToast(t('storageQuotaMsg'));
          return;
        }
        storageOptIn = true;
        optInGen = nextGen;
        el('saveLocalBtn').setAttribute('aria-pressed', 'true');
        if (storageBannerMode === 'conflict') setStorageBanner('none');
        persistIfOptIn({ isInitial: true });
      } else {
        // Generation-fenced opt-out: distinguish getItem() throwing from null — NEVER delete on read error!
        const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
        const sameGen = liveGenRes.ok && (!liveGenRes.value || liveGenRes.value === optInGen);
        storageOptIn = false;
        optInGen = null;
        el('saveLocalBtn').setAttribute('aria-pressed', 'false');
        clearAllHistory(state);
        if (sameGen) {
          clearAllAppStorage();
        } else {
          setStorageBanner('conflict');
        }
      }
    });

    el('shareIncludeScenarioBtn')?.addEventListener('click', () => {
      shareIncludeScenario = !shareIncludeScenario;
      el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');
    });

    if (el('shareBtn')) {
      el('shareBtn').onclick = async () => {
        if (!lastValidResult) return;
        const base = buildCleanUrl();
        const url = shareIncludeScenario && base ? `${base}${encodeScenarioHash(state)}` : base;
        const title = document.title;
        const payload = shareIncludeScenario
          ? (url ? { title, text: buildSummaryText(), url } : { title, text: buildSummaryText() })
          : (url ? { title, url } : { title });
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(payload);
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        const fallback = shareIncludeScenario
          ? (url ? `${buildSummaryText()}\n${url}` : buildSummaryText())
          : (url || title);
        await copyTextSafe(fallback, t('shareCopied'));
      };
    }

    if (el('share')) {
      el('share').onclick = async () => {
        const cleanUrl = buildCleanUrl();
        const title = document.title;
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(cleanUrl ? { title, url: cleanUrl } : { title });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        await copyTextSafe(cleanUrl || title, t('shareCopied'));
      };
    }

    if (el('copySummaryBtn')) el('copySummaryBtn').onclick = () => copyTextSafe(buildSummaryText(), t('copied'));
    if (el('exportCsvBtn')) el('exportCsvBtn').onclick = () => exportCsv();
    if (el('printBtn')) el('printBtn').onclick = () => window.print();

    // Normal #resetBtn NEVER bypasses storageCorruptError!
    const doReset = () => {
      if (storageCorruptError) {
        setStorageBanner('corrupt');
        return;
      }
      editingDomId = null;
      toastUndoSnapshot = { ...state };
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      historyStack.push({ state: { ...state }, drafts: {} }, 'reset');
      const out = render();
      let savedOk = true;
      if (out.ok && storageOptIn) savedOk = persistIfOptIn().ok;
      if (savedOk) showToast(t('toastReset'), { withUndo: true });
    };
    el('resetBtn')?.addEventListener('click', doReset);
    el('errorReset')?.addEventListener('click', () => {
      if (el('errorBanner')) el('errorBanner').hidden = true;
      doReset();
    });

    el('undoBtn')?.addEventListener('click', () => {
      if (!toastUndoSnapshot) return;
      editingDomId = null;
      state = { ...toastUndoSnapshot };
      toastUndoSnapshot = null;
      drafts = {};
      historyStack.push({ state: { ...state }, drafts: {} }, 'undo-reset');
      const out = render();
      if (out.ok && storageOptIn) persistIfOptIn();
    });

    // Generation-fenced corrupt recovery & explicit Clear Saved (distinguish getItem() throwing from null!)
    const clearSaved = () => {
      editingDomId = null;
      const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
      const expectedGen = storageCorruptError ? corruptSeenGen : optInGen;
      const canDelete = liveGenRes.ok && (!liveGenRes.value || (expectedGen !== null && liveGenRes.value === expectedGen));

      storageOptIn = false;
      optInGen = null;
      storageCorruptError = false;
      corruptSeenGen = null;
      if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');

      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      clearAllHistory(state);

      if (canDelete) {
        clearAllAppStorage();
        setStorageBanner('none');
        showToast(t('toastSavedClear'));
      } else {
        // Newer tab owns storage or getItem() threw -> DO NOT delete keys!
        setStorageBanner('conflict');
      }
      render();
    };
    el('clearSavedBtn')?.addEventListener('click', clearSaved);
    el('recoverStorageBtn')?.addEventListener('click', clearSaved);

    // Conflict Dismiss NEVER deletes localStorage keys!
    el('dismissStorageBtn')?.addEventListener('click', () => {
      if (storageBannerMode === 'conflict') {
        setStorageBanner('none');
      }
    });

    el('help')?.addEventListener('click', () => {
      const dlg = el('helpDialog');
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
    el('closeHelpBtn')?.addEventListener('click', () => {
      const dlg = el('helpDialog');
      if (dlg && dlg.open && typeof dlg.close === 'function') dlg.close();
    });

    const grid = document.querySelector('.workbench-grid');
    for (const btn of document.querySelectorAll('.tab-btn')) {
      btn.addEventListener('click', () => {
        if (grid) grid.dataset.activeTab = btn.dataset.tab;
        for (const b of document.querySelectorAll('.tab-btn')) {
          b.classList.toggle('is-active', b === btn);
        }
      });
    }

    window.addEventListener('hashchange', () => {
      const status = parseScenarioHashStatus(location.hash);
      if (status.status === 'empty') {
        activeHashError = null;
        clearAllHistory(state);
        render();
      } else if (status.status === 'invalid') {
        activeHashError = status.reason || 'invalid-hash';
        clearAllHistory(state);
        render();
      } else if (status.status === 'valid' && status.state) {
        activeHashError = null;
        editingDomId = null;
        drafts = {};
        state = { ...status.state };
        clearAllHistory(state);
        render();
      }
    });

    let printSavedDetails = null;
    window.addEventListener('beforeprint', () => {
      if (printSavedDetails) return;
      const list = [...document.querySelectorAll('main details')];
      printSavedDetails = list.map(d => ({ el: d, open: d.open }));
      for (const d of list) d.open = true;
    });
    window.addEventListener('afterprint', () => {
      if (!printSavedDetails) return;
      for (const item of printSavedDetails) item.el.open = item.open;
      printSavedDetails = null;
    });

    window.addEventListener('error', () => { if (el('errorBanner')) el('errorBanner').hidden = false; });
    window.addEventListener('unhandledrejection', () => { if (el('errorBanner')) el('errorBanner').hidden = false; });
  }

  if (el('version') && typeof RELEASE === 'string') el('version').textContent = RELEASE;
  if (el('activeVersion') && typeof RELEASE === 'string') el('activeVersion').textContent = RELEASE;
  if (el('lawReview')) el('lawReview').hidden = !isLawReviewDue();

  applyLanguageToDom();
  wireEvents();
  render();
  globalThis.webAppCanReload = () => Object.keys(drafts).length === 0;
}

if (isNodeCjs) {
  module.exports = {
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
  };
}
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
