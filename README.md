# Cacing Pencernaan: Kota Petualangan + Arena Rebutan Apel

Game pembelajaran multiplayer 3D **IPA SMP Kelas VIII** (Bab Makanan, Nutrisi, dan Sistem Pencernaan) bergaya voxel (Minecraft-inspired) siap deploy ke **Vercel** + **Firebase Realtime Database**.

Disusun dengan materi & 42 soal resmi dari buku IPA SMP Kelas VIII Kemendikbudristek (Edisi Revisi 2024 & Edisi 2021).

---

## Fitur Utama

1. **Mode Demo Lokal Otomatis (tanpa Firebase)**
   - Jika variabel `VITE_FIREBASE_*` kosong, aplikasi otomatis berjalan menggunakan `localStorage` + `BroadcastChannel` dengan badge `MODE DEMO LOKAL`.
   - Buka **2 atau lebih tab browser** untuk langsung menguji multiplayer (misal: Tab 1 = Guru, Tab 2 = Siswa Andi, Tab 3 = Siswa Siti).
2. **Mode 1 — Kota Nutrisi 3D (Voxel)**
   - 9 bangunan wajib: Balai Informasi, Pasar Nutrisi, Warung Sarapan, Dapur Isi Piringku, Minimarket Label Gizi, Museum Tubuh Manusia, Puskesmas Kota, Lab Rakit Pencernaan, dan **GEDUNG ULAR** (fasad layar hijau pixel generik + cacing raksasa di atap).
   - 8 misi interaktif lengkap dengan Stempel **Paspor Belajar**, XP, gelar kosmetik, dan ganti skin avatar.
   - Aman untuk anak: **tidak ada chat bebas**, hanya 5 emote preset (jeda 2 detik).
3. **Mode 2 — Gedung Ular & Arena Rebutan Apel**
   - Overlay wajib mode **landscape** saat masuk gedung + ruang tunggu 3D (lobby) dengan layar besar realtime & fakta sains berganti tiap 10 detik.
   - Rumus apel tepat: **`N - 2`** untuk `N >= 3` pemain, dan **`1` apel** untuk final (`N = 2`).
   - **Kuis Cepat** saat klaim apel (membeku, transparan, timer default 6 detik). Salah/habis waktu -> apel terlepas & muncul lagi setelah 2 detik.
   - Mode penonton, podium 3D + konfeti kubus, dan layar hasil.
4. **Web Guru & Ruang Guru (Otoritas Host 10 Hz)**
   - Autentikasi 2 tahap dengan hash **SHA-256** (tanpa sandi teks polos di kode) + batas 5 kali salah (kunci 60 detik).
   - Dashboard progres siswa, diagnostik topik paling sering salah, edit Tujuan Pembelajaran, CRUD Bank Soal + impor/ekspor JSON.
   - Ruang Guru: **Tambah Bot (1–20)** untuk uji coba, Mulai/Jeda/Lewati/Akhiri, **Mode Layar Kelas (Proyektor)**, dan **Unduh Hasil CSV** (bot tidak dihitung di laporan nilai).

---

## Panduan Deploy ke Vercel (Untuk Pemula)

### Langkah 1 — Buat Project Firebase
1. Buka [Firebase Console](https://console.firebase.google.com/) dan klik **Add project**.
2. Beri nama project (misal: `cacing-pencernaan`), ikuti langkah hingga selesai.
3. Di menu kiri klik **Build → Authentication → Get started**.
4. Pada tab **Sign-in method**, aktifkan **Google** (pilih email support lalu klik **Save**).
5. Di menu kiri klik **Build → Realtime Database → Create Database**.
   - Pilih lokasi terdekat (misal `asia-southeast1` / Singapore).
   - Pilih mode awal *Locked mode* (nanti kita tempel Security Rules di Langkah 4).
6. Klik ikon gerigi (**Project settings**) → **Your apps** → ikon Web **`</>`** → daftarkan app (tanpa perlu Firebase Hosting).
7. Salin nilai konfigurasi `firebaseConfig` yang muncul.

### Langkah 2 — Upload ke GitHub & Import ke Vercel
1. Ekspor/unduh kode ini, upload ke repository GitHub kamu.
2. Buka [vercel.com](https://vercel.com), login dengan GitHub, klik **Add New → Project**, pilih repository tersebut.
3. Framework Preset: **Vite** (Build Command: `npm run build`, Output Directory: `dist`).
4. Tambahkan **Environment Variables** berikut di Vercel (isi dari `firebaseConfig` Firebase kamu):
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_DATABASE_URL=https://NAMA-PROJECT-default-rtdb.asia-southeast1.firebasedatabase.app
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
5. Klik **Deploy** dan tunggu hingga dapat URL (misal `https://cacing-pencernaan.vercel.app`).

### Langkah 3 — WAJIB: Daftarkan Domain Vercel di Firebase Auth
Agar tombol **Masuk dengan Google** bekerja di Vercel (tidak error `auth/unauthorized-domain`):
1. Buka **Firebase Console → Authentication → Settings → Authorized domains**.
2. Klik **Add domain**, masukkan domain Vercel kamu (contoh: `cacing-pencernaan.vercel.app` — tanpa `https://`).
3. Simpan.

### Langkah 4 — Pasang Security Rules Realtime Database & Email Guru
1. Buka **Realtime Database → Data**, tambahkan node daftar email guru (ganti titik `.` pada email menjadi koma `,`):
   ```json
   {
     "config": {
       "teachers": {
         "emailguru@gmail,com": true
       }
     }
   }
   ```
2. Buka tab **Rules**, tempel aturan berikut lalu klik **Publish**:
   ```json
   {
     "rules": {
       ".read": "auth != null",
       "players": {
         "$uid": {
           ".write": "auth != null && auth.uid === $uid"
         }
       },
       "city": {
         "presence": {
           "$uid": {
             ".write": "auth != null && auth.uid === $uid",
             ".validate": "newData.val() == null || (newData.child('x').isNumber() && newData.child('z').isNumber() && newData.child('x').val() >= -50 && newData.child('x').val() <= 50 && newData.child('z').val() >= -50 && newData.child('z').val() <= 50)"
           }
         }
       },
       "lobby": {
         "$uid": {
           ".write": "auth != null && (auth.uid === $uid || root.child('config/teachers').child(auth.token.email.replace('.', ',')).val() === true)"
         }
       },
       "rooms": {
         "current": {
           "inputs": {
             "$uid": {
               ".write": "auth != null && auth.uid === $uid",
               ".validate": "newData.val() == null || (newData.child('dir').val() === 'U' || newData.child('dir').val() === 'D' || newData.child('dir').val() === 'L' || newData.child('dir').val() === 'R')"
             }
           },
           "quizAnswers": {
             "$uid": {
               ".write": "auth != null && auth.uid === $uid"
             }
           },
           "snakes": {
             ".write": "auth != null && root.child('config/teachers').child(auth.token.email.replace('.', ',')).val() === true"
           },
           "apples": {
             ".write": "auth != null && root.child('config/teachers').child(auth.token.email.replace('.', ',')).val() === true"
           },
           "meta": {
             ".write": "auth != null && root.child('config/teachers').child(auth.token.email.replace('.', ',')).val() === true"
           },
           "results": {
             ".write": "auth != null && root.child('config/teachers').child(auth.token.email.replace('.', ',')).val() === true"
           }
         }
       },
       "session": {
         ".write": "auth != null && root.child('config/teachers').child(auth.token.email.replace('.', ',')).val() === true"
       },
       "config": {
         ".write": "auth != null && root.child('config/teachers').child(auth.token.email.replace('.', ',')).val() === true"
       }
     }
   }
   ```

---

## Cara Mengganti Kata Sandi Guru (Hash SHA-256)

Kode aplikasi **tidak pernah** menyimpan kata sandi sebagai teks polos. Untuk mengganti sandi, hitung hash SHA-256 baru memakai Node.js:

```bash
node -e "const c=require('crypto'); console.log(c.createHash('sha256').update('SANDI_BARU_KAMU').digest('hex'))"
```

Lalu masukkan hasilnya ke Environment Variables di Vercel:
- `VITE_TEACHER_WEB_HASH` (sandi tahap 1 — Web Guru)
- `VITE_TEACHER_ROOM_HASH` (sandi tahap 2 — Ruang Guru)

Atau tulis langsung di Firebase Realtime Database pada node `/config/passwordHashes/webGuru` dan `/config/passwordHashes/ruangGuru`.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi statis (`dist/`):

```bash
npm run build
```
