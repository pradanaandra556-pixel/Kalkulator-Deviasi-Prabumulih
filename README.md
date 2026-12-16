# Kalkulator Deviasi & Laporan Dinas KA

Aplikasi web satu halaman (tanpa server) untuk Stasiun Prabumulih:

- **Kalkulator Deviasi**: hitung deviasi kedatangan/keberangkatan KA terhadap GAPEKA, cari KA dengan mengetik, mendukung Berhenti Luar Biasa (BLB).
- **Laporan Dinas Stasiun**: teks laporan otomatis + kondisi emplasemen (Jalur I–V), salin atau cetak/PDF.
- **Rekap Bulanan**: ketepatan waktu per tanggal dan per KA, unduh CSV, salin teks, cetak.
- **Kalender Dinasan**: 5 PPKA dan 4 PAP, pola dinas dapat diatur, tukar dinas manual (dengan kunci edit).
- **Master GAPEKA**: tambah/hapus jadwal KA, impor/ekspor JSON, simpan permanen ke server (Netlify Database) agar semua browser & perangkat memakai data yang sama.

## Struktur file

```
index.html   halaman utama
gapeka.js    cadangan jadwal GAPEKA offline (opsional)
style.css    tampilan
app.js       logika aplikasi
netlify/functions/gapeka.ts   API /api/gapeka (baca & simpan Master GAPEKA)
db/schema.ts                  tabel gapeka_versions (Netlify Database)
netlify/database/migrations/  migrasi database (diterapkan otomatis saat deploy)
```

Penyimpanan server hanya berjalan bila situs di-hosting di Netlify. Di GitHub Pages aplikasi tetap jalan memakai data perangkat.

## Pasang di GitHub Pages

1. Buat repository baru di GitHub, lalu unggah ketiga file di atas (beserta README ini) ke folder utama.
2. Buka **Settings → Pages**.
3. Pada **Source** pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
4. Tunggu 1–2 menit; alamatnya `https://<username>.github.io/<nama-repo>/`.

## Catatan

- **Master GAPEKA** disimpan permanen di server lewat **Master GAPEKA → ☁ Simpan Permanen ke Server**. Saat dibuka, setiap browser/perangkat otomatis memuat versi terbaru dari server. Setiap penyimpanan dicatat sebagai versi baru di database, jadi versi lama tidak terhapus.
- Perubahan (tambah/hapus KA, impor JSON) disimpan di perangkat dulu dan baru dikirim ke server saat tombol simpan ditekan. Bila server sudah diubah dari perangkat lain, aplikasi minta konfirmasi sebelum menimpa.
- **⟳ Muat dari Server** mengganti data perangkat dengan data server. **Unduh gapeka.js** tetap tersedia sebagai cadangan offline.
- Data lain (riwayat, dinasan, status jalur) tetap disimpan di **localStorage browser** masing-masing perangkat.
- Data default KA kosong; isi lewat **Master GAPEKA** atau **Impor JSON**.
