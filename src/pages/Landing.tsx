import { Link } from 'react-router-dom'
import { nodes } from '../content/nodes'

const doors = [
  {
    to: '/layers',
    title: 'Lihat per Layer',
    body: 'Peta 5 layer Internet (Network dibelah Data & Control Plane) plus Security. Klik node buat buka why, how, rumus, dan jebakan ujiannya.',
    ready: true,
  },
  {
    to: '/journey',
    title: 'Ikuti 1 Web Request',
    body: 'A Day in the Life: laptop nyala → DHCP → switch → ARP → DNS → NAT → forwarding → routing → TCP → TLS → HTTP, dengan animasi paket dan isi header per layer.',
    ready: true,
  },
  {
    to: '/lab',
    title: 'Lab Simulator',
    body: 'Dijkstra vs DV, hop-by-hop IP/MAC/NAT, multi-switch + ARP, CRC, BGP policy, TCP Reno, VLSM, dan RSA. Tiap langkah bisa dimaju-mundurin.',
    ready: true,
  },
  {
    to: '/exam',
    title: 'Persiapan Ujian',
    body: 'Latihan hitungan acak (subnet, prefix, CRC, RSA, Reno) yang dicek otomatis, plus rangkuman jebakan ujian per konsep buat UTS dan UAS.',
    ready: true,
  },
]

export function Landing() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <p className="text-sm font-semibold tracking-wide text-amber-300 uppercase">Jaringan Komputer · CSCM603154</p>
      <h1 className="mt-3 text-4xl font-bold text-slate-50 sm:text-5xl">Satu peta buat seluruh materi Jarkom.</h1>
      <p className="mt-4 max-w-2xl text-lg text-slate-400">
        Tiap protokol dan rumus ditaruh di tempatnya: layer mana, tahap ke berapa waktu kamu buka satu halaman web, dan
        kenapa dia perlu ada.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {doors.map((d) =>
          d.ready ? (
            <Link
              key={d.title}
              to={d.to}
              className="rounded-xl border border-amber-300/60 bg-slate-900 p-5 transition hover:border-amber-300 hover:bg-slate-800"
            >
              <h2 className="font-semibold text-slate-50">{d.title} →</h2>
              <p className="mt-2 text-sm text-slate-400">{d.body}</p>
            </Link>
          ) : (
            <div key={d.title} className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
              <h2 className="font-semibold text-slate-400">
                {d.title} <span className="ml-1 rounded bg-slate-800 px-1.5 py-0.5 text-xs text-slate-500">segera</span>
              </h2>
              <p className="mt-2 text-sm text-slate-500">{d.body}</p>
            </div>
          ),
        )}
      </div>

      <p className="mt-10 text-sm text-slate-500">
        {nodes.length} konsep tersedia. Penjelasan ditulis ulang dengan bahasa sendiri, mengacu ke slide Fasilkom UI dan
        Kurose &amp; Ross, <i>Computer Networking: A Top-Down Approach</i> 9e.
      </p>
    </main>
  )
}
