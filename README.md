# Sistem Monitoring Mesin & Produksi (OEE)

Aplikasi web untuk memantau status operasional mesin, pencatatan produksi, target produksi, downtime, serta perhitungan **OEE (Overall Equipment Effectiveness)** secara terintegrasi.

## Tech Stack

- **Backend:** Node.js, Express, Prisma ORM, MySQL, JWT, Zod
- **Frontend:** React, Vite, Tailwind CSS, Recharts, Lucide Icons, XLSX

---

## Prasyarat

Pastikan perangkat sudah terpasang:
- **Node.js** (disarankan v18+ / v20+) dan **npm**
- **MySQL** (berjalan di port `3306`, misalnya via XAMPP, Laragon, atau service MySQL lokal)

---

## Cara Instalasi

### 1. Clone Repository
```bash
git clone <url-repository-github>
cd Monitoring-Mesin
```

### 2. Install Dependencies (Backend & Frontend)
```bash
# Install dependencies backend
cd backend
npm install

# Install dependencies frontend
cd ../frontend
npm install
cd ..
```

### 3. Konfigurasi Environment (`.env`)

**Backend (`backend/.env`):**
Salin dari contoh `backend/.env.example` lalu sesuaikan kredensial MySQL Anda:
```bash
cp backend/.env.example backend/.env
```
Isi penting di `backend/.env`:
```env
PORT=5000
NODE_ENV=development

DB_CONNECTION=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=production_monitoring
DB_USER=root
DB_PASSWORD=password_mysql_anda

DATABASE_URL="${DB_CONNECTION}://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}"

JWT_SECRET=ganti_dengan_secret_key_aman
JWT_EXPIRES_IN=1d
FRONTEND_URL=http://localhost:3000
```

**Frontend (`frontend/.env`):**
Salin dari contoh `frontend/.env.example`:
```bash
cp frontend/.env.example frontend/.env
```
Default `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Setup Database & Seeder
Pastikan service **MySQL** sudah menyala dan database `production_monitoring` sudah dibuat (atau Prisma akan membuatnya saat push), lalu jalankan:
```bash
cd backend
npx prisma generate
npx prisma db push
npm run prisma:seed
cd ..
```

---

## Cara Menjalankan Aplikasi

Dari folder root (`Monitoring-Mesin/`), jalankan satu perintah berikut untuk menyalakan **Backend** dan **Frontend** secara bersamaan:

```bash
npm run dev
```

- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:5000/api`
- Tekan `Ctrl + C` untuk menghentikan keduanya sekaligus.

---

## Build & Testing

Dari folder root (`Monitoring-Mesin/`):

```bash
# Build produksi frontend (output: frontend/dist/)
npm run build

# Menjalankan automated test backend (Jest + Supertest)
npm test
```

---

## Akun Demo (Hasil Seeder)

Semua akun di bawah menggunakan kata sandi: **`password123`**

| Role | Username | Email | Hak Akses Utama |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin` | `admin@pms.local` | Akses penuh (Master Data, User, Target, Verifikasi, Laporan, Log) |
| **SUPERVISOR** | `supervisor` | `supervisor@pms.local` | Verifikasi produksi, target produksi, kelola mesin, laporan, log |
| **OPERATOR** | `operator` | `operator@pms.local` | Input hasil produksi & lapor/selesaikan downtime mesin |
| **MANAGER** | `manager` | `manager@pms.local` | Monitoring dashboard, OEE, dan laporan |

---

## Struktur Proyek

```text
Monitoring-Mesin/
├── backend/            # REST API Express + Prisma + MySQL
│   ├── prisma/         # Schema database & seeder
│   ├── src/            # Controllers, routes, services, validators, middleware
│   └── tests/          # Unit & integration tests
├── frontend/           # Aplikasi React + Vite + Tailwind CSS
│   └── src/            # Pages, components, hooks, services, utils
├── dev.js              # Script runner bersamaan untuk backend & frontend
└── package.json        # Root scripts (dev, build, test)
```
