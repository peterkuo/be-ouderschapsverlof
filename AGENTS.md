# `be-ouderschapsverlof` — Project Instructions

- 使用繁體中文（台灣）討論；App 介面採雙語 `nl-BE`（主）+ `en`（副）。
- 核心試算引擎統一走 `calculator-kit v1.1.0`（`tools/calculator-kit/descriptor.json` == `calc-descriptor.js` + `calc.js` + `app.js`），全數純 `BigInt` 歐分整數運算。
- 動手修改前請先讀 `docs/LAW-SPEC.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`；凡涉法規數值異動必先通過「變更核實閘門」。
- 隱私鐵律：`privacy.storage = "optIn"`，使用者主動開啟「Bewaar op dit toestel / Save on this device」前零 `localStorage` 寫入（含切換語言）。
