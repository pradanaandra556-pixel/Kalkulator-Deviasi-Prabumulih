# Kalkulator Deviasi & Laporan Dinas KA

Aplikasi web satu halaman (tanpa server) untuk Stasiun Prabumulih:

- **Kalkulator Deviasi**: hitung deviasi kedatangan/keberangkatan KA terhadap GAPEKA, cari KA dengan mengetik, mendukung Berhenti Luar Biasa (BLB).
- **Laporan Dinas Stasiun**: teks laporan otomatis + kondisi emplasemen (Jalur I–V), salin atau cetak/PDF.
- **Rekap Bulanan**: ketepatan waktu per tanggal dan per KA, unduh CSV, salin teks, cetak.
- **Kalender Dinasan**: 5 PPKA dan 4 PAP, pola dinas dapat diatur, tukar dinas manual (dengan kunci edit).
- **Master GAPEKA**: tambah/hapus jadwal KA, impor/ekspor JSON.

## Struktur file

```
index.html   halaman utama
style.css    tampilan
app.js       logika aplikasi
```

## Pasang di GitHub Pages

1. Buat repository baru di GitHub, lalu unggah ketiga file di atas (beserta README ini) ke folder utama.
2. Buka **Settings → Pages**.
3. Pada **Source** pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
4. Tunggu 1–2 menit; alamatnya `https://<username>.github.io/<nama-repo>/`.

## Catatan

- Semua data (riwayat, master GAPEKA, dinasan, status jalur) disimpan di **localStorage browser** masing-masing perangkat, tidak dikirim ke mana pun dan tidak otomatis sinkron antar perangkat.
- Data default KA kosong; isi lewat **Master GAPEKA** atau **Impor JSON**.
