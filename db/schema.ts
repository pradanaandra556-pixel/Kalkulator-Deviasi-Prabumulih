import { pgTable, serial, jsonb, integer, bigint, timestamp } from "drizzle-orm/pg-core";

// Setiap kali "Simpan Permanen" ditekan, satu baris baru ditambahkan.
// Baris terbaru = Master GAPEKA yang berlaku; baris lama tetap sebagai riwayat.
export const gapekaVersions = pgTable("gapeka_versions", {
  id: serial().primaryKey(),
  ver: bigint("ver", { mode: "number" }).notNull(),
  data: jsonb("data").notNull(),
  trainCount: integer("train_count").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
