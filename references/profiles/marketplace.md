# Profil: Marketplace (multi-vendor)

Platform tempat banyak penjual menjual ke banyak pembeli, dan pemilik platform mendapat komisi atau biaya.

## Varian

Profil ini ditulis untuk marketplace **barang** (fisik atau digital). Pilih varian sesuai jawaban user:

| Varian | Yang berubah |
|---|---|
| Barang fisik | Profil ini apa adanya |
| Produk digital | Tanpa ongkir dan resi; stok bisa tak terbatas; pengiriman berupa tautan unduh atau lisensi yang aman (URL bertanda tangan, batas unduhan) |
| Jasa, permintaan, dan penawaran (dua sisi) | Pakai `marketplace-services.md` |
| Listing atau direktori tanpa transaksi | Pakai profil ini tanpa keranjang, checkout, dan payout; tambahkan kontak atau formulir minat |
| Campuran | Gabungkan bagian yang relevan dan catat di brief |

Semua istilah, alur, dan penyedia layanan di profil ini adalah titik awal. Sesuaikan dengan jawaban user di brief.

## Pertanyaan brief tambahan

Tanyakan yang belum terjawab, urut dari yang paling menentukan:

1. Yang dijual barang fisik, produk digital, atau jasa? Ini menentukan pengiriman, stok, dan alur order.
2. Model pendapatan: komisi per transaksi, langganan penjual, biaya listing, atau iklan?
3. Aliran dana: uang pembeli masuk ke platform dulu lalu dibayarkan ke penjual (payout), atau langsung dibagi oleh payment gateway (split payment)?
4. Payment gateway dan kurir yang dipakai, negara operasional, dan mata uang.
5. Pendaftaran penjual: bebas, perlu persetujuan admin, atau perlu verifikasi identitas (KYC)?
6. Bolehkah satu checkout berisi produk dari beberapa penjual?
7. Perkiraan skala awal: jumlah penjual, produk, dan order per hari.

## Peran

| Peran | Bisa melakukan |
|---|---|
| Pengunjung | Melihat katalog, mencari, melihat toko |
| Pembeli | Keranjang, checkout, bayar, lacak order, ulasan, komplain |
| Penjual | Kelola toko, produk, stok, proses order, lihat saldo, tarik dana |
| Admin platform | Moderasi penjual dan produk, kategori, komisi, sengketa, refund, laporan |
| Opsional | Staf toko (akses terbatas ke satu toko), customer service platform |

Setiap aksi dicek di server terhadap peran **dan** kepemilikan data. Penjual A tidak boleh melihat atau mengubah produk, order, atau saldo penjual B.

## Halaman

### Publik
- Beranda: kategori, produk pilihan, promo
- Katalog dan hasil pencarian dengan filter (kategori, harga, lokasi, rating) dan urutan
- Detail produk: galeri, varian, harga, stok, info penjual, ulasan, produk serupa
- Halaman toko penjual dan halaman kategori
- Keranjang, dikelompokkan per penjual
- Checkout: alamat, ongkir per penjual, metode bayar, ringkasan
- Status pembayaran dan halaman terima kasih
- Masuk, daftar, lupa password, verifikasi email
- Informasi: tentang, cara belanja, cara berjualan, FAQ, syarat dan ketentuan (pembeli dan penjual), kebijakan privasi, kebijakan pengembalian, kontak

### Akun pembeli
- Daftar order dan detail order: status, resi, konfirmasi terima, ajukan komplain
- Alamat, wishlist, ulasan saya, notifikasi, profil

### Dashboard penjual
- Ringkasan: order baru, penjualan, saldo
- Produk: tambah, ubah, varian, stok, foto, status aktif atau draf
- Order: terima atau tolak, input resi, ubah status
- Saldo, riwayat transaksi, tarik dana
- Pengaturan toko: profil, alamat asal pengiriman, rekening, jam operasional
- Ulasan dan komplain

### Admin
- Penjual: setujui, tangguhkan, verifikasi
- Produk: moderasi, laporan pelanggaran
- Kategori dan atribut produk
- Order, sengketa, refund
- Komisi, biaya, payout
- Pengguna, banner atau promo, laporan keuangan

## Fitur

- **MVP**: daftar dan masuk dengan peran, onboarding penjual, kelola produk dengan varian dan stok, katalog dengan pencarian dan filter dasar, keranjang multi-penjual, checkout dengan ongkir dan pembayaran, order per penjual dengan status, saldo penjual dan payout (manual oleh admin dulu), ulasan setelah order selesai, email transaksional, moderasi admin.
- **Lanjutan**: chat pembeli dan penjual, voucher platform dan toko, flash sale, pencarian full-text dengan facet, rekomendasi, payout otomatis, iklan produk, multi-gudang, notifikasi WhatsApp atau push, laporan pajak, API untuk aplikasi mobile.

Jangan membangun fitur lanjutan sebelum alur checkout sampai payout stabil dan lolos review.

## Model data inti

```mermaid
erDiagram
  USER ||--o{ ADDRESS : punya
  USER ||--o| STORE : memiliki
  STORE ||--o{ PRODUCT : menjual
  CATEGORY ||--o{ PRODUCT : mengelompokkan
  PRODUCT ||--o{ PRODUCT_VARIANT : punya
  PRODUCT ||--o{ PRODUCT_IMAGE : punya
  USER ||--o{ CART_ITEM : menyimpan
  PRODUCT_VARIANT ||--o{ CART_ITEM : dipilih
  USER ||--o{ CHECKOUT : membuat
  CHECKOUT ||--|| PAYMENT : dibayar_lewat
  CHECKOUT ||--o{ ORDER : dipecah_per_toko
  STORE ||--o{ ORDER : menerima
  ORDER ||--o{ ORDER_ITEM : berisi
  ORDER ||--o| SHIPMENT : dikirim_lewat
  ORDER ||--o{ ORDER_STATUS_HISTORY : mencatat
  ORDER_ITEM ||--o| REVIEW : diulas
  ORDER ||--o{ DISPUTE : dikomplain
  STORE ||--o{ LEDGER_ENTRY : saldo
  STORE ||--o{ PAYOUT : menarik
```

Aturan model data:

- Satu checkout pembeli menjadi satu `CHECKOUT` dan satu `PAYMENT`, dipecah menjadi beberapa `ORDER` (satu per toko). Status dan pengiriman dikelola per `ORDER`.
- Simpan uang sebagai bilangan bulat dalam satuan terkecil (rupiah utuh, sen untuk USD) atau tipe decimal. Jangan memakai float.
- `ORDER_ITEM` menyimpan salinan nama, varian, harga, dan berat saat pembelian. Jangan membaca harga dari produk setelah order dibuat.
- Saldo penjual dihitung dari `LEDGER_ENTRY` (catatan kredit dan debit yang tidak pernah diubah atau dihapus), bukan satu kolom angka yang diperbarui langsung.
- Produk yang pernah dipesan di-soft delete, tidak dihapus permanen.
- Beri index pada kolom yang dipakai filter dan relasi: `store_id`, `category_id`, `status`, harga, `created_at`.

## Alur status order

```mermaid
stateDiagram-v2
  [*] --> menunggu_pembayaran
  menunggu_pembayaran --> dibayar: webhook gateway
  menunggu_pembayaran --> kedaluwarsa: batas waktu habis
  dibayar --> diproses: penjual menerima
  dibayar --> ditolak: penjual menolak
  ditolak --> direfund
  diproses --> dikirim: resi diinput
  dikirim --> diterima: pembeli konfirmasi
  dikirim --> diterima: otomatis setelah N hari
  diterima --> selesai: masa komplain habis
  dikirim --> komplain
  diterima --> komplain
  komplain --> direfund
  komplain --> selesai
  selesai --> [*]
```

- Semua perubahan status lewat satu tempat (service atau state machine) yang menolak transisi tidak sah dan mencatat riwayat.
- Dana penjual masuk ke saldo yang bisa ditarik hanya setelah order `selesai`.
- Kedaluwarsa dan konfirmasi otomatis dijalankan oleh scheduler atau job terjadwal, bukan saat halaman dibuka.

## Pembayaran

- Pakai halaman atau SDK pembayaran milik gateway. Jangan menyimpan data kartu.
- Harga, ongkir, diskon, komisi, dan total dihitung ulang di server saat checkout. Jangan percaya angka dari klien.
- Notifikasi atau webhook gateway wajib: verifikasi signature, idempoten (event yang sama diproses sekali), ubah status di dalam transaksi database, balas cepat lalu kerjakan proses berat di queue.
- Jangan menandai order lunas dari halaman redirect setelah bayar. Status lunas hanya dari webhook atau dari pengecekan status ke API gateway.
- Kerjakan semua integrasi di mode sandbox. Peralihan ke kunci production hanya saat deploy dan dengan persetujuan user.
- Rancang lapisan pembayaran yang bisa ditukar sesuai `../integrations/payments.md`: satu antarmuka, adapter per penyedia, event standar, dan tabel event untuk idempotensi. Penyedia dipilih user di brief; bila user belum punya pilihan, contoh rekomendasinya Xendit untuk pembeli Indonesia dan Stripe untuk pembeli internasional. Penyedia lain cukup menambah adapter.
- Dua model aliran dana:
  - **Platform menampung lalu payout**: paling sederhana untuk MVP, tetapi butuh ledger, masa tahan dana, dan proses payout (manual dulu, otomatis lewat API payout nanti). Ingatkan user untuk memeriksa ketentuan hukum soal menampung dana pihak lain di negaranya.
  - **Split payment di penyedia**: penyedia yang membagi dana ke penjual, yaitu xenPlatform (sub-account dan split rule) di Xendit atau Connect di Stripe. Platform tidak perlu menampung dana, tetapi penjual harus onboarding ke setiap penyedia yang dipakai.
- Rekomendasi MVP: satu penyedia saja (yang dipilih user) lewat antarmuka di atas; penyedia kedua ditambahkan saat kebutuhannya sudah nyata.

## Stok dan konkurensi

- Kurangi atau reservasi stok saat checkout dibuat, di dalam transaksi, memakai update bersyarat (`... SET stock = stock - :qty WHERE id = :id AND stock >= :qty`) atau row lock.
- Lepaskan reservasi saat pembayaran kedaluwarsa atau order ditolak.
- Cegah checkout ganda (klik dua kali, retry jaringan) dengan idempotency key.

## Pengiriman

- Ongkir dihitung per toko, dari alamat asal toko ke alamat pembeli, berdasarkan total berat.
- Untuk MVP boleh memakai ongkir flat atau manual. Untuk otomatis, pakai agregator kurir; contoh di Indonesia: RajaOngkir dan Biteship.
- Produk digital atau jasa melewati pengiriman, diganti dengan pengiriman file, akses, atau jadwal layanan.

## Pencarian

MVP cukup query database dengan index dan filter. Pindah ke mesin pencari seperti Meilisearch, Typesense, atau OpenSearch bila produk sudah puluhan ribu atau butuh toleransi salah ketik dan facet.

## Gambar dan file

Simpan di object storage yang kompatibel S3 (misalnya AWS S3 atau Cloudflare R2), bukan di disk server aplikasi. Buat thumbnail, batasi ukuran dan tipe file, dan ganti nama file dengan nama acak.

## Notifikasi

Email transaksional minimal: verifikasi akun, order dibuat, pembayaran diterima, order baru untuk penjual, order dikirim, komplain, dan payout. Kirim lewat queue.

## Komponen UI khas

ProductCard, Price (dengan harga coret), Rating, QuantityStepper, VariantPicker, StoreBadge, OrderStatusBadge, OrderTimeline, CartGroup (per toko), AddressForm, FilterSidebar dan FilterSheet untuk mobile, Pagination, EmptyState, DataTable untuk dashboard, StatCard.

## Keamanan dan kepatuhan

- Cek kepemilikan di setiap endpoint untuk mencegah IDOR, terutama order, produk, alamat, dan payout.
- Rate limit untuk masuk, daftar, lupa password, checkout, dan pencarian.
- Sanitasi deskripsi produk bila mengizinkan rich text.
- Audit log untuk aksi admin dan perubahan rekening penjual. Minta konfirmasi ulang (password atau OTP) saat rekening diubah.
- Kebijakan privasi dan perlindungan data pribadi sesuai negara operasional (Indonesia: UU Pelindungan Data Pribadi). Syarat dan ketentuan terpisah untuk pembeli dan penjual.
- Kebutuhan faktur dan pajak ditanyakan ke user, jangan diasumsikan.

## SEO dan performa

- Halaman produk, kategori, dan toko dirender di server atau statis, dengan title dan description unik serta structured data `Product`, `Offer`, dan `AggregateRating`.
- Halaman hasil filter dengan kombinasi parameter: `noindex` atau canonical ke halaman kategori.
- Sitemap dipecah (produk, kategori, toko) bila jumlahnya besar.
- Grid produk memakai gambar responsif dan lazy load. Pagination memakai URL yang bisa di-crawl.

## Checklist review tambahan

- [ ] Penjual A tidak bisa melihat atau mengubah data penjual B (uji dengan dua akun).
- [ ] Total checkout tidak bisa dimanipulasi dari klien.
- [ ] Webhook pembayaran memverifikasi signature dan aman saat event yang sama dikirim dua kali.
- [ ] Stok tidak menjadi minus saat dua pembeli membeli stok terakhir bersamaan.
- [ ] Order kedaluwarsa melepaskan stok.
- [ ] Saldo penjual sama dengan total order selesai dikurangi komisi dan payout.
- [ ] Email transaksional dikirim lewat queue.
- [ ] Structured data halaman produk valid.
- [ ] Seeder menyediakan minimal 2 penjual, 20 produk, dan order di berbagai status.

## Kesalahan umum

- Satu tabel order untuk checkout multi-penjual, sehingga status pengiriman bercampur.
- Saldo penjual disimpan sebagai satu angka yang diperbarui, sehingga selisih tidak bisa dilacak.
- Order ditandai lunas dari halaman redirect.
- Chat, voucher, dan rekomendasi dibangun sebelum checkout stabil.
- Foto produk disimpan di disk server lalu hilang saat redeploy.

## Stack yang cocok

Butuh backend, database relasional (PostgreSQL atau MySQL), queue, job terjadwal, dan object storage. Pilihan akhir mengikuti jawaban user di brief. Bila user tidak punya preferensi, rekomendasinya Next.js + Supabase (RLS untuk kepemilikan data, fungsi PostgreSQL untuk checkout dan ledger, Cron dan Queues untuk job). Alternatif yang sama kuatnya: Laravel atau Django. Layanan Rust cocok untuk bagian berat seperti pencarian atau pengolahan gambar. Tidak cocok: HTML statis atau Astro tanpa backend.
