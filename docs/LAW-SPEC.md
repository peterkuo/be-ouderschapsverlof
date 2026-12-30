# LAW-SPEC — `be-ouderschapsverlof` (`Belgium` `2026`)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**（寫任何 `descriptor.json`、`calc.js`、`app.js` 或 Oracle 之前，必須先完成本文件並通過 R0 獨立雙核。）
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**（凡例行巡檢或外界回報異動，必先走「變更核實閘門」確認是否為已生效修法；只要確認本文件不合現況，即使舊自動化測試全綠，App 也必須連動修改。）
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `be-ouderschapsverlof`
- **Primary Model / Region**: `M05` (L2) · `BE` (`timeZone`: `Europe/Brussels`)
- **Active Law Window**: `2026-09-01` to `2027-02-28` (`reviewDue`: `2027-02-01`)
  - *Fixed-Rate Snapshot Framing (P1-01)*: v1.0 models the **`2026-09-01` RVA/ONEM Barema** (`+2%` spilindex indexation following the June 2026 pivot-index exceedance) and **`2026-07-01` Vlaamse Aanmoedigingspremie Zorgkrediet** private-sector rates as a fixed-rate statutory snapshot. Earlier 2026 RVA spilindex periods (Jan–Feb 2026 and Mar–Aug 2026) are historical and out of scope; Statbel December 2026 health index (`102.81 > 102.29` pivot) triggers a scheduled early-2027 indexation review (`reviewDue: 2027-02-01`).
- **R0 Status**: `R0-VERIFIED` · Checked At: `2026-12-30`
- **Rule pin**:
  - `be-rva-ouderschapsverlof-2026-09` (`v2026.09.01`, in-force from `2026-09-01`, KB 29 October 1997 + RVA/ONEM T19 & Barema Thematische Verloven Privésector): Private-sector full-time prior employment across all 4 statutory modes — Full-time (`4` mo, `10.13%` BV), Half-time `1/2` (`8` mo, `17.15%` BV), `1/5` (`20` mo, `17.15%` BV), and `1/10` (`40` mo, `17.15%` BV, employer consent required) — for standard (`samenwonend`), enhanced single-parent (`alleenwonend met kind(eren) ten laste`), and intermediate single (`alleenwonend`) statutory barema tiers.
  - **`2012-03-08` Birth/Adoption Paid-Month Cutoff (P0-01)**: For children born or adopted **before `2012-03-08`** (`bornBefore20120308 = '1'`), the final full-time-equivalent month of parental leave is **UNPAID** by RVA (paid RVA cap: `Full: 3/4m`, `1/2: 6/8m`, `1/5: 15/20m`, `1/10: 30/40m`). `leaveMonths` and `paidRvaMonths` are strictly separated.
  - **Statutory Block Multiples (P1-03)**: Enforced strictly — `Full`: multiples of `1` month (`1..4`); `1/2`: multiples of `2` months (`2, 4, 6, 8`), or multiples of `1` month (`1..8`) when `employerConsent === '1'`; `1/5`: multiples of `5` months (`5, 10, 15, 20`); `1/10`: multiples of `10` months (`10, 20, 30, 40`, employer consent required; T19 notes deemed silent consent if employer does not reply in writing within 1 month).
  - `be-vl-aanmoedigingspremie-2026-07` (`v2026.07.01`, in-force from `2026-07-01`, Vlaamse Overheid Departement Werk en Sociale Economie): Optional private-sector Flemish *aanmoedigingspremie zorgkrediet* (`11%` BV, max `12` months career credit; active in 2026 ONLY for primary workplaces in the **Vlaams Gewest** — **excludes Brussels-Capital Region** (P0-02); requires paid RVA `C62` decision, `>= 12` months continuous employment, prior-year FTE threshold, and excludes weekly flexible full-time parental leave; social-profit harmonization takes effect `2027-01-01`).
  - Strict separation between **(A) Official Statutory RVA Net Allowance** (exact barema table), **(B) Optional Official Flemish Net Premie** (exact `vlaanderen.be` barema table, gated on `vlaamsGewestWorkplace === '1'` and `paidRvaMonths > 0`), and **(C) Simplified Marginal Net Salary Retention Estimator** (user-editable combined marginal RSZ + income-tax rate, explicitly labeled as an estimate; handles `currentNet === 0` cleanly with `retention = N/A` and zero division-by-zero).
  - Scope exclusions: Public sector / education / autonomous public enterprises (`openbare sector` / `onderwijs`), part-time prior employment (`< 100%` FTE prior contract), weekly flexible full-time splitting (excluded from Flemish premie), general *tijdskrediet* (CAO nr. 103), CAO nr. 64 unpaid parental leave, medical assistance / palliative / informal carer thematic leaves, social-profit pre-2027 transitional Flemish premie rates, Brussels-Capital / Walloon workplaces for Flemish premie, end-of-year personal income tax reconciliation (`personenbelasting` / `gemeentebelasting`), meal vouchers (`maaltijdcheques`), and company car benefits are out of scope.
  - Refuse calculation and retract outputs on negative/non-numeric inputs, `currentNet > currentGross`, `leaveMonths` violating mode bounds or statutory block multiples, `marginalTaxRate` outside `[0%, 65%]`, `remainingZorgkredietMonths` outside `[0, 12]`, or unsupported modes.
- **Review**: Independently audited by Codex R0 (`01a2c766-ba50-7e03-a666-cb728a42ac58`) against Belgian primary legislation (`ejustice.just.fgov.be`), FOD WASO (`werk.belgie.be`), RVA/ONEM T19 & `2026-09-01` barema tables (`rva.be` / `onem.be`), and Flemish government *aanmoedigingspremie zorgkrediet* guidance (`vlaanderen.be`). All 2 P0, 5 P1, and 3 P2 findings resolved.

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | Belgian Federal Legislation (Justel) — *Koninklijk besluit van 29 oktober 1997 tot invoering van een recht op ouderschapsverlof in het kader van de onderbreking van de beroepsloopbaan* (consolidated text, incl. 2012-03-08 4th-month paid cutoff & 2019 `1/10` / flexibility amendments) | `1997-11-07` – `2027-02-28` | `in-force` | https://www.ejustice.just.fgov.be/eli/besluit/1997/10/29/1997012760/justel |
| S2 | RVA (Rijksdienst voor Arbeidsvoorziening) — *Bedragen (barema's) - Thematische verloven (Privésector)* (`2026-09-01` indexed gross & net monthly allowances after `10.13%` / `17.15%` bedrijfsvoorheffing) | `2026-09-01` – `2027-02-28` | `in-force` | https://www.rva.be/burgers/loopbaanonderbreking-tijdskrediet-en-thematische-verloven/bedragen-thematische-verloven |
| S3 | RVA — *Infoblad T19: Ouderschapsverlof* (4 modes, max durations 4/8/20/40 mo, `2012-03-08` paid-month cutoff, block splits, age limits `< 12` / `< 21` disabled `>= 66%` / 4 pts pillar 1 / 9 pts total, seniority 12-in-15m, `1/10` employer consent & 1-month silent deemed consent, single-parent elevated cutoff at age 12/21) | `2019-06-01` – `2027-02-28` | `in-force` | https://www.rva.be/burgers/loopbaanonderbreking-tijdskrediet-en-thematische-verloven/thematische-verloven/ouderschapsverlof |
| S4 | ONEM (Office national de l'Emploi) — *Montants (barèmes) - Congés thématiques (Secteur privé)* & *Feuille info T19 - Congé parental* (`2026-09-01` indexed barèmes & précompte professionnel `10,13%` / `17,15%`) | `2026-09-01` – `2027-02-28` | `in-force` | https://www.onem.be/citoyens/interruption-de-carriere-credit-temps-et-conges-thematiques/montants-conges-thematiques |
| S5 | FOD Werkgelegenheid, Arbeid en Sociaal Overleg (WASO) — *Thematische verloven: Ouderschapsverlof* (employment law framework, 12-in-15 months seniority prior to written notice, notice periods, dismissal protection, separation from tijdskrediet) | `2019-06-01` – `2027-02-28` | `in-force` | https://werk.belgie.be/nl/themas/feestdagen-en-verloven/thematische-verloven/ouderschapsverlof |
| S6 | Vlaamse Overheid (Departement Werk en Sociale Economie) — *Vlaamse aanmoedigingspremie: Zorgkrediet (Privésector)* (`2026-07-01` indexed gross/net amounts after `11%` BV, **Vlaams Gewest** workplace requirement, 12-month career cap, RVA `C62` paid-allowance prerequisite, `2027-01-01` social-profit harmonization) | `2026-07-01` – `2027-02-28` | `in-force` | https://www.vlaanderen.be/vlaamse-aanmoedigingspremies |
| S7 | Belgian Social Security Portal — *Break@work* (official electronic application & remaining parental leave credit verification) | `2026-01-01` – `2027-02-28` | `in-force` | https://www.socialsecurity.be/citizen/nl/static/applics/breakatwork/index.htm |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 RVA / ONEM Statutory Barema Table — Private Sector (Indexed `2026-09-01`, Full-Time Prior Employment)

All figures are **exact published RVA/ONEM monthly amounts** in EUR (replicated verbatim as integer eurocents — never recomputed from floats to avoid 1-cent rounding drift against official `rva.be` tables).

| Mode (`mode`) | Work % | Max Leave Months / Child | Paid RVA Cap (`born >= 2012-03-08` / `< 2012-03-08`) | Statutory Block Multiple | Employer Consent | Withholding (`BV`) | Standard (`samenwonend`) Gross / Net | Single-Parent Elevated (`alleenwonend met kind ten laste`) Gross / Net | Intermediate Single (`alleenwonend` non-enhanced) Gross / Net |
|---|---|---|---|---|---|---|---|---|---|
| `full` (Volledig) | `0%` | `4` mo | `4` mo / `3` mo | `1` mo (`1..4`) | Statutory right (max 6m deferral) | `10.13%` | `€1,080.08` / `€970.67` | `€1,840.08` / `€1,653.69` | `€1,080.08` / `€970.67` |
| `half` (`1/2`) | `50%` | `8` mo | `8` mo / `6` mo | `2` mo (`2,4,6,8`); `1` mo w/ consent | Statutory right (`2m` blocks); consent for `1m` flex | `17.15%` | `€540.03` / `€447.42` | `€920.04` / `€762.26` | `€540.03` / `€447.42` |
| `fifth` (`1/5`) | `80%` | `20` mo | `20` mo / `15` mo | `5` mo (`5,10,15,20`) | Statutory right (max 6m deferral) | `17.15%` | `€183.20` / `€151.79` | `€368.01` / `€304.90` | `€246.37` / `€204.12` |
| `tenth` (`1/10`) | `90%` | `40` mo | `40` mo / `30` mo | `10` mo (`10,20,30,40`) | **Required** (deemed silent consent if no written reply within 1 mo) | `17.15%` | `€91.60` / `€75.90` | `€184.00` / `€152.45` | `€123.18` / `€102.06` |

> **Single-Parent Elevated Rate Conditions & Conservative Age-Boundary Disclosure (P1-02 / P1-04, S2 / S3)**: Applies to an employee living **exclusively** with one or more dependent children (`uitsluitend samenwonend met één of meerdere kinderen ten laste`), who is a first-degree parent (or shares daily upbringing) of the child for whom parental leave is taken, while the child is `< 12` years old (or `< 21` if disabled). Under T19, the elevated single-parent rate **stops the month after the child turns 12 (or 21 if disabled)** even if an approved leave period continues past that birthday (falling back to the standard/intermediate tier for remaining months). Because `childAgeYears` is entered as a whole integer year (e.g., an 11-year-old may already be `11y 11m`), v1.0 models a **fixed starting-tier estimate** and conservatively triggers `singleParentAgeBoundaryWarning = true` whenever `childAgeYears * 12 + 11 + leaveMonths > ageLimitYears * 12` under `single_parent_elevated`, explicitly flagging that total RVA/net figures are a fixed-starting-tier estimate.

### 3.2 Optional Vlaamse Aanmoedigingspremie (`Zorgkrediet` — Private Sector, Indexed `2026-07-01`)

Status in 2026: **Active** for private-sector workplaces located in the **Vlaams Gewest ONLY** (**Brussels-Capital Region and Wallonia are excluded**, P0-02). From `2027-01-01`, higher social-profit rates harmonize down to these private-sector levels (only *landingsbanen* in social-profit is phased out in 2027).

**Mandatory Prerequisites (S6)**:
1. Primary workplace (`exploitatiezetel`) in the **Vlaams Gewest** (`vlaamsGewestWorkplace === '1'`).
2. Approved **paid** RVA `C62` decision (`paidRvaMonths > 0`; unpaid parental leave months do NOT qualify).
3. At least `12` consecutive months of employment contract prior to interruption (which **may span multiple employers**), meeting the prior-year working-time fraction threshold (`>= 75%` prior FTE; full-time `100%` prior FTE required for `1/5` and `1/10` thematic leave).
4. Excludes weekly flexible full-time parental leave splitting (standard monthly blocks only).
5. Subject to `11%` `bedrijfsvoorheffing`, capped at `min(paidRvaMonths, remainingZorgkredietMonths)` (`0 <= remainingZorgkredietMonths <= 12`).

| Mode (from 100% prior FTE, thematic leave) | Work % During Leave | Monthly Gross (`2026-07-01`) | Monthly Net (after `11%` BV) | Statutory Basis |
|---|---|---|---|---|
| `full` (Volledig) | `0%` | `€261.15` | `€232.42` | S6 (`vlaanderen.be`) |
| `half` (`1/2`) | `50%` | `€174.10` | `€154.95` | S6 (`vlaanderen.be`) |
| `fifth` (`1/5`, thematic leave only) | `80%` | `€87.05` | `€77.47` | S6 (`vlaanderen.be`) |
| `tenth` (`1/10`, thematic leave only) | `90%` | `€43.53` | `€38.74` | S6 (`vlaanderen.be`) |

- Optional Flemish single-parent supplement (`alleenstaande` extra premie, where eligible): `+€64.42` gross / `+€57.33` net per month.

### 3.3 Formula, Calculation Order & Exact BigInt Integer Rounding

All monetary arithmetic is performed in **exact `BigInt` integer eurocents** (`1 EUR = 100n` cents; half-up rounding `roundHalfUp(num, den) = (num * 2n + den) / (2n * den)` for non-negative `num, den > 0n`).

1. **Statutory Input & Cross-Field Guards (Reject & Retract on Violation)**:
   - `mode` in `['full', 'half', 'fifth', 'tenth']`; `familyStatus` in `['standard', 'single_parent_elevated', 'single_intermediate']`.
   - `maxLeaveMonths`: `full -> 4`, `half -> 8`, `fifth -> 20`, `tenth -> 40`.
   - `leaveMonths` integer in `[1, maxLeaveMonths]` AND must satisfy statutory block multiples (P1-03):
     - `full`: `leaveMonths % 1 === 0` (`1..4`).
     - `half`: `employerConsent === '1'` ? `leaveMonths % 1 === 0` (`1..8`) : `leaveMonths % 2 === 0` (`2, 4, 6, 8`).
     - `fifth`: `leaveMonths % 5 === 0` (`5, 10, 15, 20`).
     - `tenth`: `leaveMonths % 10 === 0` (`10, 20, 30, 40`).
   - `currentGrossCents >= 0n`, `currentNetCents >= 0n`, and `currentNetCents <= currentGrossCents` (reject if `currentNetCents > currentGrossCents`).
   - `marginalRateBps` integer in `[0n, 6500n]` (`0.00%` to `65.00%`).
   - `remainingZorgkredietMonths` integer in `[0, 12]`.
   - `childAgeYears` integer in `[0, 25]`; `seniorityMonths` integer in `[0, 600]`.
2. **Eligibility Gate (P1-04)**:
   - `childDisabled`: Statutory threshold (`>= 66%` physical/mental incapacity, OR `>= 4` points in pillar 1, OR `>= 9` points total across all 3 pillars of the medical-social disability scale).
   - `ageLimitYears = childDisabled ? 21 : 12`.
   - `ageEligible = childAgeYears < ageLimitYears` (must start **before** the child's 12th / 21st birthday).
   - `seniorityEligible = seniorityMonths >= 12` (statutory gate: at least `12` months under employment contract with the same private-sector employer within the `15` months preceding written notice to employer; UI input captures qualifying months within that 15-month window or total continuous months with the employer when `>= 12`).
   - `consentEligible = (mode !== 'tenth') || employerConsent === true`.
   - `eligible = ageEligible && seniorityEligible && consentEligible`.
   - If `!eligible`: statutory RVA allowance = `€0.00` (`0n` cents), Flemish premie = `€0.00`, return explicit ineligibility status (`INELIGIBLE_CHILD_AGE`, `INELIGIBLE_SENIORITY`, or `INELIGIBLE_EMPLOYER_CONSENT`).
3. **Paid vs Unpaid RVA Months (`2012-03-08` Cutoff — P0-01)**:
   - `paidRvaCapMonths = bornBefore20120308 ? (maxLeaveMonths * 3 / 4) : maxLeaveMonths` (`3, 6, 15, 30` vs `4, 8, 20, 40`).
   - `paidRvaMonths = eligible ? Math.min(leaveMonths, paidRvaCapMonths) : 0`.
   - `unpaidLeaveMonths = eligible ? (leaveMonths - paidRvaMonths) : 0`.
   - Full-time equivalent credit consumed (in tenths of a full-time month, exact integer): `fteTenthsUsed = leaveMonths * (40 / maxLeaveMonths)` out of `40` tenths (`4.0` FTE months).
4. **Official Statutory RVA Allowance**:
   - Exact barema lookup `(rvaMonthlyGrossCents, rvaMonthlyNetCents)` by `(mode, familyStatus)` from Section 3.1 (zero when `!eligible`).
   - `rvaMonthlyTaxCents = rvaMonthlyGrossCents - rvaMonthlyNetCents`.
   - `rvaTotalGrossCents = BigInt(paidRvaMonths) * rvaMonthlyGrossCents`.
   - `rvaTotalNetCents = BigInt(paidRvaMonths) * rvaMonthlyNetCents`.
5. **Optional Official Flemish Aanmoedigingspremie (P0-02)**:
   - Eligible only if `includeFlemishPremie === true && vlaamsGewestWorkplace === true && eligible && paidRvaMonths > 0`.
   - `vlaamseMonths = flemishEligible ? Math.min(paidRvaMonths, remainingZorgkredietMonths) : 0`.
   - Base monthly lookup from Section 3.2 (zero if `vlaamseMonths === 0`), plus `+6442n` gross / `+5733n` net if `includeFlemishSingleSupplement === true && familyStatus !== 'standard' && vlaamseMonths > 0`.
   - `vlaamseTotalGrossCents = BigInt(vlaamseMonths) * vlaamseMonthlyGrossCents`.
   - `vlaamseTotalNetCents = BigInt(vlaamseMonths) * vlaamseMonthlyNetCents`.
6. **Simplified Net Salary Retention Comparison (Explicitly Labeled Estimator — P1-05)**:
   - Let `leaveFraction = (leaveNum, leaveDen)`: `full -> (1n, 1n)`, `half -> (1n, 2n)`, `fifth -> (1n, 5n)`, `tenth -> (1n, 10n)`.
   - If `mode === 'full'`:
     - `estimatedReducedWorkNetCents = 0n`
     - `estimatedNetSalaryDropCents = currentNetCents`
   - Else (`half`, `fifth`, `tenth`):
     - `grossSalaryDropCents = roundHalfUp(currentGrossCents * leaveNum, leaveDen)`
     - `rawNetDropCents = roundHalfUp(grossSalaryDropCents * (10000n - marginalRateBps), 10000n)`
     - `estimatedNetSalaryDropCents = rawNetDropCents > currentNetCents ? currentNetCents : rawNetDropCents`
     - `estimatedReducedWorkNetCents = currentNetCents - estimatedNetSalaryDropCents`
   - Monthly combined net (during paid RVA + Flemish-premie months, paid RVA-only months, and any unpaid RVA months):
     - `combinedMonthlyNetWithVlaamseCents = estimatedReducedWorkNetCents + rvaMonthlyNetCents + (vlaamseMonths > 0 ? vlaamseMonthlyNetCents : 0n)`
     - `combinedMonthlyNetRvaOnlyCents = estimatedReducedWorkNetCents + rvaMonthlyNetCents`
     - `totalLeaveNetIncomeCents = BigInt(leaveMonths) * estimatedReducedWorkNetCents + rvaTotalNetCents + vlaamseTotalNetCents`
     - **Zero-Salary Guard (P1-05)**: If `currentNetCents === 0n`, `netRetentionAvailable = false`, `netRetentionBps = 0n` (UI renders `"N/A"` — never divides by zero); otherwise `netRetentionAvailable = true` and `netRetentionBps = roundHalfUp(combinedMonthlyNetWithVlaamseCents * 10000n, currentNetCents)`.
     - `netMonthlyGapCents = combinedMonthlyNetWithVlaamseCents - currentNetCents`.

### 3.4 Eligibility, Exceptions & Exclusions

- **Statutory Notice & Protection (S1, S3, S5)**: Written notice to employer 2 to 3 months before start date; dismissal protection runs from written notice until 3 months after leave ends; thematic leave does NOT consume general *tijdskrediet* entitlement.
- **Exclusions**: Public sector / education baremas, part-time prior employment (`< 100%` FTE), weekly flexible full-time splitting, Brussels/Walloon workplaces for Flemish premie, final annual Belgian tax return settlement (`personenbelasting` where RVA `10.13%` / `17.15%` and Flemish `11%` withholding are prepayments), and social-profit pre-2027 Flemish premie transitional rates.

---

## 4. Independent Ground-Truth Spot Checks（6 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory tables BEFORE coding:

1. **Case 1 (Standard `1/5` Ouderschapsverlof — Wednesday Off, 20 Months, Born `>= 2012-03-08`, No Flemish Premie)**: `mode = 'fifth'`, `familyStatus = 'standard'`, `leaveMonths = 20`, `bornBefore20120308 = false`, `childAgeYears = 4`, `childDisabled = false`, `seniorityMonths = 24`, `currentGross = €4,000.00`, `currentNet = €2,550.00`, `marginalRate = 50.00%`, `includeFlemishPremie = false` → `paidRvaMonths = 20`, `unpaidLeaveMonths = 0`; RVA statutory (`2026-09-01`, `17.15%` BV) = `€183.20` gross / **`€151.79` net/mo**; 20-mo Total RVA = `€3,664.00` gross / **`€3,035.80` net**; Simplified estimator: gross drop = `€800.00`, net salary drop = `€400.00`, reduced work net = `€2,150.00`, combined monthly net = `€2,150.00 + €151.79` = **`€2,301.79`** (gap `-€248.21/mo`, retention = **`90.27%`**, 20-mo total net = `20 × €2,150.00 + €3,035.80` = **`€46,035.80`**).
2. **Case 2 (Single-Parent Elevated `full` Ouderschapsverlof — 4 Months, Vlaams Gewest Flemish Premie)**: `mode = 'full'`, `familyStatus = 'single_parent_elevated'`, `leaveMonths = 4`, `bornBefore20120308 = false`, `childAgeYears = 2`, `childDisabled = false`, `seniorityMonths = 18`, `currentGross = €3,500.00`, `currentNet = €2,350.00`, `includeFlemishPremie = true`, `vlaamsGewestWorkplace = true`, `remainingZorgkredietMonths = 12`, `includeFlemishSingleSupplement = false` → `paidRvaMonths = 4`, `vlaamseMonths = 4`; RVA statutory (`2026-09-01`, `10.13%` BV) = `€1,840.08` gross / **`€1,653.69` net/mo** (4-mo Total RVA Net = **`€6,614.76`**); Flemish Premie (`2026-07-01`, `11%` BV) = `€261.15` gross / **`€232.42` net/mo** (4-mo Total Flemish Net = **`€929.68`**); Combined Monthly Net (`€0` salary) = `€1,653.69 + €232.42` = **`€1,886.11`** (retention = **`80.26%`**, 4-mo Total Net = **`€7,544.44`**).
3. **Case 3 (Standard `1/2` Half-Time Ouderschapsverlof — 8 Months, No Flemish Premie)**: `mode = 'half'`, `familyStatus = 'standard'`, `leaveMonths = 8`, `bornBefore20120308 = false`, `childAgeYears = 6`, `childDisabled = false`, `seniorityMonths = 36`, `currentGross = €3,600.00`, `currentNet = €2,350.00`, `marginalRate = 45.00%`, `includeFlemishPremie = false` → `paidRvaMonths = 8`; RVA statutory (`2026-09-01`, `17.15%` BV) = `€540.03` gross / **`€447.42` net/mo** (8-mo Total RVA Gross = `€4,320.24`, Total RVA Net = **`€3,579.36`**); Simplified estimator: gross drop = `€1,800.00`, net salary drop = `€1,800.00 × 55% = €990.00`, reduced work net = `€1,360.00`, combined monthly net = `€1,360.00 + €447.42` = **`€1,807.42`** (retention = **`76.91%`**, 8-mo Total Net = `8 × €1,360.00 + €3,579.36` = **`€14,459.36`**).
4. **Case 4 (Single-Parent Elevated `1/10` Ouderschapsverlof — 40 Months, Disabled Child Age 15 Born Before `2012-03-08`, Vlaams Gewest Flemish Premie Capped at 12 Months)**: `mode = 'tenth'`, `familyStatus = 'single_parent_elevated'`, `leaveMonths = 40`, `bornBefore20120308 = true`, `employerConsent = true`, `childAgeYears = 15`, `childDisabled = true` (`< 21` eligible), `seniorityMonths = 60`, `currentGross = €3,800.00`, `currentNet = €2,450.00`, `marginalRate = 50.00%`, `includeFlemishPremie = true`, `vlaamsGewestWorkplace = true`, `remainingZorgkredietMonths = 12`, `includeFlemishSingleSupplement = false` → `paidRvaMonths = min(40, 30) = 30`, `unpaidLeaveMonths = 10` (final FTE month unpaid due to `< 2012-03-08` cutoff!); RVA statutory (`2026-09-01`, `17.15%` BV) = `€184.00` gross / **`€152.45` net/mo** (`30 × €152.45` = **`€4,573.50`** Total RVA Net); Flemish Premie (`1/10` thematic leave) = `€43.53` gross / **`€38.74` net/mo** for `min(30, 12) = 12` mo (Total Flemish Net = **`€464.88`**); Simplified estimator: gross drop = `€380.00`, net salary drop = `€190.00`, reduced work net = `€2,260.00`; Months 1–12 combined net = **`€2,451.19`** (`100.05%`), Months 13–30 combined net = **`€2,412.45`** (`98.47%`), Months 31–40 (unpaid RVA) = **`€2,260.00`**; 40-month Total Net = `40 × €2,260.00 (€90,400.00) + €4,573.50 + €464.88` = **`€95,438.38`**.
5. **Case 5 (Single-Parent Elevated vs Intermediate Single Tier in `1/5` Mode — 10 Months, Plus Zero-Salary Guard)**: `mode = 'fifth'`, `leaveMonths = 10`, `bornBefore20120308 = false`, `childAgeYears = 3`, `childDisabled = false`, `seniorityMonths = 15`, `currentGross = €0.00`, `currentNet = €0.00` → (a) `single_parent_elevated` = `€368.01` gross / **`€304.90` net/mo** (`10 × €304.90` = **`€3,049.00`** total net, `netRetentionAvailable = false` / `"N/A"`); (b) `single_intermediate` = `€246.37` gross / **`€204.12` net/mo** (`10 × €204.12` = **`€2,041.20`** total net; delta = **`-€1,007.80`** over 10 months).
6. **Case 6 (Eligibility Gate & Brussels Workplace Exclusion)**: (a) `childAgeYears = 12`, `childDisabled = false`, `seniorityMonths = 24`, `mode = 'full'`, `leaveMonths = 4` → `INELIGIBLE_CHILD_AGE`, RVA Gross = **`€0.00`**, RVA Net = **`€0.00`**; (b) `childAgeYears = 5`, `childDisabled = false`, `seniorityMonths = 10`, `mode = 'fifth'`, `leaveMonths = 5` → `INELIGIBLE_SENIORITY`, RVA Gross = **`€0.00`**, RVA Net = **`€0.00`**; (c) Eligible `full` 4m standard with `includeFlemishPremie = true`, `vlaamsGewestWorkplace = false` (Brussels workplace) → RVA Net = **`€3,882.68`** (`4 × €970.67`), Flemish Premie = **`€0.00`** (`vlaamseMonths = 0`).

---

## 5. Uncertainties & Open Questions

- None.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| `2026-12-30` | Initial R0 statutory research + Codex R0 dual-audit (`01a2c766-ba50-7e03-a666-cb728a42ac58`) fixes: `2012-03-08` paid-month cutoff (P0-01), Vlaams Gewest-only Flemish premie scope (P0-02), fixed-rate snapshot & Dec 2026 health index note (P1-01), single-parent age-12/21 cutoff disclosure (P1-02), statutory block multiples (P1-03), disability/seniority definitions (P1-04), zero-salary N/A retention guard (P1-05), canonical URLs & T19 silent consent note (P2-01..03) | `verified-enacted-in-force` | S1, S2, S3, S4, S5, S6, S7 | Updated `docs/LAW-SPEC.md` and marked `R0-VERIFIED`; cleared for build |
