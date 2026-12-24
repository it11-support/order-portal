# Order Portal — TSM

Aplikasi pemesanan produk untuk customer dan sales, terintegrasi dengan SalesHub dan SAP Business One.

## Fitur

- Katalog produk, harga aktual customer dan price list.
- Keranjang, draft order, dan pengiriman pesanan.
- Input pesanan oleh Sales Admin untuk customer yang menjadi tanggung jawabnya.
- Override diskon sesuai hak akses dan konfirmasi kenaikan harga.
- Daftar pesanan, status SAP, detail faktur, dan notifikasi realtime.
- Export CSV untuk SAP Data Transfer Workbench (DTW).

## Struktur proyek

```text
order-portal/
├── apps/
│   ├── frontend/         # React, Vite, TypeScript, Tailwind CSS
│   └── backend/          # Express, TypeScript, Prisma, Socket.IO
│       ├── prisma/
│       └── src/
│           ├── auth/
│           ├── controllers/
│           ├── routes/
│           ├── services/
│           └── workers/dtw-export/
├── packages/             # Shared types dan paket workspace
├── ecosystem.config.cjs  # Konfigurasi PM2
├── pnpm-workspace.yaml
└── .github/workflows/deploy.yml
```

## 1. Persyaratan

- Node.js 22.
- pnpm 10.29.2.
- PostgreSQL dan Redis.
- Akses ke SAP API dan folder DTW.
- PM2 untuk deployment production.

## 2. Instalasi

```bash
git clone https://github.com/it11-support/order-portal.git
cd order-portal
pnpm install --frozen-lockfile
```

### Backend environment

Buat file `apps/backend/.env` dan sesuaikan nilai berikut:

```dotenv
NODE_ENV=development
PORT=3001
TZ=Asia/Makassar
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
JWT_SECRET=REPLACE_WITH_SECURE_SECRET
FRONTEND_URL=http://localhost:5173
REDIS_URL=redis://127.0.0.1:6379
SAP_API_URL=REPLACE_WITH_SAP_API_URL
SAP_SERVICE_TOKEN=REPLACE_WITH_SAP_SERVICE_TOKEN
SALESHUB_INTEGRATION_SECRET=REPLACE_WITH_SHARED_SECRET
SAP_POLL_INTERVAL_MINUTES=10
DTW_DIR=/home/dtw
DTW_POOL_INTERVAL=30000
```

`DTW_POOL_INTERVAL` menggunakan milidetik. Gunakan secret yang valid dan jangan commit file .env ke Git.

### Frontend environment

Buat file `apps/frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:3001/api/v1
VITE_WS_URL=http://localhost:3001
```

### Database dan shared types

```bash
pnpm --filter backend exec prisma generate
pnpm --filter @repo/shared build
```

Untuk database yang dikelola dengan migration Prisma, lakukan backup dan jalankan:

```bash
pnpm --filter backend exec prisma migrate deploy
```

Jangan gunakan `prisma migrate reset` pada database production karena menghapus data.

## 3. Menjalankan aplikasi

Dari root repository:

```bash
pnpm dev
```

Atau jalankan masing-masing aplikasi:

```bash
pnpm dev:backend
pnpm dev:frontend
```

| Layanan | Alamat lokal |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3001/api/v1 |

Pemeriksaan TypeScript dan build:

```bash
pnpm typecheck
pnpm build
```

## 4. Integrasi SalesHub

SalesHub mengakses API Order Portal menggunakan JWT integration token (HS256) dengan issuer `saleshub`, audience `order-portal`, masa berlaku 60 detik, SlpCode, dan scope yang sesuai.

Kedua backend harus menggunakan `SALESHUB_INTEGRATION_SECRET` yang sama. Token dibuat di backend SalesHub; secret tidak boleh tersedia di frontend.

Contoh payload `POST /api/v1/requests`:

```json
{
  "channel": "saleshub",
  "cardCode": "C003712",
  "items": [
    {
      "itemCode": "73000168",
      "qty": 2,
      "discountApplied": 0
    }
  ],
  "notes": ""
}
```

Kirim integration token melalui header `Authorization: Bearer TOKEN` dengan scope `order:create`.

Channel divalidasi terhadap autentikasi dan digunakan untuk menentukan prefix nomor order, bukan sebagai kolom database.

| Asal | Contoh ID |
|---|---|
| Order Portal | ORD-261224-0001 |
| SalesHub | ORD-SH-261224-0001 |

Field source yang sudah ada tetap membedakan pembuat pesanan (customer atau sales).

### Endpoint utama

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/v1/requests | Daftar, pagination dan statistik order |
| GET | /api/v1/requests/:id | Detail order dan faktur |
| POST | /api/v1/requests | Membuat order atau draft |
| PATCH | /api/v1/requests/:id | Update draft atau status sesuai hak akses |
| POST | /api/v1/requests/:id/sap-link | Penautan dokumen SAP oleh admin |

Saat ini PATCH dan sap-link menggunakan autentikasi portal, bukan integration token.

## 5. DTW Export

Worker backend mengambil order pending yang belum memiliki sapDocEntry, membuat ORDR.csv dan RDR1.csv di folder staging, lalu memindahkannya ke `DTW_DIR/pending/<order-id>`.

Setelah export berhasil, status order berubah menjadi processing. Status tersebut belum berarti Sales Order berhasil dibuat di SAP.

Jalankan worker manual dari source:

```bash
pnpm --dir apps/backend exec tsx src/workers/dtw-export/index.ts
```

Sebelum menjalankan manual pada server production, hentikan instance PM2 yang sudah aktif untuk mencegah export ganda:

```bash
pm2 stop order-portal-dtw
```

Setelah selesai, hentikan worker manual dengan Ctrl+C sebelum menjalankan kembali:

```bash
pm2 restart order-portal-dtw
```

Worker Windows DTW menjalankan run-dtw.bat melalui Task Scheduler setiap satu menit. File CSV diimpor ke SAP dan diverifikasi menggunakan U_PortalRef, yang berisi ID order secara utuh.

## 6. Status dan sinkronisasi SAP

- draft: pesanan belum dikirim.
- pending: pesanan diterima dan menunggu proses export.
- confirmed: status konfirmasi yang masih didukung dalam alur existing.
- processing: sedang diproses, termasuk sesudah export DTW.
- invoiced: faktur telah diterbitkan.
- cancelled: pesanan dibatalkan.

SAP sync job memasukkan data dokumen SAP ke PostgreSQL. Backend merekonsiliasi status melalui SAP Status Poller (default 10 menit) dan pembacaan order. Notifikasi menggunakan Socket.IO.

Statistik badge menggunakan Redis (TTL 30 detik). Setelah perubahan langsung dari sync job, cache dan refresh frontend dapat menyebabkan keterlambatan tampilan badge.

## 7. Deployment production

Deployment repository menggunakan GitHub Actions dan PM2. Pastikan konfigurasi environment dan GitHub Secrets telah diisi sesuai server.

Urutan build manual bila diperlukan:

```bash
pnpm install --frozen-lockfile
pnpm --filter backend exec prisma generate
pnpm --filter @repo/shared build
pnpm --filter backend build
pnpm --filter frontend build
pnpm --filter backend exec prisma migrate deploy
pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save
```

Pastikan path pada ecosystem.config.cjs sesuai lokasi instalasi, environment production sudah tersedia, dan database yang digunakan benar sebelum migration.

| Proses PM2 | Fungsi |
|---|---|
| order-portal-backend | REST API, WebSocket, SAP status poller |
| order-portal-frontend | Frontend |
| order-portal-dtw | Export order ke folder DTW |

## 8. Troubleshooting

```bash
pm2 status
pm2 logs order-portal-backend --lines 100
pm2 logs order-portal-dtw --lines 100
```

- **Order tidak muncul di SAP:** cek folder pending/processing DTW, log Windows scheduler, dan U_PortalRef.
- **Order SalesHub mendapat 401/403:** cek shared secret, token expiry, scope, SlpCode dan channel.
- **Badge terlambat:** cek TTL Redis, invalidasi cache, dan revalidasi SWR.
- **Import tidak pasti:** jangan mengulang export/import sebelum memverifikasi keberadaan Sales Order di SAP.
- **Nomor order duplikat:** periksa concurrent creation; generator sequence saat ini belum atomik.

Repository: https://github.com/it11-support/order-portal
