import type { Config } from "@netlify/functions";
import { desc } from "drizzle-orm";
import { db } from "../../db/index.js";
import { gapekaVersions } from "../../db/schema.js";

const TYPES = new Set(["ls", "dat", "ber"]);
const TIME = /^\d{2}:\d{2}$/;
const MAX_BYTES = 2_000_000;

type Schedule = { station: string; type: string; time: string };
type Train = { trainNo: string; trainName: string; schedules: Schedule[] };

// Sama dengan validMaster() di app.js, ditambah batas panjang teks.
function validMaster(a: unknown): a is Train[] {
  const str = (v: unknown, max = 200) => typeof v === "string" && v.length <= max;
  return (
    Array.isArray(a) &&
    a.length > 0 &&
    a.length <= 5000 &&
    a.every(
      (t) =>
        t &&
        str(t.trainNo) &&
        str(t.trainName) &&
        Array.isArray(t.schedules) &&
        t.schedules.length <= 500 &&
        t.schedules.every(
          (s: Schedule) => s && str(s.station) && TYPES.has(s.type) && TIME.test(s.time),
        ),
    )
  );
}

// Simpan hanya field yang dipakai aplikasi.
const clean = (a: Train[]): Train[] =>
  a.map((t) => ({
    trainNo: t.trainNo,
    trainName: t.trainName,
    schedules: t.schedules.map((s) => ({ station: s.station, type: s.type, time: s.time })),
  }));

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

async function latest() {
  const [row] = await db
    .select()
    .from(gapekaVersions)
    .orderBy(desc(gapekaVersions.id))
    .limit(1);
  return row;
}

const info = (r: { ver: number; trainCount: number; createdAt: Date }) => ({
  ver: r.ver,
  count: r.trainCount,
  savedAt: r.createdAt.toISOString(),
});

export default async (req: Request) => {
  try {
    if (req.method === "GET") {
      const row = await latest();
      if (!row) return json({ ver: 0, data: null, count: 0, savedAt: null });
      return json({ ...info(row), data: row.data });
    }

    if (req.method === "POST") {
      const text = await req.text();
      if (text.length > MAX_BYTES) return json({ error: "Data terlalu besar." }, 413);
      let body: { data?: unknown; baseVer?: unknown; force?: unknown };
      try {
        body = JSON.parse(text);
      } catch {
        return json({ error: "Format data tidak valid." }, 400);
      }
      if (!validMaster(body.data)) {
        return json(
          { error: "Setiap KA wajib punya trainNo, trainName, dan schedules (station, type ls/dat/ber, time HH:MM)." },
          400,
        );
      }

      const cur = await latest();
      // Cegah menimpa data yang baru disimpan dari perangkat lain tanpa sadar.
      if (cur && body.force !== true && Number(body.baseVer) !== cur.ver) {
        return json({ error: "conflict", ...info(cur) }, 409);
      }

      const data = clean(body.data);
      const ver = Math.max(Date.now(), (cur?.ver ?? 0) + 1);
      const [row] = await db
        .insert(gapekaVersions)
        .values({ ver, data, trainCount: data.length })
        .returning();
      return json(info(row), 201);
    }

    return json({ error: "Method not allowed" }, 405);
  } catch (err) {
    console.error("gapeka api error", err);
    return json({ error: "Server sedang bermasalah, coba lagi." }, 500);
  }
};

export const config: Config = {
  path: "/api/gapeka",
};
