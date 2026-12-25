# Nusantara Digital Twin 2045

Kembaran digital Indonesia berbasis Artificial Intelligence untuk simulasi kebijakan dan pembangunan nasional.

Website ini menampilkan kondisi suatu wilayah di atas peta digital, lalu memberi perencana kebijakan alat untuk menguji rencana (what-if simulation) dan melihat prediksi dampaknya sebelum rencana itu dijalankan di lapangan.

## Latar belakang singkat

Pembangunan di Indonesia masih banyak bergantung pada data historis dan simulasi terbatas. Proyek ini mengusulkan satu lingkungan simulasi yang menggabungkan data sensor IoT, citra satelit, GIS, transportasi, lingkungan, dan demografi. Perencana memasukkan skenario, sistem menghitung dampaknya, dan hasilnya menjadi bahan pertimbangan kebijakan.

## Ruang lingkup versi pertama (MVP)

Satu kembaran digital nasional membutuhkan data dan komputasi yang jauh di luar kemampuan proyek mahasiswa atau tim kecil. MVP memakai batas berikut:

- Satu kota atau kabupaten percontohan, bukan seluruh Indonesia.
- Data berasal dari sumber terbuka dan data contoh (dummy) yang kamu siapkan sendiri.
- Simulasi memakai model sederhana (berbasis aturan dan regresi) di tahap awal. Model AI yang lebih kompleks masuk tahap berikutnya.
- Sensor IoT diwakili oleh data contoh yang masuk lewat API.

Setelah MVP berjalan, kamu menambah wilayah, sumber data, dan model secara bertahap.

## Fitur (berdasarkan use case)

| Kode | Use case | Aktor |
|---|---|---|
| UC-01 | Lihat peta kondisi wilayah | Pimpinan, Perencana |
| UC-02 | Masukkan skenario kebijakan | Perencana |
| UC-03 | Jalankan simulasi what-if | Perencana |
| UC-04 | Lihat prediksi dampak | Pimpinan, Perencana |
| UC-05 | Unduh laporan | Perencana |
| UC-06 | Bandingkan skenario | Perencana |
| UC-07 | Perbarui data wilayah | Sumber data eksternal, Admin |
| UC-08 | Kelola model dan pengguna | Admin |

UC-03 memanggil UC-02 (include). UC-05 menjadi tambahan opsional dari UC-04 (extend).

## Rekomendasi teknologi

### Bahasa: TypeScript

TypeScript cocok untuk proyek ini karena tiga alasan:

1. Data proyek berbentuk kompleks (wilayah, lapisan peta, skenario, hasil simulasi). Tipe data membuat kesalahan ketahuan saat kamu menulis kode, sebelum website berjalan.
2. Satu bahasa dipakai di tampilan dan server, jadi kamu menulis tipe data sekali dan memakainya di dua tempat.
3. Ekosistem peta dan visualisasi di JavaScript sudah matang (MapLibre, deck.gl, Recharts).

Pengecualian: mesin simulasi AI. Pustaka AI dan sains data paling lengkap ada di Python. Rencanakan dua bagian:

- Website dan API utama: TypeScript.
- Mesin simulasi: awalnya TypeScript untuk model sederhana. Saat model berkembang, pindahkan ke layanan Python (FastAPI) yang dipanggil oleh API utama.

### Tumpukan teknologi

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Kerangka web | Next.js (App Router) + TypeScript | Tampilan dan API dalam satu proyek, mudah di-deploy |
| Gaya tampilan | Tailwind CSS | Cepat membuat antarmuka yang rapi |
| Peta | MapLibre GL JS | Gratis dan sumber terbuka, tidak butuh kunci berbayar |
| Visualisasi data peta | deck.gl | Cocok untuk lapisan data besar di atas peta |
| Grafik | Recharts | Grafik perbandingan skenario dan tren |
| ORM | Prisma | Skema database terhubung langsung ke tipe TypeScript |
| Autentikasi | Auth.js | Login dan peran pengguna (Perencana, Pimpinan, Admin) |
| Validasi | Zod | Memeriksa parameter skenario di UC-02 |
| Laporan | react-pdf atau Puppeteer | Membuat PDF untuk UC-05 |
| Mesin simulasi (tahap lanjut) | Python + FastAPI | Pustaka AI dan sains data |
| Pengujian | Vitest + Playwright | Uji unit dan uji alur pengguna |

### Database: perlu

Website ini menyimpan akun pengguna, skenario, hasil simulasi, dan data wilayah. Semua itu harus bertahan setelah halaman ditutup, jadi database wajib ada. Pilihan yang disarankan:

**PostgreSQL dengan ekstensi PostGIS.**

- PostGIS menyimpan dan menanyakan data geografis (titik, garis, poligon wilayah) langsung di database. Contohnya: "temukan semua kecamatan yang dilewati jalan baru ini".
- PostgreSQL menyimpan data relasional (pengguna, skenario, laporan) dan data JSON (parameter skenario yang bentuknya berbeda-beda).
- Penyedia PostgreSQL terkelola seperti Supabase atau Neon menyediakan paket gratis untuk tahap pengembangan. Periksa dukungan PostGIS di paket yang kamu pilih.

Tambahan opsional, saat data sensor mulai besar:

- TimescaleDB untuk data deret waktu dari sensor.
- Redis untuk menyimpan antrean pekerjaan simulasi dan hasil sementara.
- Penyimpanan objek (S3 atau sejenisnya) untuk citra satelit dan berkas PDF laporan. Simpan hanya alamat berkasnya di database.

## Arsitektur

```
Pengguna (Perencana, Pimpinan, Admin)
        |
        v
  Next.js (tampilan + API)  <---->  PostgreSQL + PostGIS
        |
        +--> Antrean simulasi --> Mesin simulasi (TypeScript, lalu Python)
        |
        +--> Penyimpanan berkas (laporan PDF, citra)

Sumber data eksternal (IoT, satelit, GIS) --> API ingest --> Pembersihan --> PostgreSQL
```

Simulasi yang butuh waktu lama berjalan di belakang layar. Pengguna menekan "Jalankan simulasi", melihat status "berjalan", lalu hasil muncul saat selesai.

## Rancangan database

| Tabel | Isi | Terkait use case |
|---|---|---|
| `users` | Akun, email, peran (`planner`, `leader`, `admin`) | UC-08 |
| `regions` | Wilayah beserta batas poligon (PostGIS) | UC-01 |
| `data_layers` | Daftar lapisan peta (penduduk, lalu lintas, risiko banjir) | UC-01 |
| `sensor_readings` | Pembacaan sensor: waktu, lokasi, jenis, nilai | UC-07 |
| `model_versions` | Versi model, parameter, status | UC-08 |
| `scenarios` | Skenario kebijakan: wilayah, jenis, parameter (JSON), pembuat | UC-02 |
| `simulation_runs` | Satu kali eksekusi simulasi: status, waktu mulai dan selesai | UC-03 |
| `simulation_results` | Hasil: kemacetan, lahan, lingkungan, energi, risiko | UC-04, UC-06 |
| `reports` | Alamat berkas PDF dan skenario yang dilaporkan | UC-05 |
| `audit_logs` | Catatan tindakan pengguna dan kegagalan impor data | UC-07, UC-08 |

Contoh potongan skema Prisma:

```prisma
model Scenario {
  id         String   @id @default(cuid())
  name       String
  regionId   String
  type       String
  parameters Json
  createdBy  String
  createdAt  DateTime @default(now())
  runs       SimulationRun[]
}

model SimulationRun {
  id         String   @id @default(cuid())
  scenarioId String
  modelId    String
  status     String   @default("queued")
  startedAt  DateTime?
  finishedAt DateTime?
  scenario   Scenario @relation(fields: [scenarioId], references: [id])
  results    SimulationResult[]
}
```

## Contoh endpoint API

| Metode | Alamat | Fungsi | Use case |
|---|---|---|---|
| GET | `/api/regions` | Daftar wilayah | UC-01 |
| GET | `/api/regions/:id/layers/:layer` | Data satu lapisan peta | UC-01 |
| POST | `/api/scenarios` | Simpan skenario baru | UC-02 |
| POST | `/api/scenarios/:id/run` | Mulai simulasi | UC-03 |
| GET | `/api/runs/:id` | Status dan hasil simulasi | UC-04 |
| GET | `/api/runs/:id/report` | Unduh laporan PDF | UC-05 |
| GET | `/api/compare?runs=a,b` | Bandingkan beberapa hasil | UC-06 |
| POST | `/api/ingest` | Terima data dari sumber eksternal | UC-07 |
| GET/POST | `/api/admin/models`, `/api/admin/users` | Kelola model dan pengguna | UC-08 |

## Struktur folder

```
nusantara-digital-twin/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── app/                 # halaman dan API (Next.js)
│   │   ├── (dashboard)/
│   │   │   ├── peta/        # UC-01
│   │   │   ├── skenario/    # UC-02, UC-03
│   │   │   ├── hasil/       # UC-04, UC-06
│   │   │   └── laporan/     # UC-05
│   │   ├── admin/           # UC-08
│   │   └── api/
│   ├── components/          # komponen peta, grafik, formulir
│   ├── lib/
│   │   ├── db.ts            # koneksi Prisma
│   │   ├── simulation/      # model dan mesin simulasi
│   │   ├── ingest/          # validasi dan pembersihan data
│   │   └── validators/      # skema Zod
│   └── types/
├── simulation-service/      # tahap lanjut: layanan Python (FastAPI)
├── data/                    # data contoh untuk pengembangan
├── docs/                    # diagram: IPO, DFD, use case, activity
└── README.md
```

## Sumber data yang bisa kamu pakai

Periksa ketersediaan, format, dan lisensi setiap sumber sebelum memakainya.

- Batas wilayah dan statistik: Badan Pusat Statistik (BPS), Badan Informasi Geospasial (BIG)
- Iklim dan cuaca: BMKG
- Risiko bencana: BNPB (InaRISK)
- Peta jalan dan bangunan: OpenStreetMap
- Citra satelit: Sentinel (Copernicus), Landsat
- Sensor IoT: data contoh buatan sendiri untuk MVP

## Cara menjalankan (setelah proyek dibuat)

Prasyarat: Node.js 20 atau lebih baru, pnpm, PostgreSQL dengan PostGIS.

```bash
git clone <url-repositori>
cd nusantara-digital-twin
pnpm install
cp .env.example .env
pnpm prisma migrate dev
pnpm prisma db seed
pnpm dev
```

Isi `.env`:

```
DATABASE_URL="postgresql://user:password@localhost:5432/nusantara_dt"
AUTH_SECRET="isi-dengan-string-acak"
SIMULATION_SERVICE_URL="http://localhost:8000"
```

## Tahapan pengembangan

1. Fondasi: proyek Next.js, database, login dengan tiga peran.
2. Peta: tampilkan satu wilayah dan dua sampai tiga lapisan data (UC-01).
3. Skenario: formulir, validasi, dan penyimpanan (UC-02).
4. Simulasi: model sederhana untuk satu jenis kebijakan, misalnya jalan baru, beserta tampilan hasil (UC-03, UC-04).
5. Perbandingan dan laporan (UC-05, UC-06).
6. Impor data dan panel Admin (UC-07, UC-08).
7. Model AI yang lebih kompleks, layanan Python, dan penambahan wilayah.

## Dokumentasi perancangan

Folder `docs/` berisi diagram yang mendasari kode ini: IPO, flowchart, DFD Level 0 dan 1, use case, dan activity diagram. Setiap use case di README ini mengikuti kode yang sama dengan diagramnya.

## Keterbatasan

- Hasil simulasi di MVP berasal dari model sederhana dan data contoh. Hasil itu belum layak menjadi dasar keputusan kebijakan nyata.
- Ketepatan prediksi bergantung pada kualitas dan kebaruan data. Setiap hasil harus menampilkan waktu pembaruan data yang dipakai.

## Integrasi data NASA (eksperimen)

Halaman `/peta` sudah memiliki tiga jalur data NASA Earthdata yang semuanya memakai endpoint publik—**tidak perlu API key**:

| Layanan | Route di aplikasi | Fungsi di peta |
|---|---|---|
| NASA GIBS (WMTS, MODIS Terra True Color) | `/api/nasa/imagery-date` | Tombol **Citra Satelit MODIS** mengganti basemap peta ke citra satelit harian. Route mencari tanggal terbaru yang benar-benar memiliki tile, karena data satelit biasanya tertunda beberapa hari. |
| NASA POWER (daily point) | `/api/nasa/climate?lat=...&lng=...&days=7` | Kartu **NASA POWER · Iklim 7 hari** di panel inspektor menampilkan suhu rata-rata dan curah hujan harian di sekitar titik pusat wilayah. |
| NASA EONET v3 | `/api/nasa/events?lat=...&lng=...&radius=350` | Tombol **Peristiwa EONET** menampilkan peristiwa alam terbuka (gunung api, kebakaran, badai) dalam radius tertentu sebagai penanda di peta. |

Semua permintaan ke NASA dilakukan dari route API di server Next.js, bukan langsung dari browser. Ini menghindari masalah CORS, memungkinkan cache (`next: { revalidate }`), dan menjaga agar kredensial—jika nanti diperlukan untuk data Earthdata yang lebih besar—tetap berada di server.

Bila ingin menambah sumber NASA lain yang memerlukan login (Earthdata Login), simpan token di variabel lingkungan server (mis. `NASA_EARTHDATA_TOKEN`) dan baca hanya di dalam `src/app/api/nasa/**`. Jangan pernah menaruh token di komponen client.

Batas poligon wilayah kini disimpan terpusat di `src/lib/geo/boundaries.ts`. Batas tersebut sengaja dibuat tidak beraturan agar peta tidak terlihat seperti kumpulan kotak. Jalankan `pnpm tsx prisma/update-boundaries.ts` untuk menyalin batas baru ke database yang sudah ada tanpa menghapus akun atau skenario.

## Lisensi

Tentukan lisensi sesuai kebutuhan tim (misalnya MIT untuk kode, CC BY untuk dokumentasi).
