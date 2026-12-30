# Ouderschapsverlof & RVA Uitkering België (`be-ouderschapsverlof`)

Exact BigInt 2026 Belgium private-sector parental leave (`Ouderschapsverlof` / `Congé parental`) calculator built on `calculator-kit v1.1.0`.

- **Statutory Barema**: RVA/ONEM private-sector `2026-09-01` indexed amounts across all 4 modes (Full-time `4m` @ `10.13%` BV, Half-time `1/2` `8m` @ `17.15%` BV, `1/5` `20m` @ `17.15%` BV, `1/10` `40m` @ `17.15%` BV) for standard, single-parent elevated (`alleenwonend met kind(eren) ten laste`), and intermediate single tiers.
- **2012-03-08 Paid-Month Cutoff**: Automatically caps paid RVA months (`3/4`, `6/8`, `15/20`, `30/40`) for children born/adopted before `2012-03-08`.
- **Optional Vlaamse Aanmoedigingspremie (`Zorgkrediet`, `2026-07-01`)**: Active in 2026 for private-sector workplaces in **Vlaams Gewest** only (`11%` BV, max `12` months career cap).
- **Net Salary Retention Comparison**: Strictly separates exact official RVA/Flemish net allowances from the simplified marginal-tax reduced-work net estimator.
- **100% Offline & Privacy-First**: Works offline (single-file `offline.html` + PWA), zero `localStorage` writes before opt-in.
