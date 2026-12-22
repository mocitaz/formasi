import { sql } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, type DbOrTx } from "@/lib/db";

import type { ConversionSummary } from "./metrics";

// Satu snapshot SQL. Setiap tahap hanya melanjutkan pendahulunya, termasuk ID sesi dan order.
// Rasio operasional terpisah agar pendaftar yang melewati pencarian tetap ikut dihitung.
export async function conversionSummary(start: string, now = new Date(), db: DbOrTx = getDb()): Promise<ConversionSummary> {
  await ensureRuntimeSchema();
  const [row] = await db.execute<{ report: ConversionSummary }>(sql`
    WITH bounds AS (
      SELECT ${start}::timestamptz AS lo, ${now.toISOString()}::timestamptz AS hi
    ), views AS (
      SELECT visitor_hash AS visitor, created_at AS ts, path
      FROM app_page_views, bounds
      WHERE created_at BETWEEN lo AND hi AND visitor_hash LIKE 'v2:%'
    ), events AS (
      SELECT kind, visitor_hash AS visitor, account_id AS uid, attempt_id, created_at AS ts
      FROM app_conversion_events, bounds WHERE created_at BETWEEN lo AND hi
    ), visits AS (
      SELECT visitor, min(ts) AS ts FROM views GROUP BY visitor
    ), searches AS (
      SELECT v.visitor, min(e.ts) AS ts FROM visits v JOIN events e USING (visitor)
      WHERE e.kind='formasi_search' AND e.ts >= v.ts GROUP BY v.visitor
    ), details AS (
      SELECT s.visitor, min(v.ts) AS ts FROM searches s JOIN views v USING (visitor)
      WHERE v.path ~ '^/formasi/[^/]+$' AND v.ts >= s.ts GROUP BY s.visitor
    ), registrations AS (
      SELECT * FROM events WHERE kind='registration_completed'
    ), registered AS (
      SELECT r.* FROM registrations r JOIN details d USING (visitor) WHERE r.ts >= d.ts
    ), trials AS (
      SELECT s.free_user_id AS uid, s.id, s.started_at AS ts, a.id AS attempt_id, a.submitted_at AS finished
      FROM app_exam_sessions s CROSS JOIN bounds
      LEFT JOIN app_attempts a ON a.exam_session_id=s.id AND a.submitted_at BETWEEN s.started_at AND hi
      WHERE s.started_at BETWEEN lo AND hi AND s.free_user_id IS NOT NULL
    ), starts AS (
      SELECT t.*, r.visitor FROM trials t JOIN registered r USING (uid) WHERE t.ts >= r.ts
    ), reports AS (
      SELECT s.visitor, s.uid, min(e.ts) AS ts FROM starts s JOIN events e USING (uid, attempt_id)
      WHERE e.kind='score_report_viewed' AND e.ts >= s.finished GROUP BY s.visitor, s.uid
    ), prices AS (
      SELECT r.visitor, r.uid, min(e.ts) AS ts FROM reports r JOIN events e USING (uid)
      WHERE e.kind='pricing_viewed' AND e.ts >= r.ts GROUP BY r.visitor, r.uid
    ), orders AS (
      SELECT o.id, o.order_snapshot->>'buyerId' AS buyer, o.created_at AS ts, o.amount_idr,
        o.status, o.paid_at, CASE WHEN o.status='PAID' AND o.paid_at BETWEEN o.created_at AND hi THEN o.paid_at END AS paid
      FROM app_orders o, bounds
      WHERE (o.created_at BETWEEN lo AND hi OR o.paid_at BETWEEN lo AND hi)
        AND o.amount_idr > 0 AND coalesce(o.order_snapshot->>'provider','') NOT IN ('sandbox','voucher_free')
        AND coalesce(o.order_snapshot->>'testMode','false') <> 'true'
        AND (o.order_snapshot->>'provider' IS DISTINCT FROM 'borderpay' OR o.payment_data IS NOT NULL OR o.status='PAID')
    ), checkouts AS (
      SELECT o.* FROM orders o, bounds WHERE ts >= lo AND buyer IS NOT NULL
    ), checked AS (
      SELECT p.visitor, c.id, c.paid FROM prices p JOIN checkouts c ON c.buyer=p.uid::text AND c.ts >= p.ts
    ), mature AS (
      SELECT * FROM checkouts, bounds WHERE paid IS NOT NULL OR
        (paid_at IS NULL AND (ts <= hi - interval '24 hours' OR status IN ('CANCELLED','EXPIRED')))
    ), free AS (
      SELECT uid, min(ts) AS ts FROM trials GROUP BY uid
    ), prospects AS (
      SELECT f.* FROM free f WHERE NOT EXISTS (
        SELECT 1 FROM app_orders o WHERE o.status='PAID' AND o.amount_idr > 0 AND o.paid_at < f.ts
          AND o.order_snapshot->>'buyerId'=f.uid::text AND o.order_snapshot->>'provider' NOT IN ('sandbox','voucher_free')
          AND coalesce(o.order_snapshot->>'testMode','false') <> 'true'
      )
    ), income AS (
      SELECT coalesce(r.channel,'Tanpa atribusi') AS channel, count(*) AS orders, sum(o.amount_idr) AS revenue
      FROM orders o CROSS JOIN bounds LEFT JOIN app_conversion_events r
        ON r.id='registration:' || o.buyer AND r.kind='registration_completed' AND r.created_at <= o.ts
      WHERE o.paid >= lo GROUP BY 1
    ), cohorts AS (
      SELECT n.day, r.account_id, (r.created_at AT TIME ZONE 'Asia/Jakarta')::date + n.day AS target
      FROM (VALUES (1),(7),(30)) n(day) CROSS JOIN bounds
      LEFT JOIN app_conversion_events r ON r.kind='registration_completed'
        AND r.created_at >= lo - (n.day+1)*interval '1 day'
        AND r.created_at < date_trunc('day',hi,'Asia/Jakarta') - n.day*interval '1 day'
    ), retention AS (
      SELECT c.day, count(c.account_id) AS eligible, count(a.id) AS converted
      FROM cohorts c LEFT JOIN app_conversion_events a
        ON a.id='activity:' || c.account_id::text || ':' || to_char(c.target,'YYYY-MM-DD')
      GROUP BY c.day
    )
    SELECT json_build_object(
      'steps', json_build_array(
        (SELECT count(*) FROM visits), (SELECT count(*) FROM searches), (SELECT count(*) FROM details),
        (SELECT count(DISTINCT visitor) FROM registered), (SELECT count(DISTINCT visitor) FROM starts),
        (SELECT count(DISTINCT visitor) FROM starts WHERE finished IS NOT NULL),
        (SELECT count(DISTINCT visitor) FROM reports), (SELECT count(DISTINCT visitor) FROM prices),
        (SELECT count(DISTINCT visitor) FROM checked), (SELECT count(DISTINCT visitor) FROM checked WHERE paid IS NOT NULL)
      ),
      'registration', json_build_object('eligible',(SELECT count(*) FROM visits),
        'converted',(SELECT count(DISTINCT visitor) FROM registrations r JOIN visits v USING(visitor) WHERE r.ts >= v.ts)),
      'tryout', json_build_object('eligible',(SELECT count(*) FROM registrations),
        'converted',(SELECT count(DISTINCT uid) FROM registrations r JOIN trials t USING(uid) WHERE t.ts >= r.ts)),
      'completion', json_build_object('eligible',(SELECT count(DISTINCT id) FROM trials),
        'converted',(SELECT count(DISTINCT id) FROM trials WHERE finished IS NOT NULL)),
      'paid', json_build_object('eligible',(SELECT count(*) FROM prospects),
        'converted',(SELECT count(DISTINCT f.uid) FROM prospects f JOIN orders o ON o.buyer=f.uid::text AND o.paid >= f.ts)),
      'abandonment', json_build_object('eligible',(SELECT count(*) FROM mature),
        'converted',(SELECT count(*) FROM mature WHERE paid IS NULL)),
      'retention', (SELECT json_agg(retention ORDER BY day) FROM retention),
      'channels', coalesce((SELECT json_agg(income ORDER BY revenue DESC, channel) FROM income),'[]')
    ) AS report
  `);
  return row.report;
}
