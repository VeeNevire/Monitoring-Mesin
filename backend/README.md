# Production Monitoring System - Backend

REST API Backend untuk aplikasi **Production Monitoring System**, yaitu sistem monitoring dan pengelolaan aktivitas produksi pabrik berbasis web.

Backend ini dibangun menggunakan **Node.js** dan **Express.js** dengan **MySQL** sebagai database serta **Prisma ORM** untuk pengelolaan data.

---

## 1. Deskripsi Project

Production Monitoring System merupakan aplikasi yang membantu perusahaan manufaktur dalam memantau aktivitas produksi, mengelola mesin, mencatat hasil produksi, memonitor downtime, dan mengevaluasi efektivitas mesin menggunakan metode **OEE (Overall Equipment Effectiveness)**.

Sistem menggunakan metode input manual, di mana operator memasukkan data hasil produksi dan kondisi mesin melalui aplikasi web. Data tersebut kemudian diproses oleh backend untuk menghasilkan informasi monitoring real-time dan laporan produksi.

---

## 2. Teknologi yang Digunakan

| Teknologi | Versi | Kegunaan |
|---|---|---|
| **Node.js** | v24+ / v20 LTS | JavaScript Runtime |
| **Express.js** | ^4.21.2 | Backend Web Framework |
| **MySQL** | v8.0+ / MariaDB 10.5+ | Relational Database Management System |
| **Prisma ORM** | ^5.22.0 | Next-generation Node.js & TypeScript ORM |
| **JWT (jsonwebtoken)** | ^9.0.2 | Authentication & Stateless Session |
| **Bcrypt (bcryptjs)** | ^2.4.3 | Secure Password Hashing |
| **Zod** | ^3.24.1 | Schema Declaration & Request Validation |
| **Helmet** | ^8.0.0 | HTTP Security Headers |
| **CORS** | ^2.8.5 | Cross-Origin Resource Sharing |
| **Morgan** | ^1.10.0 | HTTP Request Logging |
| **Dotenv** | ^16.4.7 | Environment Configuration Management |
| **Jest & Supertest** | ^29.7.0 / ^7.0.0 | Automated Unit & Integration Testing |

---

## 3. Fitur Utama

### 🔐 Authentication & Authorization
- Login pengguna menggunakan Username / Email dan Password.
- Autentikasi stateless menggunakan JSON Web Token (JWT).
- Hashing password menggunakan `bcryptjs` (salt rounds: 10).
- Role-based access control (RBAC): Admin, Supervisor, Operator, Manager.
- Perlindungan endpoint melalui middleware autentikasi dan otorisasi.

### 🏭 Master Data Management
- **Pengguna (`users`)**: Manajemen akun dan hak akses pengguna.
- **Lini Produksi (`production_lines`)**: Pengelompokan lini/area kerja pabrik.
- **Mesin (`mesin`)**: Kode mesin, status operasional (RUNNING, IDLE, DOWNTIME, MAINTENANCE), kapasitas per jam.
- **Produk (`products`)**: Data produk, SKU, dan ideal cycle time (detik/unit).
- **Shift (`shifts`)**: Jadwal kerja shift (Shift 1, 2, 3) beserta durasi rencana (menit).
- **Kategori Downtime (`downtime_reasons`)**: Kategori breakdown, mold change, material shortage, maintenance, dll.

### 📊 Production Management
- Pencatatan hasil produksi oleh operator per mesin, shift, dan tanggal.
- Pencatatan jumlah produk bagus (*good quantity*) dan produk cacat (*reject quantity*).
- Validasi otomatis: `total_quantity = good_quantity + reject_quantity`.
- Monitoring pencapaian target produksi secara real-time.
- Verifikasi hasil produksi oleh Supervisor.
- Audit perlindungan integritas: Catatan produksi yang sudah diverifikasi tidak dapat diubah/dihapus oleh operator tanpa wewenang dan audit trail.

### ⏱️ Downtime Management
- Pencatatan mesin berhenti secara real-time oleh operator.
- Perubahan otomatis status mesin menjadi `DOWNTIME` ketika kejadian dilaporkan.
- Notifikasi alert otomatis ke seluruh sistem saat mesin mengalami downtime terbuka (*open*).
- Fitur penyelesaian downtime (*resolve downtime*): mencatat waktu selesai, deskripsi tindakan perbaikan, otomatis menghitung durasi (menit), dan mengembalikan status mesin ke `RUNNING`.

### 📈 OEE (Overall Equipment Effectiveness) Calculation
Menghitung efektivitas mesin secara otomatis di backend dengan rumus standar industri:

1. **Availability**:
   $$\text{Availability} = \frac{\text{Operating Time}}{\text{Planned Production Time}} \times 100$$
2. **Performance**:
   $$\text{Performance} = \frac{\text{Ideal Cycle Time} \times \text{Total Production}}{\text{Operating Time}} \times 100$$
3. **Quality**:
   $$\text{Quality} = \frac{\text{Good Quantity}}{\text{Total Quantity}} \times 100$$
4. **OEE**:
   $$\text{OEE} = \frac{\text{Availability} \times \text{Performance} \times \text{Quality}}{10000}$$

*Catatan: Nilai OEE diklasifikasikan secara otomatis ke dalam standar: World Class (>=85%), Good (>=70%), Acceptable (>=50%), atau Poor (<50%).*

### 📋 Dashboard & Reporting
- **Dashboard Overview**:
  - Status mesin real-time (jumlah RUNNING, IDLE, DOWNTIME, MAINTENANCE).
  - Ringkasan produksi hari ini (Target vs Aktual, Total Good, Reject, % Pencapaian).
  - Statistik downtime hari ini (total kejadian & total durasi menit).
  - Nilai estimasi OEE harian.
  - Daftar downtime aktif yang belum terselesaikan.
- **Laporan Produksi**: Filter berdasarkan rentang tanggal, mesin, lini produksi, dan shift.
- **Laporan Downtime**: Analisis Pareto kategori downtime, total durasi, dan rata-rata MTTR.
- **Laporan OEE**: Analisis per mesin dan rata-rata keseluruhan (fleet average).

### 🔔 Notification & Activity Logs
- Notifikasi otomatis saat target produksi tercapai (*Target Achieved*).
- Notifikasi alert saat terjadi downtime mesin.
- Pencatatan audit trail (Activity Log) setiap aksi kritis (LOGIN, CREATE, UPDATE, DELETE, VERIFY, RESOLVE) lengkap dengan User ID, detail perubahan, dan IP Address.

---

## 4. Struktur Folder Project

```text
backend/
├── src/
│   ├── config/
│   │   └── database.js               # Inisialisasi Prisma Client & koneksi database
│   │
│   ├── models/                       # Active Model wrappers untuk Prisma
│   │   ├── User.js
│   │   ├── ProductionLine.js
│   │   ├── Mesin.js
│   │   ├── Product.js
│   │   ├── Shift.js
│   │   ├── TargetProduksi.js
│   │   ├── ProduksiLog.js
│   │   ├── DowntimeLog.js
│   │   ├── DowntimeReason.js
│   │   ├── MaintenanceLog.js
│   │   ├── Notification.js
│   │   └── ActivityLog.js
│   │
│   ├── controllers/                  # Request & Response handling
│   │   ├── authController.js
│   │   ├── mesinController.js
│   │   ├── produksiController.js
│   │   ├── downtimeController.js
│   │   ├── targetController.js
│   │   ├── laporanController.js
│   │   ├── dashboardController.js
│   │   └── masterController.js
│   │
│   ├── routes/                       # Express router definitions
│   │   ├── authRoutes.js
│   │   ├── mesinRoutes.js
│   │   ├── produksiRoutes.js
│   │   ├── downtimeRoutes.js
│   │   ├── targetRoutes.js
│   │   ├── laporanRoutes.js
│   │   ├── dashboardRoutes.js
│   │   └── masterRoutes.js
│   │
│   ├── services/                     # Business logic & calculations
│   │   ├── oeeCalculator.js          # Perhitungan Availability, Performance, Quality, OEE
│   │   ├── productionService.js      # Logika transaksi produksi & validasi verifikasi
│   │   ├── downtimeService.js        # Logika siklus hidup downtime & update status mesin
│   │   ├── reportService.js          # Agregasi data laporan & ringkasan dashboard
│   │   ├── notificationService.js    # Pengelolaan notifikasi & achievement target
│   │   └── activityLogService.js     # Audit trail logging
│   │
│   ├── middleware/                   # Express middlewares
│   │   ├── authMiddleware.js         # Verifikasi JWT token & status user
│   │   ├── roleMiddleware.js         # Otorisasi role pengguna (RBAC)
│   │   ├── errorMiddleware.js        # Global error handler (Prisma, Zod, Syntax)
│   │   └── validateMiddleware.js     # Zod schema request validator
│   │
│   ├── validators/                   # Zod validation schemas
│   │   ├── authValidator.js
│   │   ├── mesinValidator.js
│   │   ├── produksiValidator.js
│   │   ├── downtimeValidator.js
│   │   └── targetValidator.js
│   │
│   ├── utils/
│   │   └── response.js               # Format standar respons API (Success & Error)
│   │
│   └── app.js                        # Konfigurasi Express app, middleware, & routes
│
├── prisma/
│   ├── schema.prisma                 # Skema model & relasi database MySQL
│   ├── migrations/                   # Riwayat migrasi database Prisma
│   └── seeders/
│       └── seed.js                   # Seeder master data, akun default, & data sampel
│
├── tests/                            # Automated test suite (Jest & Supertest)
│   ├── api.test.js
│   ├── oeeCalculator.test.js
│   ├── validators.test.js
│   ├── middleware.test.js
│   └── services.test.js
│
├── .env                              # Environment variables lokal
├── .env.example                      # Template environment variables
├── .gitignore
├── package.json
├── package-lock.json
├── server.js                         # Entry point HTTP server & graceful shutdown
└── README.md
```

---

## 5. User Roles & Hak Akses

| Role | Permissions & Deskripsi |
|---|---|
| **Admin** | Mengelola seluruh master data (User, Mesin, Lini, Produk, Shift, Reason), target produksi, serta seluruh konfigurasi sistem. |
| **Operator** | Input hasil produksi harian, mencatat mesin berhenti (downtime), dan menyelesaikan perbaikan downtime. |
| **Supervisor** | Memantau aktivitas operasional, memverifikasi data produksi operator, menetapkan target produksi, mengevaluasi downtime, dan mengakses laporan. |
| **Manager** | Mengakses dashboard monitoring real-time, laporan produksi, statistik downtime, dan analisis OEE. |

---

## 6. Daftar API Endpoints

Base URL:
```text
http://localhost:5000/api
```

### 1. Health Check
| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| GET | `/api/health` | Public | All | Cek status kesehatan server API |

### 2. Authentication
| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| POST | `/api/auth/login` | Public | All | Login dengan username/email & password |
| GET | `/api/auth/me` | Bearer | All | Mengambil profil user yang sedang login |
| POST | `/api/auth/logout` | Bearer | All | Logout pengguna & catat activity log |

### 3. Mesin (Machines)
| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| GET | `/api/mesin` | Bearer | All | Daftar mesin (filter: lineId, status, search, page) |
| GET | `/api/mesin/:id` | Bearer | All | Detail mesin beserta line & downtime aktif |
| POST | `/api/mesin` | Bearer | Admin | Tambah mesin baru |
| PUT | `/api/mesin/:id` | Bearer | Admin, Supervisor | Update data mesin |
| DELETE | `/api/mesin/:id` | Bearer | Admin | Hapus mesin |

### 4. Produksi (Production Management)
| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| GET | `/api/produksi` | Bearer | All | Daftar produksi (filter: mesin, shift, status, tanggal) |
| GET | `/api/produksi/:id` | Bearer | All | Detail catatan produksi |
| POST | `/api/produksi` | Bearer | Operator, Admin, Spv | Input catatan produksi baru |
| PUT | `/api/produksi/:id` | Bearer | Operator*, Spv, Admin | Update catatan produksi (*hanya jika belum verified) |
| DELETE | `/api/produksi/:id` | Bearer | Spv, Admin | Hapus catatan produksi |
| POST | `/api/produksi/:id/verify`| Bearer | Supervisor, Admin | Verifikasi status produksi (VERIFIED / REJECTED) |

### 5. Downtime Management
| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| GET | `/api/downtime` | Bearer | All | Daftar riwayat downtime mesin |
| GET | `/api/downtime/:id` | Bearer | All | Detail kejadian downtime |
| POST | `/api/downtime` | Bearer | Operator, Admin, Spv | Catat mesin berhenti (set status mesin: DOWNTIME) |
| PUT | `/api/downtime/:id/resolve` | Bearer | Operator, Spv, Admin | Selesaikan downtime & hitung durasi otomatis |
| DELETE | `/api/downtime/:id` | Bearer | Supervisor, Admin | Hapus data downtime |

### 6. Target Produksi
| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| GET | `/api/targets` | Bearer | All | Daftar target produksi (filter: mesin, shift, tanggal) |
| POST | `/api/targets` | Bearer | Supervisor, Admin | Tambah target produksi |
| PUT | `/api/targets/:id` | Bearer | Supervisor, Admin | Update target produksi |
| DELETE | `/api/targets/:id` | Bearer | Supervisor, Admin | Hapus target produksi |

### 7. Dashboard & Reporting
| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| GET | `/api/dashboard` | Bearer | All | Ringkasan dashboard monitoring operasional hari ini |
| GET | `/api/reports/production`| Bearer | Spv, Manager, Admin | Laporan komprehensif produksi |
| GET | `/api/reports/downtime` | Bearer | Spv, Manager, Admin | Laporan analisis downtime & breakdown kategori |
| GET | `/api/reports/oee` | Bearer | Spv, Manager, Admin | Laporan kalkulasi OEE per mesin & fleet average |

### 8. Master Data, Notifikasi & Audit Logs
| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| GET | `/api/users` | Bearer | Admin | Daftar seluruh pengguna sistem |
| POST | `/api/users` | Bearer | Admin | Tambah pengguna baru |
| GET | `/api/production-lines` | Bearer | All | Daftar lini produksi |
| POST | `/api/production-lines` | Bearer | Admin | Tambah lini produksi baru |
| GET | `/api/products` | Bearer | All | Daftar produk & cycle time |
| POST | `/api/products` | Bearer | Admin | Tambah produk baru |
| GET | `/api/shifts` | Bearer | All | Daftar jadwal shift kerja |
| POST | `/api/shifts` | Bearer | Admin | Tambah shift baru |
| GET | `/api/downtime-reasons` | Bearer | All | Daftar kategori penyebab downtime |
| POST | `/api/downtime-reasons` | Bearer | Admin | Tambah penyebab downtime baru |
| GET | `/api/notifications` | Bearer | All | Notifikasi akun pengguna |
| PUT | `/api/notifications/:id/read` | Bearer | All | Tandai notifikasi telah dibaca |
| GET | `/api/activity-logs` | Bearer | Supervisor, Admin | Riwayat audit log aktivitas sistem |

---

## 7. Format Respons API

### Format Sukses (`successResponse`)
```json
{
  "success": true,
  "message": "Production record created successfully",
  "data": {
    "id": 1,
    "mesin_id": 1,
    "product_id": 2,
    "shift_id": 1,
    "total_quantity": 1000,
    "good_quantity": 980,
    "reject_quantity": 20,
    "status": "PENDING"
  },
  "pagination": {
    "total": 50,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

### Format Error (`errorResponse`)
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "total_quantity",
      "message": "total_quantity must equal the sum of good_quantity and reject_quantity"
    }
  ]
}
```

---

## 8. Panduan Instalasi & Menjalankan Server

### 1. Prasyarat
- **Node.js** (v18 atau lebih baru)
- **MySQL** (v8.0 atau lebih baru) / MariaDB
- **npm** (v9 atau lebih baru)

### 2. Clone Repository & Install Dependencies
```bash
git clone <repository-url>
cd backend-joki-machine
npm install
```

### 3. Konfigurasi Environment (`.env`)
Salin file `.env.example` ke `.env`:
```bash
cp .env.example .env
```
Sesuaikan kredensial database MySQL Anda pada file `.env`:
```env
PORT=5000
NODE_ENV=development

# Konfigurasi Database MySQL (Terpisah)
DB_CONNECTION=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=production_monitoring
DB_USER=root
DB_PASSWORD=password

# Prisma Connection URL (Otomatis merakit variabel di atas)
DATABASE_URL="${DB_CONNECTION}://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}"

JWT_SECRET=super_secret_jwt_key_production_monitoring_2026
JWT_EXPIRES_IN=1d

FRONTEND_URL=http://localhost:3000
```

### 4. Migrasi & Seeder Database Prisma
Generate Prisma Client:
```bash
npm run prisma:generate
```

Jalankan migrasi database MySQL:
```bash
npm run prisma:migrate
```

Jalankan database seeder untuk membuat akun default dan master data awal:
```bash
npm run prisma:seed
```

> **Akun Default dari Seeder:**
> - **Admin**: username `admin` | password `password123`
> - **Supervisor**: username `supervisor` | password `password123`
> - **Operator**: username `operator` | password `password123`
> - **Manager**: username `manager` | password `password123`

### 5. Menjalankan Server
Mode Development (menggunakan Nodemon auto-reload):
```bash
npm run dev
```

Mode Production:
```bash
npm start
```

Membuka Prisma Studio (Web GUI Database):
```bash
npm run prisma:studio
```

### 6. Menjalankan Automated Tests
```bash
npm test
```

### 7. Pengujian Menggunakan Postman (YAML & Collection)
Telah disediakan file spesifikasi API dan collection siap pakai untuk Postman di root project:

1. **`postman-api.yml` (OpenAPI 3.0 YAML)**:
   - Berisi spesifikasi seluruh endpoint, query parameters, dan request body dengan input realistis.
   - Cara import: Buka Postman -> Klik tombol **Import** -> Pilih file [`postman-api.yml`](file:///home/maul/projects/webdev/laravel-projects/joki/backend-joki-machine/postman-api.yml). Postman akan otomatis membuat API Collection beserta seluruh folder dan input contohnya.
2. **`postman_collection.json` & `postman_environment.json` (Native Postman v2.1)**:
   - Dilengkapi script otomatis: saat Anda menjalankan request `POST /auth/login`, token JWT akan otomatis disimpan ke variable `{{token}}` sehingga seluruh endpoint lainnya langsung terautentikasi tanpa copy-paste manual.
   - Cara import: Klik **Import** -> pilih [`postman_collection.json`](file:///home/maul/projects/webdev/laravel-projects/joki/backend-joki-machine/postman_collection.json) dan [`postman_environment.json`](file:///home/maul/projects/webdev/laravel-projects/joki/backend-joki-machine/postman_environment.json).

---

## 9. Lisensi
Project ini dikembangkan untuk kebutuhan operasional monitoring produksi pabrik dan evaluasi kinerja manufaktur.
