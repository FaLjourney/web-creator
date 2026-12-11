# Profil: Marketplace jasa dan permintaan (dua sisi)

Marketplace yang mempertemukan **penyedia jasa** dengan **pencari jasa**, di mana yang diperjualbelikan adalah pekerjaan atau layanan, bukan produk dengan stok. Contohnya freelance, les privat, jasa rumah tangga, jasa titip beli, sewa tenaga ahli, atau konsultasi.

Profil ini varian dari `marketplace.md`. Bagian yang tidak dibahas di sini (keamanan umum, SEO, notifikasi, kesalahan umum) mengikuti `marketplace.md`. Semua contoh di bawah hanya ilustrasi; sesuaikan istilah dan alur dengan jawaban user di brief.

## Pertanyaan brief tambahan

1. Siapa yang memulai transaksi: penyedia membuka **penawaran atau listing** lalu pencari memesan, pencari membuat **permintaan** lalu penyedia menawar, atau keduanya?
2. Bagaimana harga ditentukan: tetap per layanan, per jam atau per unit, hasil tawar-menawar, atau biaya jasa ditambah biaya lain (misalnya harga barang yang dibelikan)?
3. Kapan pencari membayar: lunas di depan, uang muka, per tahap (milestone), atau setelah pekerjaan selesai?
4. Apakah dana perlu ditahan sampai pekerjaan diterima?
5. Bagaimana pekerjaan diserahkan: online (file, sesi video), datang ke lokasi, atau barang dikirim?
6. Verifikasi penyedia: bebas, identitas, sertifikat atau portofolio, atau bukti lain?
7. Apakah transaksi lintas kota atau lintas negara (mata uang, pajak, aturan impor)?

## Peran

| Peran | Bisa melakukan |
|---|---|
| Pengunjung | Melihat listing, permintaan publik, profil penyedia |
| Pencari jasa | Membuat permintaan, memesan listing, memilih penawaran, bayar, chat, menerima hasil, ulasan, komplain |
| Penyedia jasa | Verifikasi, membuat listing atau ketersediaan, menawar permintaan, mengerjakan dan menyerahkan hasil, tarik dana, ulasan |
| Admin | Verifikasi penyedia, moderasi, kategori, layanan terlarang, sengketa, refund, pencairan dana, laporan |

Satu akun boleh menjadi pencari dan penyedia sekaligus; peran penyedia aktif setelah syarat verifikasi terpenuhi.

## Dua alur utama

**Alur listing** (penyedia yang memulai): penyedia membuat listing dengan deskripsi, harga atau cara menghitung harga, area atau ketersediaan, lalu pencari memesan dan membayar.

**Alur permintaan** (pencari yang memulai): pencari membuat permintaan dengan kebutuhan, anggaran, dan tenggat; beberapa penyedia mengirim penawaran; pencari memilih satu penawaran lalu membayar.

Kedua alur bertemu di **order** yang sama setelah pembayaran.

## Halaman

### Publik
- Beranda: cara kerja, kategori, penyedia unggulan
- Daftar listing dengan filter (kategori, lokasi, harga, rating, ketersediaan) dan detail listing
- Daftar permintaan publik (tanpa data pribadi) dan detail permintaan
- Profil penyedia: verifikasi, rating, jumlah order selesai, portofolio, ulasan
- Cara kerja untuk pencari dan penyedia, biaya, FAQ, syarat dan ketentuan, kebijakan privasi, kebijakan refund dan sengketa, kontak
- Masuk, daftar, lupa password

### Area pencari
- Permintaan saya dan penawaran masuk
- Order saya: status, hasil kerja, persetujuan perubahan harga atau ruang lingkup, konfirmasi terima, komplain
- Chat, notifikasi, ulasan

### Area penyedia
- Verifikasi
- Listing atau ketersediaan saya
- Cari permintaan dan kirim penawaran
- Order masuk: terima, update progres, serahkan hasil, ajukan perubahan harga
- Saldo, riwayat, tarik dana

### Admin
- Antrean verifikasi, moderasi listing dan permintaan, laporan pengguna
- Kategori dan daftar layanan terlarang
- Sengketa, refund, pencairan dana, biaya platform, laporan

## Fitur

- **MVP**: daftar dan masuk, profil, verifikasi penyedia (manual oleh admin), listing dan/atau permintaan dengan penawaran sesuai brief, order dengan pembayaran yang dananya ditahan sampai selesai (bila dipilih), serah hasil dan konfirmasi terima, ulasan dua arah, chat sederhana per order, sengketa ditangani admin, pencairan dana diproses admin.
- **Lanjutan**: chat real-time, kalender ketersediaan, milestone, pencairan otomatis, notifikasi WhatsApp atau push, multi-mata uang, aplikasi mobile.

## Model data inti

```mermaid
erDiagram
  USER ||--o| PROVIDER_PROFILE : bisa_menjadi
  PROVIDER_PROFILE ||--o{ VERIFICATION : mengajukan
  PROVIDER_PROFILE ||--o{ LISTING : membuat
  USER ||--o{ SERVICE_REQUEST : membuat
  SERVICE_REQUEST ||--o{ OFFER : menerima
  PROVIDER_PROFILE ||--o{ OFFER : mengirim
  LISTING ||--o{ ORDER : dipesan
  OFFER ||--o| ORDER : menjadi
  USER ||--o{ ORDER : memesan
  ORDER ||--o{ ORDER_CHANGE : diubah
  ORDER ||--o{ DELIVERABLE : diserahkan
  ORDER ||--o{ PAYMENT : dibayar
  ORDER ||--o{ ORDER_STATUS_HISTORY : mencatat
  ORDER ||--o{ MESSAGE : dibahas
  ORDER ||--o{ REVIEW : diulas
  ORDER ||--o{ DISPUTE : dikomplain
  PROVIDER_PROFILE ||--o{ LEDGER_ENTRY : saldo
  PROVIDER_PROFILE ||--o{ PAYOUT : menarik
```

Aturan model data:
- Order menyimpan salinan harga, ruang lingkup, dan biaya platform saat disepakati. Perubahan setelah itu dicatat di `ORDER_CHANGE` (nilai lama, nilai baru, bukti, status persetujuan), tidak menimpa data asli.
- `REVIEW` dua arah, masing-masing sekali per order.
- Dokumen verifikasi disimpan di storage privat, hanya bisa diakses admin, dan dihapus sesuai kebijakan retensi.
- Bila ada mata uang berbeda: simpan mata uang asal, kurs, waktu kurs, dan hasil konversi di order. Kurs tidak dihitung ulang setelah pembayaran.

## Alur status order (umum)

```mermaid
stateDiagram-v2
  [*] --> menunggu_pembayaran
  menunggu_pembayaran --> dibayar: webhook pembayaran
  menunggu_pembayaran --> kedaluwarsa
  dibayar --> dibatalkan_refund: dibatalkan sebelum dikerjakan
  dibayar --> dikerjakan: penyedia mulai
  dikerjakan --> menunggu_persetujuan_perubahan: harga atau ruang lingkup berubah
  menunggu_persetujuan_perubahan --> dikerjakan: pencari setuju
  menunggu_persetujuan_perubahan --> dibatalkan_refund: pencari menolak
  dikerjakan --> diserahkan: hasil diserahkan
  diserahkan --> diterima: pencari konfirmasi atau otomatis setelah N hari
  diserahkan --> sengketa
  diterima --> selesai: masa komplain habis
  sengketa --> dibatalkan_refund
  sengketa --> selesai
  selesai --> [*]
```

Sesuaikan nama dan jumlah status dengan alur di brief. Misalnya jasa yang melibatkan pengiriman barang menambah status `dikirim` dengan resi, dan jasa berjadwal menambah `terjadwal`.

## Pembayaran dan dana ditahan

- Penyedia pembayaran dipilih user di brief; rancang sesuai `../integrations/payments.md`.
- Bila dana ditahan sampai pekerjaan diterima: pembayaran masuk ke akun platform atau fitur marketplace penyedia pembayaran, lalu dicairkan ke penyedia jasa setelah order selesai. Saldo dicatat di ledger.
- **Wajib diingatkan ke user**: menahan dana pihak lain bisa termasuk kegiatan yang diatur regulator pembayaran di negara operasional. Sebelum production, user perlu menanyakan ke penyedia pembayarannya produk yang sesuai dan memeriksa perizinannya.
- Perubahan harga setelah order dibuat hanya berlaku setelah ada bukti dan persetujuan pencari, lalu ditagihkan atau direfund sebagai transaksi terpisah.

## Kepercayaan dan keamanan

- Penyedia harus memenuhi syarat verifikasi sebelum bisa menerima order. Tampilkan lencana verifikasi, rating, jumlah order selesai, dan waktu respons.
- Chat per order dan per permintaan. Sebelum pembayaran, samarkan nomor telepon, email, dan nomor rekening di pesan agar transaksi tidak berpindah ke luar platform. Ini masalah yang sangat umum di marketplace jasa.
- Pemeriksaan layanan terlarang saat listing, permintaan, dan penawaran dibuat, memakai daftar kategori dan kata kunci yang dikelola admin.
- Sengketa: kedua pihak mengunggah bukti (hasil kerja, foto, isi chat), admin memutuskan refund penuh, sebagian, atau pencairan.
- Rate limit untuk pembuatan permintaan, penawaran, dan chat.

## Bila transaksi lintas negara

- Tanyakan mata uang pembeli dan penyedia; ambil kurs dari satu sumber lewat job terjadwal dan tampilkan waktu pembaruannya. Tetapkan di syarat dan ketentuan siapa yang menanggung selisih kurs.
- Bila jasa melibatkan barang yang menyeberang batas negara, aturan bea masuk, pajak, dan barang larangan berbeda di setiap negara dan sering berubah. Jangan menulis angka atau aturan dari ingatan; minta user memverifikasinya ke otoritas resmi, simpan sebagai konten yang bisa diubah admin, dan tampilkan sebagai perkiraan dengan disclaimer.

## Komponen UI khas

ListingCard, RequestCard, OfferCard, OfferCompare, ProviderBadge (verifikasi, rating, order selesai), PriceBreakdown (harga jasa, biaya lain, biaya platform), ChangeRequestDialog, DeliverableUpload, OrderTimeline, ChatThread, DisputeForm, VerificationUploadForm, AvailabilityCalendar (bila berjadwal).

## SEO dan performa

- Halaman listing, profil penyedia, dan halaman kategori atau lokasi dirender di server dengan title dan description unik.
- Permintaan publik tidak menampilkan data pribadi; permintaan yang sudah selesai diberi `noindex`.
- Area pencari, penyedia, dan admin diberi `noindex`.

## Checklist review tambahan

- [ ] Penyedia yang belum memenuhi syarat verifikasi tidak bisa menawar atau menerima order.
- [ ] Dana tidak masuk saldo penyedia sebelum order selesai (bila memakai dana ditahan).
- [ ] Perubahan harga atau ruang lingkup hanya berlaku setelah disetujui pencari.
- [ ] Kontak pribadi di chat sebelum pembayaran tersamarkan.
- [ ] Dokumen verifikasi hanya bisa dibuka admin.
- [ ] Pencari A tidak bisa melihat order atau chat pencari B; penyedia A tidak bisa melihat order penyedia B.
- [ ] Seeder berisi minimal 2 penyedia (satu terverifikasi, satu belum), beberapa listing atau permintaan, dan order di berbagai status.

## Kesalahan umum

- Memaksakan model toko online (stok, keranjang) pada jasa, sehingga tidak ada tempat untuk penawaran, perubahan harga, dan serah hasil.
- Mencairkan dana sebelum pencari menerima hasil.
- Tidak ada verifikasi penyedia.
- Membiarkan pertukaran kontak sebelum pembayaran.

## Stack yang cocok

Sama dengan `marketplace.md`: butuh backend, database relasional, storage privat, job terjadwal, dan (untuk tahap lanjutan) fitur real-time untuk chat. Pilihan akhir mengikuti jawaban user di brief.
