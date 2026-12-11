# Profil: Toko online (satu penjual)

Toko milik satu usaha yang menjual produknya sendiri. Untuk banyak penjual, pakai `marketplace.md`.

## Pertanyaan brief tambahan
1. Jumlah produk dan apakah ada varian (ukuran, warna)?
2. Barang fisik, digital, atau keduanya?
3. Payment gateway, kurir, negara, dan mata uang.
4. Pembeli harus punya akun, atau boleh checkout sebagai tamu?
5. Perlu voucher atau diskon sejak awal?
6. Siapa yang mengelola produk: pemilik lewat panel admin, atau cukup diisi developer?

## Peran
| Peran | Bisa melakukan |
|---|---|
| Pengunjung atau tamu | Lihat katalog, keranjang, checkout tamu (bila diizinkan) |
| Pelanggan | Checkout, riwayat order, alamat tersimpan |
| Admin toko | Produk, stok, order, pengiriman, laporan |

## Halaman
- Beranda, katalog, kategori, detail produk, pencarian
- Keranjang, checkout, status pembayaran
- Akun: masuk, daftar, riwayat dan detail order, alamat
- Panel admin: produk, kategori, stok, order, pelanggan, laporan penjualan
- Informasi: tentang, FAQ, pengiriman, pengembalian, syarat dan ketentuan, kebijakan privasi, kontak

## Fitur
- **MVP**: katalog dengan varian dan stok, keranjang, checkout dengan ongkir dan pembayaran, status order, email transaksional, panel admin.
- **Lanjutan**: voucher, ulasan, wishlist, rekomendasi, program loyalitas, multi-bahasa atau multi-mata uang.

## Model data inti
`PRODUCT`, `PRODUCT_VARIANT` (SKU, harga, stok), `PRODUCT_IMAGE`, `CATEGORY`, `CUSTOMER`, `ADDRESS`, `CART_ITEM`, `ORDER`, `ORDER_ITEM` (salinan harga dan nama), `PAYMENT`, `SHIPMENT`, `ORDER_STATUS_HISTORY`, opsional `VOUCHER`.

## Alur status order
`menunggu_pembayaran` → `dibayar` → `diproses` → `dikirim` → `selesai`, dengan cabang `kedaluwarsa`, `dibatalkan`, dan `direfund`.

## Integrasi umum
| Kebutuhan | Contoh layanan | Catatan |
|---|---|---|
| Pembayaran | Xendit (lokal), Stripe (internasional), atau lainnya | Ikuti `../integrations/payments.md`; status lunas hanya dari webhook |
| Ongkir | RajaOngkir, Biteship, atau ongkir flat | Hitung di server |
| Email | Layanan email transaksional | Kirim lewat queue |
| Gambar | Object storage | Jangan di disk server |

Alternatif tanpa membangun backend sendiri: platform e-commerce headless atau hosted (misalnya Shopify). Sebutkan opsi ini ke user bila tim tidak ingin mengelola server dan pembayaran.

## Komponen UI khas
ProductCard, Price, VariantPicker, QuantityStepper, CartDrawer, AddressForm, OrderStatusBadge, Pagination, EmptyState.

## Keamanan dan kepatuhan
- Harga dan total dihitung ulang di server.
- Webhook diverifikasi dan idempoten.
- Stok dikurangi dengan update bersyarat di dalam transaksi.
- Kebijakan privasi, pengembalian, dan syarat dan ketentuan tersedia.

## SEO dan performa
Structured data `Product` dan `Offer`, canonical untuk varian, sitemap produk, gambar produk teroptimasi.

## Checklist review tambahan
- [ ] Checkout tamu dan checkout dengan akun sama-sama berhasil (bila keduanya diizinkan).
- [ ] Total tidak bisa dimanipulasi dari klien.
- [ ] Stok tidak bisa minus.
- [ ] Email konfirmasi order terkirim.

## Kesalahan umum
- Order ditandai lunas dari halaman redirect.
- Harga order mengikuti harga produk terbaru, bukan harga saat dibeli.

## Stack yang cocok
Rekomendasi: Next.js + Supabase. Alternatif: Laravel, Django, atau platform e-commerce hosted. Tidak cocok: HTML statis.
