'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "be-ouderschapsverlof",
  "revision": "1.1.0",
  "mode": "production",
  "templates": [
    "A",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "BE",
    "jurisdiction": "Belgium-Private-Sector",
    "taxYear": 2026,
    "effectiveFrom": "2026-09-01",
    "effectiveTo": "2027-02-28",
    "reviewDue": "2027-02-01",
    "authority": "RVA / ONEM (Infoblad T19 & Barema Thematische Verloven Privésector 2026-09-01) · FOD WASO (KB 29 okt 1997) · Vlaamse Overheid (Aanmoedigingspremie Zorgkrediet 2026-07-01)",
    "officialUrl": "https://www.rva.be/burgers/loopbaanonderbreking-tijdskrediet-en-thematische-verloven/bedragen-thematische-verloven/bedragen-thematische-verloven-privesector",
    "checkedAt": "2026-12-30",
    "timeZone": "Europe/Brussels",
    "sources": [
      "ejustice.just.fgov.be — Koninklijk besluit van 29 oktober 1997 tot invoering van een recht op ouderschapsverlof in het kader van de onderbreking van de beroepsloopbaan (geconsolideerde tekst, incl. 2012-03-08 4e maand onbetaald & 2019 1/10).",
      "rva.be — Bedragen (barema's) Thematische verloven Privésector (geïndexeerd 2026-09-01, bedrijfsvoorheffing 10,13% voltijds / 17,15% halftijds, 1/5 & 1/10) en Infoblad T19 Ouderschapsverlof.",
      "onem.be — Montants (barèmes) Congés thématiques Secteur privé (2026-09-01) & Feuille info T19 Congé parental.",
      "werk.belgie.be — FOD WASO Thematische verloven: Ouderschapsverlof (12 op 15 maanden anciënniteit, opzegtermijnen, ontslagbescherming).",
      "vlaanderen.be — Vlaamse aanmoedigingspremie Zorgkrediet Privésector (geïndexeerd 2026-07-01, 11% BV, Vlaams Gewest exploitatiezetel, max 12 maanden)."
    ],
    "exclusions": [
      "Public sector, education, and autonomous public enterprises (openbare sector / onderwijs) baremas are excluded.",
      "Part-time prior employment (< 100% FTE), weekly flexible full-time splitting, general tijdskrediet (CAO nr. 103), CAO nr. 64 unpaid leave, and non-Flemish (Brussels-Capital / Walloon) workplaces for Vlaamse aanmoedigingspremie are excluded.",
      "Simplified marginal net salary retention is an estimate only; final annual personenbelasting, gemeentebelasting, meal vouchers, and company car benefits are excluded."
    ],
    "assumptions": [
      "Fixed-rate 2026-09-01 RVA/ONEM barema & 2026-07-01 Vlaamse aanmoedigingspremie snapshot in exact BigInt integer eurocents (zero float drift).",
      "Single-parent elevated RVA rate stops the month after the child turns 12 (or 21 if disabled); v1.0 models a fixed monthly tier and displays an age-boundary notice when leave crosses that birthday.",
      "For children born or adopted before 2012-03-08, the final full-time-equivalent month is unpaid by RVA (paid caps: Full 3/4m, 1/2 6/8m, 1/5 15/20m, 1/10 30/40m)."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "be-rva-2026-09",
      "from": "2026-09-01",
      "toExclusive": "2027-03-01",
      "paramsRef": "be2026_09"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "mode",
      "type": "enum",
      "options": [
        "full",
        "half",
        "fifth",
        "tenth"
      ],
      "default": "fifth",
      "privacy": "public",
      "required": true
    },
    {
      "id": "familyStatus",
      "type": "enum",
      "options": [
        "standard",
        "single_parent_elevated",
        "single_intermediate"
      ],
      "default": "standard",
      "privacy": "private",
      "required": true
    },
    {
      "id": "leaveMonths",
      "type": "integer",
      "min": "1",
      "max": "40",
      "default": "20",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "bornBefore20120308",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "childAgeYears",
      "type": "integer",
      "min": "0",
      "max": "25",
      "default": "4",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "childDisabled",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "seniorityMonths",
      "type": "integer",
      "min": "0",
      "max": "600",
      "default": "24",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "employerConsent",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "includeFlemishPremie",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "vlaamsGewestWorkplace",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "remainingZorgkredietMonths",
      "type": "integer",
      "min": "0",
      "max": "12",
      "default": "12",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "includeFlemishSingleSupplement",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "currentGrossEur",
      "type": "money",
      "min": "0",
      "max": "5000000",
      "default": "4000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "currentNetEur",
      "type": "money",
      "min": "0",
      "max": "5000000",
      "default": "2550.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "marginalTaxRateBps",
      "type": "integer",
      "min": "0",
      "max": "6500",
      "default": "5000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "fifthWednesdayOff",
      "kind": "official",
      "values": {
        "mode": "fifth",
        "familyStatus": "standard",
        "leaveMonths": "20",
        "bornBefore20120308": "0",
        "childAgeYears": "4",
        "childDisabled": "0",
        "seniorityMonths": "24",
        "employerConsent": "0",
        "includeFlemishPremie": "0",
        "vlaamsGewestWorkplace": "1",
        "remainingZorgkredietMonths": "12",
        "includeFlemishSingleSupplement": "0",
        "currentGrossEur": "4000.00",
        "currentNetEur": "2550.00",
        "marginalTaxRateBps": "5000"
      }
    },
    {
      "id": "singleParentFullVl",
      "kind": "official",
      "values": {
        "mode": "full",
        "familyStatus": "single_parent_elevated",
        "leaveMonths": "4",
        "bornBefore20120308": "0",
        "childAgeYears": "2",
        "childDisabled": "0",
        "seniorityMonths": "18",
        "employerConsent": "0",
        "includeFlemishPremie": "1",
        "vlaamsGewestWorkplace": "1",
        "remainingZorgkredietMonths": "12",
        "includeFlemishSingleSupplement": "0",
        "currentGrossEur": "3500.00",
        "currentNetEur": "2350.00",
        "marginalTaxRateBps": "5000"
      }
    },
    {
      "id": "halfTime8m",
      "kind": "official",
      "values": {
        "mode": "half",
        "familyStatus": "standard",
        "leaveMonths": "8",
        "bornBefore20120308": "0",
        "childAgeYears": "6",
        "childDisabled": "0",
        "seniorityMonths": "36",
        "employerConsent": "0",
        "includeFlemishPremie": "0",
        "vlaamsGewestWorkplace": "1",
        "remainingZorgkredietMonths": "12",
        "includeFlemishSingleSupplement": "0",
        "currentGrossEur": "3600.00",
        "currentNetEur": "2350.00",
        "marginalTaxRateBps": "4500"
      }
    },
    {
      "id": "tenthPre2012Disabled",
      "kind": "official",
      "values": {
        "mode": "tenth",
        "familyStatus": "single_parent_elevated",
        "leaveMonths": "40",
        "bornBefore20120308": "1",
        "childAgeYears": "15",
        "childDisabled": "1",
        "seniorityMonths": "60",
        "employerConsent": "1",
        "includeFlemishPremie": "1",
        "vlaamsGewestWorkplace": "1",
        "remainingZorgkredietMonths": "12",
        "includeFlemishSingleSupplement": "0",
        "currentGrossEur": "3800.00",
        "currentNetEur": "2450.00",
        "marginalTaxRateBps": "5000"
      }
    }
  ],
  "params": {
    "be2026_09": {
      "rvaFullStdGross": "108008",
      "rvaFullStdNet": "97067",
      "rvaFullSingleGross": "184008",
      "rvaFullSingleNet": "165369",
      "rvaHalfStdGross": "54003",
      "rvaHalfStdNet": "44742",
      "rvaHalfSingleGross": "92004",
      "rvaHalfSingleNet": "76226",
      "rvaFifthStdGross": "18320",
      "rvaFifthStdNet": "15179",
      "rvaFifthSingleGross": "36801",
      "rvaFifthSingleNet": "30490",
      "rvaFifthInterGross": "24637",
      "rvaFifthInterNet": "20412",
      "rvaTenthStdGross": "9160",
      "rvaTenthStdNet": "7590",
      "rvaTenthSingleGross": "18400",
      "rvaTenthSingleNet": "15245",
      "rvaTenthInterGross": "12318",
      "rvaTenthInterNet": "10206",
      "vlFullGross": "26115",
      "vlFullNet": "23242",
      "vlHalfGross": "17410",
      "vlHalfNet": "15495",
      "vlFifthGross": "8705",
      "vlFifthNet": "7747",
      "vlTenthGross": "4353",
      "vlTenthNet": "3874",
      "vlSingleSuppGross": "6442",
      "vlSingleSuppNet": "5733",
      "maxSalaryCents": "5000000"
    }
  },
  "nodes": [
    {
      "id": "zero",
      "op": "const",
      "value": {
        "int": "0"
      }
    },
    {
      "id": "one",
      "op": "const",
      "value": {
        "int": "1"
      }
    },
    {
      "id": "two",
      "op": "const",
      "value": {
        "int": "2"
      }
    },
    {
      "id": "three",
      "op": "const",
      "value": {
        "int": "3"
      }
    },
    {
      "id": "four",
      "op": "const",
      "value": {
        "int": "4"
      }
    },
    {
      "id": "five",
      "op": "const",
      "value": {
        "int": "5"
      }
    },
    {
      "id": "eight",
      "op": "const",
      "value": {
        "int": "8"
      }
    },
    {
      "id": "ten",
      "op": "const",
      "value": {
        "int": "10"
      }
    },
    {
      "id": "eleven",
      "op": "const",
      "value": {
        "int": "11"
      }
    },
    {
      "id": "twelve",
      "op": "const",
      "value": {
        "int": "12"
      }
    },
    {
      "id": "twenty",
      "op": "const",
      "value": {
        "int": "20"
      }
    },
    {
      "id": "twentyOne",
      "op": "const",
      "value": {
        "int": "21"
      }
    },
    {
      "id": "forty",
      "op": "const",
      "value": {
        "int": "40"
      }
    },
    {
      "id": "tenThousand",
      "op": "const",
      "value": {
        "int": "10000"
      }
    },
    {
      "id": "isFull",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        "full"
      ]
    },
    {
      "id": "isHalf",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        "half"
      ]
    },
    {
      "id": "isFifth",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        "fifth"
      ]
    },
    {
      "id": "isTenth",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        "tenth"
      ]
    },
    {
      "id": "isSingleElev",
      "op": "logic.eq",
      "args": [
        "$in.familyStatus",
        "single_parent_elevated"
      ]
    },
    {
      "id": "isSingleInter",
      "op": "logic.eq",
      "args": [
        "$in.familyStatus",
        "single_intermediate"
      ]
    },
    {
      "id": "isAnySingle",
      "op": "logic.or",
      "args": [
        "$n.isSingleElev",
        "$n.isSingleInter"
      ]
    },
    {
      "id": "isPre2012",
      "op": "logic.eq",
      "args": [
        "$in.bornBefore20120308",
        "1"
      ]
    },
    {
      "id": "isDisabled",
      "op": "logic.eq",
      "args": [
        "$in.childDisabled",
        "1"
      ]
    },
    {
      "id": "hasConsent",
      "op": "logic.eq",
      "args": [
        "$in.employerConsent",
        "1"
      ]
    },
    {
      "id": "wantFlemish",
      "op": "logic.eq",
      "args": [
        "$in.includeFlemishPremie",
        "1"
      ]
    },
    {
      "id": "inVlaamsGewest",
      "op": "logic.eq",
      "args": [
        "$in.vlaamsGewestWorkplace",
        "1"
      ]
    },
    {
      "id": "wantVlSupp",
      "op": "logic.eq",
      "args": [
        "$in.includeFlemishSingleSupplement",
        "1"
      ]
    },
    {
      "id": "maxLeaveHalfOrMore",
      "op": "logic.if",
      "args": [
        "$n.isHalf",
        "$n.eight",
        "$n.forty"
      ]
    },
    {
      "id": "maxLeaveNonFull",
      "op": "logic.if",
      "args": [
        "$n.isFifth",
        "$n.twenty",
        "$n.maxLeaveHalfOrMore"
      ]
    },
    {
      "id": "maxLeaveMonths",
      "op": "logic.if",
      "args": [
        "$n.isFull",
        "$n.four",
        "$n.maxLeaveNonFull"
      ]
    },
    {
      "id": "halfBlock",
      "op": "logic.if",
      "args": [
        "$n.hasConsent",
        "$n.one",
        "$n.two"
      ]
    },
    {
      "id": "blockHalfOrTenth",
      "op": "logic.if",
      "args": [
        "$n.isHalf",
        "$n.halfBlock",
        "$n.ten"
      ]
    },
    {
      "id": "blockNonFull",
      "op": "logic.if",
      "args": [
        "$n.isFifth",
        "$n.five",
        "$n.blockHalfOrTenth"
      ]
    },
    {
      "id": "blockMultiple",
      "op": "logic.if",
      "args": [
        "$n.isFull",
        "$n.one",
        "$n.blockNonFull"
      ]
    },
    {
      "id": "grossMinusNet",
      "op": "math.sub",
      "args": [
        "$in.currentGrossEur",
        "$in.currentNetEur"
      ]
    },
    {
      "id": "guardNetVsGross",
      "op": "round.clamp",
      "args": [
        "$n.grossMinusNet"
      ],
      "hardMin": {
        "int": "0"
      },
      "errorField": "currentNetEur"
    },
    {
      "id": "maxMinusLeave",
      "op": "math.sub",
      "args": [
        "$n.maxLeaveMonths",
        "$in.leaveMonths"
      ]
    },
    {
      "id": "guardMaxLeave",
      "op": "round.clamp",
      "args": [
        "$n.maxMinusLeave"
      ],
      "hardMin": {
        "int": "0"
      },
      "errorField": "leaveMonths"
    },
    {
      "id": "leaveQuotient",
      "op": "math.divRound",
      "args": [
        "$in.leaveMonths",
        "$n.blockMultiple"
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "leaveMultipleProd",
      "op": "math.mul",
      "args": [
        "$n.leaveQuotient",
        "$n.blockMultiple"
      ]
    },
    {
      "id": "leaveMultipleRem",
      "op": "math.sub",
      "args": [
        "$in.leaveMonths",
        "$n.leaveMultipleProd"
      ]
    },
    {
      "id": "guardBlockMultiple",
      "op": "round.clamp",
      "args": [
        "$n.leaveMultipleRem"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": {
        "int": "0"
      },
      "errorField": "leaveMonths"
    },
    {
      "id": "guardsSum1",
      "op": "math.add",
      "args": [
        "$n.guardNetVsGross",
        "$n.guardMaxLeave"
      ]
    },
    {
      "id": "guardsSum2",
      "op": "math.add",
      "args": [
        "$n.guardsSum1",
        "$n.guardBlockMultiple"
      ]
    },
    {
      "id": "guardZero",
      "op": "math.mul",
      "args": [
        "$n.zero",
        "$n.guardsSum2"
      ]
    },
    {
      "id": "ageLimitYears",
      "op": "logic.if",
      "args": [
        "$n.isDisabled",
        "$n.twentyOne",
        "$n.twelve"
      ]
    },
    {
      "id": "ageEligible",
      "op": "logic.lt",
      "args": [
        "$in.childAgeYears",
        "$n.ageLimitYears"
      ]
    },
    {
      "id": "seniorityEligible",
      "op": "logic.gte",
      "args": [
        "$in.seniorityMonths",
        "$n.twelve"
      ]
    },
    {
      "id": "notTenth",
      "op": "logic.not",
      "args": [
        "$n.isTenth"
      ]
    },
    {
      "id": "consentEligible",
      "op": "logic.or",
      "args": [
        "$n.notTenth",
        "$n.hasConsent"
      ]
    },
    {
      "id": "eligStep1",
      "op": "logic.and",
      "args": [
        "$n.ageEligible",
        "$n.seniorityEligible"
      ]
    },
    {
      "id": "eligible",
      "op": "logic.and",
      "args": [
        "$n.eligStep1",
        "$n.consentEligible"
      ]
    },
    {
      "id": "paidCapPre2012",
      "op": "math.mulDivRound",
      "args": [
        "$n.maxLeaveMonths",
        "$n.three",
        "$n.four"
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "paidRvaCapMonths",
      "op": "logic.if",
      "args": [
        "$n.isPre2012",
        "$n.paidCapPre2012",
        "$n.maxLeaveMonths"
      ]
    },
    {
      "id": "paidRvaMonthsRaw",
      "op": "math.min",
      "args": [
        "$in.leaveMonths",
        "$n.paidRvaCapMonths"
      ]
    },
    {
      "id": "paidRvaMonths",
      "op": "logic.if",
      "args": [
        "$n.eligible",
        "$n.paidRvaMonthsRaw",
        "$n.zero"
      ]
    },
    {
      "id": "unpaidLeaveMonthsRaw",
      "op": "math.sub",
      "args": [
        "$in.leaveMonths",
        "$n.paidRvaMonths"
      ]
    },
    {
      "id": "unpaidLeaveMonths",
      "op": "logic.if",
      "args": [
        "$n.eligible",
        "$n.unpaidLeaveMonthsRaw",
        "$n.zero"
      ]
    },
    {
      "id": "fteScale",
      "op": "math.divRound",
      "args": [
        "$n.forty",
        "$n.maxLeaveMonths"
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "fteTenthsUsed",
      "op": "math.mul",
      "args": [
        "$in.leaveMonths",
        "$n.fteScale"
      ]
    },
    {
      "id": "rvaFullGross",
      "op": "logic.if",
      "args": [
        "$n.isSingleElev",
        "$p.rvaFullSingleGross",
        "$p.rvaFullStdGross"
      ]
    },
    {
      "id": "rvaFullNet",
      "op": "logic.if",
      "args": [
        "$n.isSingleElev",
        "$p.rvaFullSingleNet",
        "$p.rvaFullStdNet"
      ]
    },
    {
      "id": "rvaHalfGross",
      "op": "logic.if",
      "args": [
        "$n.isSingleElev",
        "$p.rvaHalfSingleGross",
        "$p.rvaHalfStdGross"
      ]
    },
    {
      "id": "rvaHalfNet",
      "op": "logic.if",
      "args": [
        "$n.isSingleElev",
        "$p.rvaHalfSingleNet",
        "$p.rvaHalfStdNet"
      ]
    },
    {
      "id": "rvaFifthNonElevGross",
      "op": "logic.if",
      "args": [
        "$n.isSingleInter",
        "$p.rvaFifthInterGross",
        "$p.rvaFifthStdGross"
      ]
    },
    {
      "id": "rvaFifthGross",
      "op": "logic.if",
      "args": [
        "$n.isSingleElev",
        "$p.rvaFifthSingleGross",
        "$n.rvaFifthNonElevGross"
      ]
    },
    {
      "id": "rvaFifthNonElevNet",
      "op": "logic.if",
      "args": [
        "$n.isSingleInter",
        "$p.rvaFifthInterNet",
        "$p.rvaFifthStdNet"
      ]
    },
    {
      "id": "rvaFifthNet",
      "op": "logic.if",
      "args": [
        "$n.isSingleElev",
        "$p.rvaFifthSingleNet",
        "$n.rvaFifthNonElevNet"
      ]
    },
    {
      "id": "rvaTenthNonElevGross",
      "op": "logic.if",
      "args": [
        "$n.isSingleInter",
        "$p.rvaTenthInterGross",
        "$p.rvaTenthStdGross"
      ]
    },
    {
      "id": "rvaTenthGross",
      "op": "logic.if",
      "args": [
        "$n.isSingleElev",
        "$p.rvaTenthSingleGross",
        "$n.rvaTenthNonElevGross"
      ]
    },
    {
      "id": "rvaTenthNonElevNet",
      "op": "logic.if",
      "args": [
        "$n.isSingleInter",
        "$p.rvaTenthInterNet",
        "$p.rvaTenthStdNet"
      ]
    },
    {
      "id": "rvaTenthNet",
      "op": "logic.if",
      "args": [
        "$n.isSingleElev",
        "$p.rvaTenthSingleNet",
        "$n.rvaTenthNonElevNet"
      ]
    },
    {
      "id": "rvaHalfOrTenthGross",
      "op": "logic.if",
      "args": [
        "$n.isHalf",
        "$n.rvaHalfGross",
        "$n.rvaTenthGross"
      ]
    },
    {
      "id": "rvaNonFullGross",
      "op": "logic.if",
      "args": [
        "$n.isFifth",
        "$n.rvaFifthGross",
        "$n.rvaHalfOrTenthGross"
      ]
    },
    {
      "id": "rvaModeGross",
      "op": "logic.if",
      "args": [
        "$n.isFull",
        "$n.rvaFullGross",
        "$n.rvaNonFullGross"
      ]
    },
    {
      "id": "rvaHalfOrTenthNet",
      "op": "logic.if",
      "args": [
        "$n.isHalf",
        "$n.rvaHalfNet",
        "$n.rvaTenthNet"
      ]
    },
    {
      "id": "rvaNonFullNet",
      "op": "logic.if",
      "args": [
        "$n.isFifth",
        "$n.rvaFifthNet",
        "$n.rvaHalfOrTenthNet"
      ]
    },
    {
      "id": "rvaModeNet",
      "op": "logic.if",
      "args": [
        "$n.isFull",
        "$n.rvaFullNet",
        "$n.rvaNonFullNet"
      ]
    },
    {
      "id": "rvaMonthlyGrossRaw",
      "op": "logic.if",
      "args": [
        "$n.eligible",
        "$n.rvaModeGross",
        "$n.zero"
      ]
    },
    {
      "id": "rvaMonthlyGrossCents",
      "op": "math.add",
      "args": [
        "$n.rvaMonthlyGrossRaw",
        "$n.guardZero"
      ]
    },
    {
      "id": "rvaMonthlyNetRaw",
      "op": "logic.if",
      "args": [
        "$n.eligible",
        "$n.rvaModeNet",
        "$n.zero"
      ]
    },
    {
      "id": "rvaMonthlyNetCents",
      "op": "math.add",
      "args": [
        "$n.rvaMonthlyNetRaw",
        "$n.guardZero"
      ]
    },
    {
      "id": "rvaMonthlyTaxCents",
      "op": "math.sub",
      "args": [
        "$n.rvaMonthlyGrossCents",
        "$n.rvaMonthlyNetCents"
      ]
    },
    {
      "id": "rvaTotalGrossCents",
      "op": "math.mul",
      "args": [
        "$n.paidRvaMonths",
        "$n.rvaMonthlyGrossCents"
      ]
    },
    {
      "id": "rvaTotalNetCents",
      "op": "math.mul",
      "args": [
        "$n.paidRvaMonths",
        "$n.rvaMonthlyNetCents"
      ]
    },
    {
      "id": "hasPaidRva",
      "op": "logic.gt",
      "args": [
        "$n.paidRvaMonths",
        "$n.zero"
      ]
    },
    {
      "id": "vlStep1",
      "op": "logic.and",
      "args": [
        "$n.wantFlemish",
        "$n.inVlaamsGewest"
      ]
    },
    {
      "id": "vlStep2",
      "op": "logic.and",
      "args": [
        "$n.vlStep1",
        "$n.eligible"
      ]
    },
    {
      "id": "flemishEligible",
      "op": "logic.and",
      "args": [
        "$n.vlStep2",
        "$n.hasPaidRva"
      ]
    },
    {
      "id": "vlaamseMonthsRaw",
      "op": "math.min",
      "args": [
        "$n.paidRvaMonths",
        "$in.remainingZorgkredietMonths"
      ]
    },
    {
      "id": "vlaamseMonths",
      "op": "logic.if",
      "args": [
        "$n.flemishEligible",
        "$n.vlaamseMonthsRaw",
        "$n.zero"
      ]
    },
    {
      "id": "hasVlaamseMonths",
      "op": "logic.gt",
      "args": [
        "$n.vlaamseMonths",
        "$n.zero"
      ]
    },
    {
      "id": "vlHalfOrTenthGross",
      "op": "logic.if",
      "args": [
        "$n.isHalf",
        "$p.vlHalfGross",
        "$p.vlTenthGross"
      ]
    },
    {
      "id": "vlNonFullGross",
      "op": "logic.if",
      "args": [
        "$n.isFifth",
        "$p.vlFifthGross",
        "$n.vlHalfOrTenthGross"
      ]
    },
    {
      "id": "vlBaseGross",
      "op": "logic.if",
      "args": [
        "$n.isFull",
        "$p.vlFullGross",
        "$n.vlNonFullGross"
      ]
    },
    {
      "id": "vlHalfOrTenthNet",
      "op": "logic.if",
      "args": [
        "$n.isHalf",
        "$p.vlHalfNet",
        "$p.vlTenthNet"
      ]
    },
    {
      "id": "vlNonFullNet",
      "op": "logic.if",
      "args": [
        "$n.isFifth",
        "$p.vlFifthNet",
        "$n.vlHalfOrTenthNet"
      ]
    },
    {
      "id": "vlBaseNet",
      "op": "logic.if",
      "args": [
        "$n.isFull",
        "$p.vlFullNet",
        "$n.vlNonFullNet"
      ]
    },
    {
      "id": "vlSuppStep1",
      "op": "logic.and",
      "args": [
        "$n.wantVlSupp",
        "$n.isAnySingle"
      ]
    },
    {
      "id": "applyVlSupp",
      "op": "logic.and",
      "args": [
        "$n.vlSuppStep1",
        "$n.hasVlaamseMonths"
      ]
    },
    {
      "id": "vlSuppGross",
      "op": "logic.if",
      "args": [
        "$n.applyVlSupp",
        "$p.vlSingleSuppGross",
        "$n.zero"
      ]
    },
    {
      "id": "vlSuppNet",
      "op": "logic.if",
      "args": [
        "$n.applyVlSupp",
        "$p.vlSingleSuppNet",
        "$n.zero"
      ]
    },
    {
      "id": "vlMonthlyGrossActive",
      "op": "math.add",
      "args": [
        "$n.vlBaseGross",
        "$n.vlSuppGross"
      ]
    },
    {
      "id": "vlMonthlyNetActive",
      "op": "math.add",
      "args": [
        "$n.vlBaseNet",
        "$n.vlSuppNet"
      ]
    },
    {
      "id": "vlaamseMonthlyGrossCents",
      "op": "logic.if",
      "args": [
        "$n.hasVlaamseMonths",
        "$n.vlMonthlyGrossActive",
        "$n.zero"
      ]
    },
    {
      "id": "vlaamseMonthlyNetCents",
      "op": "logic.if",
      "args": [
        "$n.hasVlaamseMonths",
        "$n.vlMonthlyNetActive",
        "$n.zero"
      ]
    },
    {
      "id": "vlaamseTotalGrossCents",
      "op": "math.mul",
      "args": [
        "$n.vlaamseMonths",
        "$n.vlaamseMonthlyGrossCents"
      ]
    },
    {
      "id": "vlaamseTotalNetCents",
      "op": "math.mul",
      "args": [
        "$n.vlaamseMonths",
        "$n.vlaamseMonthlyNetCents"
      ]
    },
    {
      "id": "leaveDenHalfOrTenth",
      "op": "logic.if",
      "args": [
        "$n.isHalf",
        "$n.two",
        "$n.ten"
      ]
    },
    {
      "id": "leaveDenNonFull",
      "op": "logic.if",
      "args": [
        "$n.isFifth",
        "$n.five",
        "$n.leaveDenHalfOrTenth"
      ]
    },
    {
      "id": "leaveDen",
      "op": "logic.if",
      "args": [
        "$n.isFull",
        "$n.one",
        "$n.leaveDenNonFull"
      ]
    },
    {
      "id": "grossSalaryDropCents",
      "op": "math.divRound",
      "args": [
        "$in.currentGrossEur",
        "$n.leaveDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "keepRateBps",
      "op": "math.sub",
      "args": [
        "$n.tenThousand",
        "$in.marginalTaxRateBps"
      ]
    },
    {
      "id": "rawPartialNetDrop",
      "op": "math.mulDivRound",
      "args": [
        "$n.grossSalaryDropCents",
        "$n.keepRateBps",
        "$n.tenThousand"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "cappedPartialNetDrop",
      "op": "math.min",
      "args": [
        "$in.currentNetEur",
        "$n.rawPartialNetDrop"
      ]
    },
    {
      "id": "estimatedNetSalaryDropCents",
      "op": "logic.if",
      "args": [
        "$n.isFull",
        "$in.currentNetEur",
        "$n.cappedPartialNetDrop"
      ]
    },
    {
      "id": "estimatedReducedWorkNetCents",
      "op": "math.sub",
      "args": [
        "$in.currentNetEur",
        "$n.estimatedNetSalaryDropCents"
      ]
    },
    {
      "id": "combinedMonthlyNetRvaOnlyCents",
      "op": "math.add",
      "args": [
        "$n.estimatedReducedWorkNetCents",
        "$n.rvaMonthlyNetCents"
      ]
    },
    {
      "id": "combinedMonthlyNetWithVlaamseCents",
      "op": "math.add",
      "args": [
        "$n.combinedMonthlyNetRvaOnlyCents",
        "$n.vlaamseMonthlyNetCents"
      ]
    },
    {
      "id": "netMonthlyGapCents",
      "op": "math.sub",
      "args": [
        "$n.combinedMonthlyNetWithVlaamseCents",
        "$in.currentNetEur"
      ]
    },
    {
      "id": "totalReducedWorkNetCents",
      "op": "math.mul",
      "args": [
        "$in.leaveMonths",
        "$n.estimatedReducedWorkNetCents"
      ]
    },
    {
      "id": "totalBenefitsNetCents",
      "op": "math.add",
      "args": [
        "$n.rvaTotalNetCents",
        "$n.vlaamseTotalNetCents"
      ]
    },
    {
      "id": "totalLeaveNetIncomeCents",
      "op": "math.add",
      "args": [
        "$n.totalReducedWorkNetCents",
        "$n.totalBenefitsNetCents"
      ]
    },
    {
      "id": "netRetentionAvailable",
      "op": "logic.gt",
      "args": [
        "$in.currentNetEur",
        "$n.zero"
      ]
    },
    {
      "id": "safeNetDen",
      "op": "logic.if",
      "args": [
        "$n.netRetentionAvailable",
        "$in.currentNetEur",
        "$n.one"
      ]
    },
    {
      "id": "netRetentionBpsRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.combinedMonthlyNetWithVlaamseCents",
        "$n.tenThousand",
        "$n.safeNetDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "netRetentionBps",
      "op": "logic.if",
      "args": [
        "$n.netRetentionAvailable",
        "$n.netRetentionBpsRaw",
        "$n.zero"
      ]
    },
    {
      "id": "childAgeMonths",
      "op": "math.mul",
      "args": [
        "$in.childAgeYears",
        "$n.twelve"
      ]
    },
    {
      "id": "childMaxStartAgeMonths",
      "op": "math.add",
      "args": [
        "$n.childAgeMonths",
        "$n.eleven"
      ]
    },
    {
      "id": "endAgeMonths",
      "op": "math.add",
      "args": [
        "$n.childMaxStartAgeMonths",
        "$in.leaveMonths"
      ]
    },
    {
      "id": "ageLimitMonths",
      "op": "math.mul",
      "args": [
        "$n.ageLimitYears",
        "$n.twelve"
      ]
    },
    {
      "id": "crossesAgeBoundary",
      "op": "logic.gt",
      "args": [
        "$n.endAgeMonths",
        "$n.ageLimitMonths"
      ]
    },
    {
      "id": "singleAgeBoundaryStep",
      "op": "logic.and",
      "args": [
        "$n.isSingleElev",
        "$n.crossesAgeBoundary"
      ]
    },
    {
      "id": "singleParentAgeBoundaryWarning",
      "op": "logic.and",
      "args": [
        "$n.singleAgeBoundaryStep",
        "$n.eligible"
      ]
    }
  ],
  "outputs": [
    {
      "id": "eligible",
      "ref": "$n.eligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "ageEligible",
      "ref": "$n.ageEligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "seniorityEligible",
      "ref": "$n.seniorityEligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "consentEligible",
      "ref": "$n.consentEligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "maxLeaveMonths",
      "ref": "$n.maxLeaveMonths",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "paidRvaCapMonths",
      "ref": "$n.paidRvaCapMonths",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "paidRvaMonths",
      "ref": "$n.paidRvaMonths",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "unpaidLeaveMonths",
      "ref": "$n.unpaidLeaveMonths",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "fteTenthsUsed",
      "ref": "$n.fteTenthsUsed",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "rvaMonthlyGrossCents",
      "ref": "$n.rvaMonthlyGrossCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "rvaMonthlyNetCents",
      "ref": "$n.rvaMonthlyNetCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "rvaMonthlyTaxCents",
      "ref": "$n.rvaMonthlyTaxCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "rvaTotalGrossCents",
      "ref": "$n.rvaTotalGrossCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "rvaTotalNetCents",
      "ref": "$n.rvaTotalNetCents",
      "type": "money",
      "role": "primary"
    },
    {
      "id": "vlaamseMonths",
      "ref": "$n.vlaamseMonths",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "vlaamseMonthlyGrossCents",
      "ref": "$n.vlaamseMonthlyGrossCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "vlaamseMonthlyNetCents",
      "ref": "$n.vlaamseMonthlyNetCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "vlaamseTotalGrossCents",
      "ref": "$n.vlaamseTotalGrossCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "vlaamseTotalNetCents",
      "ref": "$n.vlaamseTotalNetCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "totalBenefitsNetCents",
      "ref": "$n.totalBenefitsNetCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "grossSalaryDropCents",
      "ref": "$n.grossSalaryDropCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "estimatedNetSalaryDropCents",
      "ref": "$n.estimatedNetSalaryDropCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "estimatedReducedWorkNetCents",
      "ref": "$n.estimatedReducedWorkNetCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "combinedMonthlyNetRvaOnlyCents",
      "ref": "$n.combinedMonthlyNetRvaOnlyCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "combinedMonthlyNetWithVlaamseCents",
      "ref": "$n.combinedMonthlyNetWithVlaamseCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "netMonthlyGapCents",
      "ref": "$n.netMonthlyGapCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "totalLeaveNetIncomeCents",
      "ref": "$n.totalLeaveNetIncomeCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "netRetentionAvailable",
      "ref": "$n.netRetentionAvailable",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "netRetentionBps",
      "ref": "$n.netRetentionBps",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "singleParentAgeBoundaryWarning",
      "ref": "$n.singleParentAgeBoundaryWarning",
      "type": "boolean",
      "role": "secondary"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "combinedMonthlyNetWithVlaamseCents",
          "rvaMonthlyNetCents",
          "vlaamseMonthlyNetCents",
          "rvaTotalNetCents"
        ]
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "be-01-fifth-std-20m",
      "be-02-full-single-elev-4m-vl",
      "be-03-half-std-8m",
      "be-04-tenth-single-elev-pre2012-40m-vl",
      "be-05-fifth-single-elev-10m-zero-net",
      "be-06-fifth-single-inter-10m",
      "be-07-full-std-4m",
      "be-08-full-std-pre2012-4m-3paid",
      "be-09-half-single-elev-8m",
      "be-10-half-std-pre2012-8m-6paid",
      "be-11-half-flex-3m-with-consent",
      "be-12-fifth-std-pre2012-20m-15paid",
      "be-13-tenth-std-40m-consent",
      "be-14-tenth-single-inter-20m-consent",
      "be-15-tenth-no-consent-ineligible",
      "be-16-age-11-eligible",
      "be-17-age-12-ineligible",
      "be-18-disabled-age-20-eligible",
      "be-19-disabled-age-21-ineligible",
      "be-20-seniority-12m-eligible",
      "be-21-seniority-11m-ineligible",
      "be-22-vl-brussels-excluded",
      "be-23-vl-single-supplement-full",
      "be-24-vl-fifth-12m-cap",
      "be-25-vl-remaining-6m-cap",
      "be-26-vl-zero-remaining-0m",
      "be-27-marginal-0pct-full-drop",
      "be-28-marginal-65pct-max",
      "be-29-single-age-boundary-warning",
      "be-30-full-zero-salary-na-retention"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
