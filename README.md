# jarkom.visual

Peta interaktif materi Jaringan Komputer (CSCM603154, Fasilkom UI) ala roadmap.sh: satu peta 5 layer Internet + alur *A Day in the Life of a Web Request*, tiap node bisa diklik buat buka **why, how, rumus, jebakan ujian**, dan hubungannya dengan tahap sebelum/sesudah.

## Jalanin lokal

```powershell
npm install
npm run dev
```

`npm test` buat ngecek konsistensi konten, `npm run build` buat build statis ke `dist/`.

## Nambah konsep baru

Bikin satu file di `src/content/nodes/<id>.mdx`. Contoh frontmatter:

```yaml
---
id: tcp-handshake          # sama dengan nama file
title: TCP 3-Way Handshake
layer: transport           # app | transport | network-data | network-control | link | physical | security
order: 2                   # urutan kiri ke kanan di lane layer-nya
weeks: [W04]
exam: [UTS]
summary: Satu kalimat buat kartu node.
journey: 4                 # opsional, urutan di alur Day in the Life
prev: dns                  # opsional
next: tls                  # opsional
related: [udp]
refs: ["Slide W04", "Kurose & Ross 9e, Bab 3"]
---
```

Isi body pakai empat heading tetap: `## Why`, `## How`, `## Rumus`, `## Jebakan Ujian`. Rumus pakai `$...$` / `$$...$$` (KaTeX), tabel pakai sintaks Markdown biasa.

Kalau node-nya bagian alur Journey (punya `journey`), tambahin juga adegannya di `src/content/journey.ts`.

`npm test` bakal gagal kalau `id` beda dari nama file, layer salah, `prev`/`next`/`related` nunjuk ke node yang ga ada, node journey ga punya adegan, atau jalur paket lompat antar perangkat yang ga terhubung kabel.

## Struktur

```
src/content/schema.ts     skema node + daftar layer + validator
src/content/nodes.ts      loader semua *.mdx
src/content/nodes/        konten, satu file per konsep
src/components/LayerMap   peta React Flow (lane per layer + garis alur journey)
src/components/SidePanel  panel detail node (overlay di Peta Layer, docked di Journey)
src/content/journey.ts    adegan Journey: perangkat, kabel, jalur paket, header, tabel
src/pages/JourneyPage     halaman A Day in the Life
```

## Catatan konten

Penjelasan ditulis ulang dengan bahasa sendiri. Gambar slide dan soal ujian arsip **tidak** disalin; cukup rujukan minggu slide dan bab Kurose & Ross, *Computer Networking: A Top-Down Approach* 9e.

## Roadmap

- [x] M0: scaffold, skema node, 3 node contoh (DHCP, ARP, DNS), side panel, deploy GitHub Pages
- [x] M1: Peta Journey (animasi paket, enkapsulasi per layer, tabel switch/ARP/NAT/forwarding) + 10 node tulang punggung
- [x] M2: node semua bab (Bab 1-7, sekitar 50 konsep), filter UTS/UAS, cari konsep, garis terkait waktu node dipilih
- [x] M3: Lab: simulator Dijkstra vs DV (format SCeLE, count-to-infinity, poisoned reverse) + hop-by-hop IP/MAC/NAT/ARP, logika di `src/sim/` dites Vitest
- [x] M4: simulator multi-switch self-learning + ARP, CRC (pembagian XOR + cek penerima), BGP policy customer/provider/peer
- [x] M5: simulator RSA + notasi kripto, TCP Reno/Tahoe per ronde, VLSM langkah demi langkah, halaman Ujian (latihan acak + rangkuman jebakan)
