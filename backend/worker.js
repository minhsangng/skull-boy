// Cloudflare Worker: API nhỏ đứng giữa game (itch.io) và Neon Postgres.
// Chuỗi kết nối Neon KHÔNG bao giờ nằm trong game, chỉ nằm trong secret DATABASE_URL của Worker.
import { neon } from '@neondatabase/serverless';

const CORS = {
  'Access-Control-Allow-Origin': '*', // muốn chặt hơn: đổi thành domain game của bạn trên itch.io
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const MIN_MS = [0, 25000, 25000, 25000]; // thời gian tối thiểu hợp lý cho từng map (chống gửi điểm ảo)
const isPid = (p) => typeof p === 'string' && /^[\w-]{8,64}$/.test(p);
const cleanName = (n) => String(n || '').normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const u = new URL(req.url);
    const sql = neon(env.DATABASE_URL);
    try {
      if (u.pathname === '/leaderboard') {
        const cat = Number(u.searchParams.get('cat'));
        const pid = u.searchParams.get('pid') || '';
        if (!(cat >= 0 && cat <= 3)) return J({ error: 'cat' }, 400);
        let top, rank = null, mineObj = null;
        if (cat === 0) {
          // TỔNG 3 MAP = cộng kỷ lục tốt nhất của map 1, 2, 3 (phải có đủ cả 3)
          top = await sql`SELECT pid, (array_agg(name ORDER BY updated DESC))[1] AS name, SUM(ms)::int AS ms
                          FROM scores WHERE cat IN (1, 2, 3) GROUP BY pid HAVING COUNT(*) = 3 ORDER BY ms ASC LIMIT 10`;
          if (isPid(pid)) {
            const mine = await sql`SELECT SUM(ms)::int AS ms, COUNT(*)::int AS n FROM scores WHERE pid = ${pid} AND cat IN (1, 2, 3)`;
            if (mine[0].n === 3) {
              const r = await sql`SELECT COUNT(*)::int + 1 AS rank FROM (SELECT pid, SUM(ms) AS t FROM scores WHERE cat IN (1, 2, 3) GROUP BY pid HAVING COUNT(*) = 3) x WHERE x.t < ${mine[0].ms}`;
              rank = r[0].rank;
              mineObj = { ms: mine[0].ms, rank };
            }
          }
        } else {
          top = await sql`SELECT pid, name, ms FROM scores WHERE cat = ${cat} ORDER BY ms ASC LIMIT 10`;
          if (isPid(pid)) {
            const mine = await sql`SELECT ms FROM scores WHERE pid = ${pid} AND cat = ${cat}`;
            if (mine.length) {
              const r = await sql`SELECT COUNT(*)::int + 1 AS rank FROM scores WHERE cat = ${cat} AND ms < ${mine[0].ms}`;
              rank = r[0].rank;
              mineObj = { ms: mine[0].ms, rank };
            }
          }
        }
        return J({ top: top.map((r) => ({ name: r.name, ms: r.ms, me: r.pid === pid })), rank, mine: mineObj });
      }

      if (u.pathname === '/score' && req.method === 'POST') {
        const b = await req.json();
        const cat = b.cat | 0, ms = b.ms | 0, name = cleanName(b.name);
        if (!isPid(b.pid) || !(cat >= 1 && cat <= 3) || name.length < 2 || ms < MIN_MS[cat] || ms > 86400000) return J({ error: 'invalid' }, 400);
        await sql`INSERT INTO scores (pid, cat, ms, name) VALUES (${b.pid}, ${cat}, ${ms}, ${name})
                  ON CONFLICT (pid, cat) DO UPDATE SET ms = LEAST(scores.ms, EXCLUDED.ms), name = EXCLUDED.name, updated = now()`;
        return J({ ok: true });
      }

      if (u.pathname === '/save' && req.method === 'GET') {
        const pid = u.searchParams.get('pid') || '';
        if (!isPid(pid)) return J({ error: 'pid' }, 400);
        const r = await sql`SELECT name, cleared, cp FROM saves WHERE pid = ${pid}`;
        return J(r[0] || {});
      }

      if (u.pathname === '/save' && req.method === 'PUT') {
        const b = await req.json();
        const cleared = Math.max(0, Math.min(3, b.cleared | 0));
        const cp = {};
        for (const k of ['0', '1', '2']) cp[k] = Math.max(0, Math.min(9, (b.cp && b.cp[k]) | 0));
        const x = b.cp && b.cp.x;
        const clamp = (v, a, z) => Math.max(a, Math.min(z, v | 0));
        if (x && typeof x === 'object') {
          const ach = {};
          for (const [k, v] of Object.entries(x.ach || {}).slice(0, 40)) if (/^[a-z0-9]{1,16}$/.test(k)) ach[k] = Number(v) || 1;
          const kit = x.kit && typeof x.kit === 'object'
            ? { max: clamp(x.kit.max, 5, 8), db: clamp(x.kit.db, 0, 4), fast: !!x.kit.fast, sh: [3, 2, 1].map((m, i) => clamp(x.kit.sh && x.kit.sh[i], 0, m)), uc: clamp(x.kit.uc, 20, 40) }
            : null;
          cp.x = { ach, sec: [0, 1, 2].map((i) => (x.sec && x.sec[i] ? 1 : 0)), ng: clamp(x.ng, 0, 9), kit };
        }
        const name = cleanName(b.name);
        if (!isPid(b.pid)) return J({ error: 'pid' }, 400);
        await sql`INSERT INTO saves (pid, name, cleared, cp) VALUES (${b.pid}, ${name}, ${cleared}, ${JSON.stringify(cp)}::jsonb)
                  ON CONFLICT (pid) DO UPDATE SET name = EXCLUDED.name, cleared = GREATEST(saves.cleared, EXCLUDED.cleared), cp = EXCLUDED.cp, updated = now()`;
        if (name.length >= 2) await sql`UPDATE scores SET name = ${name} WHERE pid = ${b.pid}`;
        return J({ ok: true });
      }
      return J({ error: 'not found' }, 404);
    } catch (e) {
      return J(env.DEBUG === '1' ? { error: 'server', detail: String(e && e.message).slice(0, 200) } : { error: 'server' }, 500);
    }
  },
};
