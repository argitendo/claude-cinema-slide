# cinema-slide

Presentasi sinematik yang semuanya dibuat dengan kode: satu file HTML, WebGL real-time, transisi shader, gerakan kamera, dan suara prosedural. Tanpa gambar atau video AI.

Repo ini berisi dua hal:

1. **Skill Claude `cinema-slide`**, instruksi yang membuat Claude membangun deck seperti ini dari brief dan daftar fakta.
2. **Engine dan contoh deck**: "Seberapa Haus Satu Pertanyaan AI?", 8 scene tentang air dan data center.

## Isi repo

```
release/cinema-slide.zip                  skill siap upload ke Claude
skill/cinema-slide/SKILL.md               instruksi skill
skill/cinema-slide/engine/engine.js       stage, beat, teks, post-processing, transisi, audio, kontrol presenter
skill/cinema-slide/engine/template.html   kerangka HTML
skill/cinema-slide/engine/build.py        menggabungkan engine + scene jadi satu file HTML
skill/cinema-slide/engine/walk.py         screenshot headless per beat (untuk self-review)
examples/air-datacenter/                  8 scene contoh
```

## Pakai skill-nya

### Di Claude (web, desktop, mobile)

1. Download `release/cinema-slide.zip` dari repo ini. Jangan di-unzip.
2. Pastikan fitur code execution dan pembuatan file aktif di pengaturan Claude.
3. Buka **Customize > Skills**, klik **+**, pilih **Create skill**, lalu **Upload a skill**, dan upload zip tadi.
4. Pastikan toggle `cinema-slide` menyala.

### Di Claude Code

Salin folder `skill/cinema-slide` ke `~/.claude/skills/` (untuk semua project) atau ke `.claude/skills/` di dalam project.

### Cara minta presentasinya

Untuk hasil terbaik, pakai Opus dengan effort High atau lebih tinggi, lalu tulis misalnya:

> Pakai skill cinema-slide. Bikin presentasi 6 scene tentang [topik] untuk [audiens], teks di layar bahasa Indonesia.

Alurnya:

1. Claude menyusun brief dan daftar fakta beserta sumbernya. Cek angkanya, lalu balas "ok".
2. Claude membangun semua scene sendiri dan mengecek hasilnya lewat screenshot. Proses ini bisa makan waktu cukup lama.
3. Claude menyerahkan deck sebagai satu halaman HTML. Buka di laptop, tonton, lalu minta revisi per nomor scene, misalnya "scene 3 terlalu gelap".

## Build contoh deck

Butuh Node.js dan Python 3.

```bash
npm install
npm run build:example
# buka dist/index.html di Chrome
```

Untuk deck sendiri:

```bash
python3 skill/cinema-slide/engine/build.py scenes/a.js scenes/b.js --title "Judul"   # opsional: --footer "teks footer"
```

## Kontrol saat presentasi

`→` / Space / klik: maju · `←`: mundur · `A`: putar otomatis (enak untuk direkam) · `N`: catatan pembicara · `G`: semua scene · `F`: layar penuh · `M`: suara · `1-9`: lompat ke scene · `?`: bantuan

## Fakta di contoh deck

Setiap angka di layar punya caption sumber:

- Li, Yang, Islam & Ren, "Making AI Less Thirsty", Communications of the ACM (2025)
- Sam Altman, "The Gentle Singularity" (10 Juni 2025)
- Equinix, Water Usage Effectiveness
- Google 2026 Environmental Report (data 2025)
- Oregon Public Broadcasting dan The Oregonian (The Dalles, Oregon)
- NOAA dan UC Berkeley (waktu tinggal air di atmosfer)

Angka turunan (41 miliar liter, 16.500 kolam) adalah hitungan dan ditandai sebagai ilustrasi.

## Kredit

Terinspirasi oleh "The Last Boring Slide" yang dipublikasikan oleh @fluxxrider. Kode di repo ini ditulis ulang dari nol.

Dibuat oleh [Argi Tendo](https://argitendo.com).

## Lisensi

Kode: MIT, lihat `LICENSE`. Pustaka dan font pihak ketiga: lihat `THIRD_PARTY.md`.
