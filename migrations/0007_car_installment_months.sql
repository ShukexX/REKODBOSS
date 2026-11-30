-- Ansuran kereta dikira mengikut bulan komitmen, bukan bulan tarikh transaksi.
-- Bayaran 2 Nov yang dimaksudkan untuk Oktober perlu kekal pada Oktober.

DO $$
DECLARE
  v_item_id TEXT := 'import-personal-my-vellfire-syq5050';
  old_key TEXT := v_item_id || ':2026-11';
  new_key TEXT := v_item_id || ':2026-10';
BEGIN
  IF EXISTS (SELECT 1 FROM payments WHERE key = old_key)
     AND NOT EXISTS (SELECT 1 FROM payments WHERE key = new_key) THEN
    UPDATE payment_splits SET payment_key = new_key WHERE payment_key = old_key;
    UPDATE payments SET key = new_key, month = '2026-10' WHERE key = old_key;
    UPDATE documents AS d SET month = '2026-10' WHERE d.item_id = v_item_id AND d.month = '2026-11';
  END IF;
END $$;

-- Tarikh sasaran: bayar antara 16–20 haribulan; sistem tandakan 20 sebagai tarikh perlu bayar.
UPDATE items
SET day = 20, updated_at = CURRENT_TIMESTAMP
WHERE id IN ('import-personal-my-vellfire-syq5050', 'import-personal-my-alphard-y5050')
  AND deleted_at IS NULL;
