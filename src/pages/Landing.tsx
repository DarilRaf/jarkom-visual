import { Link } from 'react-router-dom'
import { nodes } from '../content/nodes'
import { LAYERS } from '../content/schema'

const doors = [
  {
    to: '/layers',
    no: '01',
    tab: 'Peta',
    tabBg: 'bg-l-netctrl',
    title: 'Lihat per layer',
    body: 'Peta 5 layer Internet (Network dibelah data plane dan control plane) plus Security. Klik node buat buka why, how, rumus, dan jebakan ujiannya.',
  },
  {
    to: '/journey',
    no: '02',
    tab: 'Journey',
    tabBg: 'bg-l-netdata',
    title: 'Ikuti 1 web request',
    body: 'Laptop nyala, lalu DHCP, switch, ARP, DNS, NAT, forwarding, routing, TCP, TLS, sampai HTTP. Ada animasi paket dan isi header per layer.',
  },
  {
    to: '/lab',
    no: '03',
    tab: 'Lab',
    tabBg: 'bg-l-transport',
    title: 'Simulator',
    body: 'Dijkstra vs DV, hop-by-hop IP/MAC/NAT, multi-switch + ARP, CRC, BGP policy, TCP Reno, VLSM, dan RSA. Tiap langkah bisa dimaju-mundurin.',
  },
  {
    to: '/exam',
    no: '04',
    tab: 'Ujian',
    tabBg: 'bg-l-app',
    title: 'Persiapan ujian',
    body: 'Latihan hitungan acak (subnet, prefix, CRC, RSA, Reno) yang dicek otomatis, plus rangkuman jebakan ujian per konsep buat UTS dan UAS.',
  },
]

/** Tumpukan layer kecil gaya stiker, buat nunjukin "peta"-nya sekilas. */
function LayerStack() {
  const stack = LAYERS.filter((l) => l.id !== 'security')
  return (
    <div className="relative mx-auto w-full max-w-xs rotate-[1.5deg] select-none" aria-hidden>
      <div className="zine-card overflow-hidden p-0">
        {stack.map((l, i) => (
          <div
            key={l.id}
            className={`${l.bg} flex items-baseline justify-between gap-3 px-4 py-2.5 ${i ? 'border-t-2 border-ink' : ''}`}
          >
            <span className="font-display text-sm font-bold">{l.short}</span>
            <span className="truncate font-mono text-[11px] text-ink-2">{l.hint.split(',')[0]}</span>
          </div>
        ))}
      </div>
      <div className="absolute top-0 -right-3 bottom-0 flex w-7 items-center justify-center rounded-r-lg border-2 border-l-0 border-ink bg-l-sec">
        <span className="font-display text-[11px] font-bold [writing-mode:vertical-rl]">Security</span>
      </div>
      <p className="mt-3 -rotate-2 text-center font-hand text-xl text-ink-2">tiap konsep punya tempatnya ↑</p>
    </div>
  )
}

export function Landing() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
      <div className="grid items-center gap-10 md:grid-cols-[1fr_17rem]">
        <div>
          <p className="inline-block -rotate-1 rounded border-2 border-ink bg-card px-2 py-0.5 font-mono text-xs font-bold">
            Jaringan Komputer · CSCM603154
          </p>
          <h1 className="mt-5 font-display text-4xl leading-[1.05] font-extrabold sm:text-6xl">
            Satu peta buat <span className="stabilo">seluruh materi</span> Jarkom.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">
            Tiap protokol dan rumus ditaruh di tempatnya: layer mana, tahap ke berapa waktu kamu buka satu halaman web,
            dan kenapa dia perlu ada.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/journey" className="zine-btn bg-hi px-4 py-2">
              Mulai dari Journey →
            </Link>
            <Link to="/layers" className="zine-btn bg-card px-4 py-2">
              Buka peta layer
            </Link>
          </div>
        </div>
        <LayerStack />
      </div>

      <div className="mt-16 grid gap-6 sm:grid-cols-2">
        {doors.map((d) => (
          <Link key={d.to} to={d.to} className="zine-card group relative mt-3 block p-5 pt-6">
            <span
              className={`${d.tabBg} absolute -top-3.5 left-4 rounded-md border-2 border-ink px-2 py-0.5 font-mono text-[11px] font-bold uppercase`}
            >
              {d.tab}
            </span>
            <div className="flex items-start gap-4">
              <span className="font-display text-4xl leading-none font-extrabold text-line group-hover:text-ink">{d.no}</span>
              <div>
                <h2 className="font-display text-xl font-bold">
                  {d.title} <span className="inline-block transition group-hover:translate-x-1">→</span>
                </h2>
                <p className="mt-1.5 text-sm text-ink-2">{d.body}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <p className="mt-14 max-w-2xl border-t-2 border-dashed border-line pt-5 text-sm text-muted">
        {nodes.length} konsep tersedia. Penjelasan ditulis ulang dengan bahasa sendiri, mengacu ke slide Fasilkom UI dan
        Kurose &amp; Ross, <i>Computer Networking: A Top-Down Approach</i> 9e.
      </p>
    </main>
  )
}
