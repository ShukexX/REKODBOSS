import 'dotenv/config'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import app from './index'
import { getPgDb } from './lib/pg-db'
import type { Env } from './lib/db'

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL belum ditetapkan.')

const env: Env = {
  DB: getPgDb(connectionString),
  DOCS: undefined as any,
  DATABASE_URL: connectionString,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  MAIL_FROM: process.env.MAIL_FROM,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASSWORD: process.env.SMTP_PASSWORD,
  SMTP_SECURE: process.env.SMTP_SECURE,
  SMTP_NAME: process.env.SMTP_NAME,
  OTP_DEV_MODE: process.env.OTP_DEV_MODE,
  OTP_DEV_FALLBACK: process.env.OTP_DEV_FALLBACK,
  AUTH_DEV_BYPASS: process.env.AUTH_DEV_BYPASS,
  APP_ORIGIN: process.env.APP_ORIGIN,
}

// Baiki rekod ansuran yang dibayar pada awal bulan berikutnya tetapi sebenarnya
// untuk bulan sebelumnya. Operasi ini idempoten dan hanya berjalan jika bulan
// Oktober belum mempunyai bayaran.
async function repairCarInstallmentMonths() {
  const item = await env.DB.prepare("SELECT id, name FROM items WHERE LOWER(name) LIKE '%syq5050%' AND deleted_at IS NULL ORDER BY created_at LIMIT 1").first<any>()
  if (!item) {
    console.log('Pembaikan SYQ5050: item tidak ditemui')
    return
  }
  const itemId = String(item.id)
  const oldPayment = await env.DB.prepare("SELECT key FROM payments WHERE item_id = ? AND month = '2026-11' AND date <= '2026-11-05' ORDER BY date LIMIT 1").bind(itemId).first<any>()
  const octoberKey = `${itemId}:2026-10`
  const novemberKey = `${itemId}:2026-11`
  const october = await env.DB.prepare('SELECT key FROM payments WHERE key = ?').bind(octoberKey).first()
  if (oldPayment && !october) {
    await env.DB.prepare('UPDATE payment_splits SET payment_key = ? WHERE payment_key = ?').bind(octoberKey, String(oldPayment.key)).run()
    await env.DB.prepare('UPDATE payments SET key = ?, month = ? WHERE key = ?').bind(octoberKey, '2026-10', String(oldPayment.key)).run()
    await env.DB.prepare('UPDATE documents SET month = ? WHERE item_id = ? AND month = ?').bind('2026-10', itemId, '2026-11').run()
    console.log(`Pembaikan SYQ5050: ${oldPayment.key} dipindah ke Oktober`)
  }
  await env.DB.prepare(`
    INSERT INTO payments (key, item_id, month, date, amount, currency, reference, name_snapshot, pay_source, pay_method, payroll, source, created_by, created_at)
    SELECT ?, ?, '2026-11', '2026-11-30', 2200, 'MYR', '241318265', ?, NULL, 'Transfer bank', NULL, 'manual-correction', NULL, CURRENT_TIMESTAMP
    WHERE NOT EXISTS (SELECT 1 FROM payments WHERE key = ?)
  `).bind(novemberKey, itemId, String(item.name), novemberKey).run()
  await env.DB.prepare("UPDATE items SET day = 20, updated_at = CURRENT_TIMESTAMP WHERE LOWER(name) LIKE '%syq5050%' OR LOWER(name) LIKE '%y5050%'").run()
  console.log(`Pembaikan SYQ5050 selesai untuk item ${itemId}`)
}

repairCarInstallmentMonths().catch((error) => console.error('Pembaikan bulan ansuran gagal:', error))

app.use('/static/*', serveStatic({ root: './public' }))
app.use('/favicon.svg', serveStatic({ root: './public' }))
app.use('/manifest.webmanifest', serveStatic({ root: './public' }))
app.use('/sw.js', serveStatic({ root: './public' }))
app.use('/icons/*', serveStatic({ root: './public' }))

const port = Number(process.env.PORT || 3000)
const hostname = process.env.HOST || '0.0.0.0'
console.log(`Rekod Boss Node.js berjalan di http://127.0.0.1:${port}`)
serve({ fetch: (request) => app.fetch(request, env), port, hostname })

