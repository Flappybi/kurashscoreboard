# Kurash Web Scoreboard

Web scoreboard berjalan terpisah dari Kurash Tournament Management dan terhubung melalui Firebase yang sama.

## Menjalankan

```powershell
npm install
npm run dev
```

Buka `http://localhost:8080`. Management berjalan pada `http://localhost:3000` dari folder proyek management.

## Pertandingan terhubung

1. Buka management di browser yang menyimpan turnamen. Buat dan validasi drawing.
2. Pada setiap perangkat scoreboard, pilih nomor tatami yang akan dilayani. Pada View Contest Order, pilih Siapkan di scoreboard untuk matras tersebut.
3. Scoreboard memuat pertandingan dari saluran matras terpilih beserta kedua atlet, kategori, putaran, dan timer baru yang berhenti.
4. Operator memulai/jeda timer dan memasukkan skor atau penalti pada panel atlet. Klik kanan skor/penalti untuk mengoreksi sebelum pemenang ditetapkan.
5. Ketika scoreboard menentukan pemenang, hasil dikirim ke management. Bagan otomatis diperbarui dan laga siap berikutnya pada tatami yang sama dimuat. Timer baru dimulai operator.

Setiap saluran matras melayani satu pertandingan pada satu waktu. Beberapa scoreboard untuk matras berbeda dapat berjalan bersamaan. Management harus tetap terbuka dalam satu tab pengendali; berpindah halaman management tetap didukung. Jika laga berikutnya belum memiliki dua peserta atau turnamen selesai, scoreboard menampilkan menunggu.

Nama peserta, kategori, dan durasi sesi terhubung berasal dari management. Reset hasil dilakukan pada management. Perangkat menyimpan pilihan tatami; query `?tatami=2` dapat digunakan untuk membuka scoreboard langsung pada Tatami 2.

Status pengiriman ditampilkan di atas scoreboard. Hasil disimpan lokal sebelum dikirim dan dicoba ulang ketika koneksi kembali. Muat ulang mempertahankan skor sesi yang sama tetapi menjeda timer. Pilih Coba kirim lagi bila pengiriman gagal. Kegagalan storage lokal ditampilkan agar hasil tidak dianggap tersimpan.

Mode manual tersedia ketika tidak ada sesi aktif. Hasil mode manual tidak dikirim ke turnamen. Pilih Hubungkan ke management untuk kembali menerima pertandingan.

## Verifikasi

```powershell
npm test
npm run typecheck
npm run build
```

Tes scoreboard mencakup pergantian sesi, pemulihan skor, timer berhenti, pengiriman hasil, retry, dan penolakan winner sesi lama. Tes integrasi kedua web tersedia pada `tests/scoreboard-integration.cjs` di proyek management; transport Firebase digantikan simulasi untuk menghindari perubahan data turnamen nyata.

Database perlu memberikan akses baca/tulis yang sesuai pada `liveMatches/{eventId}/{tatami}`, `matchResults/{sessionId}`, dan `matchAcknowledgements/{sessionId}`. Konfigurasi koneksi ada pada `src/firebase.ts`; perubahan ini tidak mengubah izin database.

Catatan pemeriksaan: lint untuk file integrasi yang diubah lulus. Lint seluruh proyek masih memiliki masalah bawaan pada `src/components/ui/command.tsx`, `src/components/ui/textarea.tsx`, dan `tailwind.config.ts`. Kedua build dan pemeriksaan TypeScript lulus; pemeriksaan visual serta uji tulis Firebase nyata belum dilakukan.
