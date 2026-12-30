# KNOWLEDGE — `be-ouderschapsverlof`

## 🎯 願景、憲法與真人原話
- M05（L2）比利時 2026 私部門育嬰假（Ouderschapsverlof / Congé parental）試算工具，對齊 `calculator-kit v1.1.0` 與 Truth-First 憲法。

## 💡 給人看的技術真相與決策依據
- **2026-09-01 RVA/ONEM 固定費率快照**：採 2026 年 6 月 spilindex +2% 觸發、2026-09-01 生效之私部門 RVA/ONEM 官方 barema 精確查表（純 BigInt 歐分），不從浮點數反算以免產生 1 分誤差。
- **2012-03-08 出生／領養分界線**：2012-03-08 前出生或領養之子女最後 1 個全職等值月為 RVA 無薪（給付上限 3/4、6/8、15/20、30/40 個月），故程式嚴格區分 `leaveMonths` 與 `paidRvaMonths`。
- **佛蘭德斯獎勵金（Vlaamse aanmoedigingspremie zorgkrediet）**：2026 年於私部門仍然有效（僅限 **Vlaams Gewest** 工作地點，排除布魯塞爾與瓦隆大區；社福部門於 2027-01-01 下調對齊私部門）。
- **官方津貼 vs 淨薪保留估算嚴格分離**：RVA 與佛蘭德斯淨額為法定精確值；減班後淨薪採可編輯之簡化邊際稅率模型（RSZ + 所得稅），並明確標示非正式薪資單；`currentNet === 0` 時保留率顯示 `N/A` 絕不除以零。

## ⭐ 核心決策與踩坑解法
- `descriptor.json` 透過 `round.clamp` 內建 3 道跨欄位護欄（`currentNet <= currentGross`、`leaveMonths <= maxLeaveMonths`、法定區塊倍數 1/2/5/10），且 `calc.js` 同步檢查，確保 `engine.evaluate()` 與 `computeBeOuderschapsverlof()` 皆拒絕非法組合。
- `app.js` 完整實作 `optIn` 嚴格儲存：未開啟前 0 次 `localStorage` 寫入（含語系切換）、UUID `OPTIN_GEN_KEY`、寫入前即時檢查之 `createGatedAdapter`、世代隔離退訂與損毀復原、`QuotaExceededError` 條件回滾、`storageBannerMode` 隔離且絕不刪 `.state.v2.lock`。

## 📥 近期收件區
- 2026-12-30：完成 R0 雙核（Codex R0 `01a2c766`）與 v1.1.0 建置。
