# Lapisan pembayaran

Tujuannya agar penyedia pembayaran bisa ditukar atau dipakai berdampingan, misalnya Xendit untuk pembayaran lokal Indonesia dan Stripe untuk pembayaran internasional, tanpa mengubah logic checkout, order, dan saldo.

Selalu cek dokumentasi terbaru penyedia sebelum menulis kode. Nama API, versi, dan fitur pembayaran sering berubah.

## Pertanyaan untuk user

1. Penyedia utama dan tambahan? Penyedia mengikuti pilihan user. Bila user belum punya pilihan, contoh rekomendasi: Xendit untuk pembeli Indonesia, Stripe untuk pembeli internasional.
2. Mata uang dan negara pembeli.
3. Khusus marketplace: dana dibagi oleh penyedia (split) atau ditampung platform lalu dibayarkan ke penjual (payout)?
4. Perlu pembayaran berulang (langganan)?

## Desain

### Antarmuka penyedia

Buat satu modul `payments/` di lokasi logic server menurut `docs/stack.md`. Setiap penyedia punya adapter dengan fungsi yang sama:

| Fungsi | Tugas |
|---|---|
| `createPayment(checkout)` | Membuat sesi atau halaman bayar, mengembalikan URL bayar dan ID transaksi di penyedia |
| `getPaymentStatus(providerPaymentId)` | Mengecek status langsung ke API penyedia, sebagai cadangan bila webhook terlambat |
| `verifyWebhook(request)` | Memastikan webhook benar-benar dari penyedia |
| `parseWebhook(request)` | Mengubah payload penyedia menjadi event standar |
| `refund(payment, amount)` | Refund penuh atau sebagian |
| `onboardSeller`, `createPayout` | Hanya untuk marketplace, sesuai model aliran dana |

Event standar yang dipakai logic order: `payment.succeeded`, `payment.failed`, `payment.expired`, `refund.succeeded`, `payout.succeeded`, `payout.failed`. Logic order tidak pernah membaca payload mentah penyedia.

Contoh bentuk antarmuka dalam TypeScript (terjemahkan ke bahasa stack proyek):

```ts
type Provider = 'xendit' | 'stripe'

interface PaymentProvider {
  name: Provider
  createPayment(input: {
    checkoutId: string
    amount: number        // satuan terkecil, lihat catatan mata uang
    currency: string      // ISO 4217, misalnya 'IDR' atau 'USD'
    customer: { email: string; name?: string }
    successUrl: string
    failureUrl: string
  }): Promise<{ providerPaymentId: string; paymentUrl: string }>
  getPaymentStatus(providerPaymentId: string): Promise<'pending' | 'succeeded' | 'failed' | 'expired'>
  verifyWebhook(rawBody: string, headers: Headers): Promise<boolean>
  parseWebhook(rawBody: string): StandardEvent
  refund(providerPaymentId: string, amount?: number): Promise<void>
}
```

### Memilih penyedia

Satu fungsi `pickProvider(checkout)` menentukan penyedia, misalnya dari mata uang atau negara pembeli: IDR ke Xendit, mata uang lain ke Stripe. Aturannya disimpan di konfigurasi, bukan ditulis ulang di banyak tempat. Pembeli tidak perlu tahu nama penyedianya; yang ditampilkan adalah metode bayar.

### Data

- `payments`: `id`, `checkout_id`, `provider`, `provider_payment_id` (unik per penyedia), `amount`, `currency`, `status`, `paid_at`, `created_at`.
- `payment_events`: `provider`, `provider_event_id`, `type`, `payload`, `received_at`, `processed_at`, dengan constraint unik pada (`provider`, `provider_event_id`) untuk idempotensi.
- Marketplace dengan split: `seller_payment_accounts` berisi `store_id`, `provider`, `provider_account_id` (ID sub-account Xendit atau connected account Stripe), `status`.

Catatan mata uang: setiap penyedia punya aturan satuan terkecil sendiri. Simpan di database dalam satu format yang konsisten, lalu konversi di dalam adapter sesuai dokumentasi penyedia.

### Webhook

- Satu endpoint per penyedia, misalnya `/api/webhooks/xendit` dan `/api/webhooks/stripe`.
- Urutan: verifikasi, simpan event (abaikan dan balas sukses bila event sudah pernah diterima), proses di dalam transaksi database, balas sukses dengan cepat. Proses berat (email, sinkronisasi) dikirim ke queue.
- Abaikan transisi mundur, misalnya event gagal yang datang setelah pembayaran sudah sukses.
- **Xendit**: bandingkan header `x-callback-token` dengan token verifikasi webhook dari dashboard Xendit (disimpan di environment variable), memakai perbandingan constant-time.
- **Stripe**: verifikasi header `Stripe-Signature` dengan fungsi verifikasi di SDK resmi (misalnya `stripe.webhooks.constructEvent`), memakai raw body request dan signing secret endpoint. Jangan parse JSON sebelum verifikasi.

## Contoh penyedia: Xendit

- Tersedia SDK resmi untuk beberapa bahasa (antara lain Node.js, PHP, Go) dan REST API.
- Xendit punya beberapa API untuk menerima pembayaran (antara lain Payment Sessions, Payment Request, dan Invoice). Cek dokumentasi terbaru untuk rekomendasi saat ini. Untuk pemula, halaman bayar yang di-host Xendit paling sederhana dan aman.
- **Marketplace (xenPlatform)**: setiap penjual menjadi sub-account. Transaksi dibuat atas nama sub-account dengan header `for-user-id`, dan komisi platform dipotong otomatis dengan split rule (buat lewat `POST /split_rules`, lalu kirim ID-nya di header `with-split-rule`). xenPlatform perlu diaktifkan di akun Xendit.
- Pembayaran ke rekening penjual atau pihak lain lewat API payout Xendit.
- Development memakai kunci API mode test dan fitur simulasi pembayaran di dashboard.

## Contoh penyedia: Stripe

- Checkout Sessions (halaman bayar di-host Stripe) paling sederhana; Payment Intents dengan Payment Element bila form bayar harus ada di situs.
- **Marketplace (Stripe Connect)**: penjual menjadi connected account. Pilih tipe charge sesuai aliran dana (destination charges, atau separate charges and transfers) dan ambil komisi dengan application fee.
- **Ketersediaan**: sebelum merancang, cek di situs Stripe apakah akun Stripe bisa dibuka untuk badan usaha di negaramu dan apakah Connect mendukung negara para penjual. Kalau tidak, pertimbangkan pembayaran kartu internasional lewat Xendit atau penyedia lain.
- Uji webhook di lokal dengan Stripe CLI: `stripe listen --forward-to localhost:<port>/api/webhooks/stripe`.

## Penyedia lain

Untuk penyedia lain (misalnya Midtrans, DOKU, PayPal, atau penyedia di negara lain), baca dokumentasi resminya lalu tulis adapter dengan antarmuka yang sama: cara membuat pembayaran, cara verifikasi webhook, fitur marketplace atau split, refund, dan payout.

## Marketplace dengan dua penyedia

Penjual harus terdaftar di setiap penyedia yang dipakai untuk membagi dana ke mereka. Pilihan:

1. **Platform menampung dana**: kedua penyedia membayar ke akun platform, saldo penjual dicatat di ledger, payout lewat satu penyedia. Paling sederhana untuk MVP, tetapi ingatkan user untuk memeriksa ketentuan hukum soal menampung dana pihak lain.
2. **Split per penyedia**: penjual wajib onboarding ke fitur marketplace penyedia utama (misalnya xenPlatform di Xendit); onboarding ke penyedia kedua (misalnya Stripe Connect) hanya untuk penjual yang membutuhkannya. Toko tanpa akun di penyedia kedua tidak menawarkan metode bayar dari penyedia itu.

Rekomendasi: MVP memakai satu penyedia (yang dipilih user) dengan antarmuka di atas. Tambahkan penyedia kedua setelah kebutuhannya nyata; karena antarmukanya sama, logic order tidak perlu diubah. Apa pun penyedianya, ledger tetap menjadi sumber kebenaran saldo penjual.

## Test

- Test setiap adapter dengan contoh payload dari dokumentasi penyedia.
- Webhook dengan signature atau token salah ditolak.
- Event yang sama dikirim dua kali hanya diproses sekali.
- Event yang datang terbalik urutannya tidak merusak status.
- Uji end-to-end di sandbox setiap penyedia sebelum deploy.

## Checklist review

- [ ] Logic order hanya memakai event standar, tidak membaca payload penyedia langsung.
- [ ] Total dihitung ulang di server sebelum `createPayment`.
- [ ] Status lunas hanya dari webhook terverifikasi atau `getPaymentStatus`.
- [ ] Kunci API dan token webhook hanya di environment variable server.
- [ ] Kunci production dipasang hanya saat deploy, dengan persetujuan user.
