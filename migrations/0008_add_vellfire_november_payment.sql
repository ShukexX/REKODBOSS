-- Bayaran Vellfire SYQ5050 untuk bulan November 2026.
INSERT INTO payments (
  key, item_id, month, date, amount, currency, reference, name_snapshot,
  pay_source, pay_method, payroll, source, created_by, created_at
)
SELECT
  'import-personal-my-vellfire-syq5050:2026-11',
  'import-personal-my-vellfire-syq5050',
  '2026-11', '2026-11-30', 2200, 'MYR', '241318265',
  'Ansuran kereta SYQ5050 — Vellfire', NULL, 'Transfer bank', NULL,
  'manual-correction', NULL, CURRENT_TIMESTAMP
WHERE NOT EXISTS (
  SELECT 1 FROM payments WHERE key = 'import-personal-my-vellfire-syq5050:2026-11'
);
