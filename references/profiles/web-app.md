# Profil: Web app atau SaaS

Aplikasi berbasis akun tempat pengguna mengelola data mereka sendiri lewat dashboard, misalnya sistem booking, CRM kecil, aplikasi internal, atau layanan berlangganan.

## Pertanyaan brief tambahan
1. Masalah utama apa yang diselesaikan, dan tiga tugas yang paling sering dilakukan pengguna?
2. Data dimiliki per pengguna, per tim atau organisasi (multi-tenant), atau dibagi semua?
3. Peran apa saja dan apa beda hak aksesnya?
4. Ada pembayaran atau langganan? Gateway apa?
5. Perlu notifikasi (email, WhatsApp, push), ekspor data, atau API untuk pihak lain?
6. Perkiraan jumlah pengguna dan data dalam setahun.

## Peran
| Peran | Bisa melakukan |
|---|---|
| Pengunjung | Landing, harga, daftar |
| Anggota | Tugas inti di dalam tim atau akunnya |
| Admin tim | Kelola anggota, peran, tagihan tim |
| Admin platform | Kelola semua tenant, dukungan, laporan |

## Halaman
- Publik: landing, fitur, harga, FAQ, masuk, daftar, lupa password, syarat dan ketentuan, kebijakan privasi
- Aplikasi: dashboard ringkasan, halaman daftar dan detail untuk tiap entitas utama, form buat dan ubah, pengaturan akun, pengaturan tim dan anggota, tagihan (bila berbayar)
- Admin platform: pengguna, tenant, log aktivitas

## Fitur
- **MVP**: autentikasi, peran, CRUD entitas inti, dashboard sederhana, email transaksional, pengaturan akun.
- **Lanjutan**: undangan tim, langganan berbayar, audit log, ekspor dan impor, API publik, notifikasi real-time, two-factor authentication.

## Model data inti
`USER`, `ORGANIZATION` (bila multi-tenant), `MEMBERSHIP` (user, organisasi, peran), entitas inti domain dengan kolom `organization_id`, `SUBSCRIPTION` dan `INVOICE` (bila berbayar), `AUDIT_LOG`.

## Alur status
Tentukan untuk objek inti domain (misalnya booking: `diajukan` → `dikonfirmasi` → `selesai` atau `dibatalkan`). Untuk langganan: `trial` → `aktif` → `menunggak` → `dibatalkan`.

## Integrasi umum
| Kebutuhan | Contoh layanan | Catatan |
|---|---|---|
| Langganan | Xendit (recurring), Stripe Billing, atau lainnya | Ikuti `../integrations/payments.md`; status langganan dari webhook |
| Email | Layanan email transaksional | Lewat queue |
| File | Object storage | URL bertanda tangan untuk file privat |
| Monitoring error | Layanan error tracking | Aktif sejak production pertama |

## Komponen UI khas
AppShell (sidebar dan topbar), DataTable dengan sort, filter, dan pagination, Form dengan validasi, Dialog konfirmasi, Toast, EmptyState, Skeleton, StatCard, Breadcrumb.

## Keamanan dan kepatuhan
- Setiap query dibatasi ke tenant atau pemilik data (cegah kebocoran antar tenant).
- Otorisasi per aksi, bukan hanya menyembunyikan tombol.
- Rate limit autentikasi; opsi 2FA untuk admin.
- Ekspor dan penghapusan data pengguna sesuai aturan perlindungan data pribadi.

## SEO dan performa
Hanya halaman publik yang perlu SEO. Halaman aplikasi diberi `noindex`. Fokus performa pada waktu muat dashboard dan query yang di-index.

## Checklist review tambahan
- [ ] Pengguna tenant A tidak bisa mengakses data tenant B lewat URL atau API.
- [ ] Setiap halaman aplikasi punya state loading, kosong, dan error.
- [ ] Aksi destruktif meminta konfirmasi.

## Kesalahan umum
- Lupa memfilter `organization_id` di satu query.
- Otorisasi hanya di UI.

## Stack yang cocok
Rekomendasi: Next.js + Supabase. Alternatif: Laravel, Django, atau backend API terpisah dengan frontend SPA.
