/**
 * Generator soal latihan acak. Jawaban dihitung pakai logika simulator yang sama (udah dites),
 * jadi soal selalu konsisten dengan Lab.
 */
import { crcSender } from './crc'
import { renoTrace, type RenoEvent } from './reno'
import { makeKeys, modPow, suggestE } from './rsa'
import { blockFor, intToIp, maskOf } from './vlsm'

export interface QuizField {
  label: string
  answer: string
  /** jawaban lain yang juga diterima */
  alt?: string[]
}

export interface Quiz {
  kind: string
  title: string
  prompt: string
  fields: QuizField[]
  explain: string
  lab: string
}

export type Rng = () => number

const pick = <T>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)]
const int = (rng: Rng, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1))

export const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '').replace(/^\//, '')

export function isCorrect(f: QuizField, input: string) {
  const v = normalize(input)
  return [f.answer, ...(f.alt ?? [])].some((a) => normalize(a) === v)
}

export function subnetQuiz(rng: Rng): Quiz {
  const prefix = int(rng, 18, 29)
  const a = pick(rng, [10, 172, 192])
  const b = a === 10 ? int(rng, 0, 255) : a === 172 ? int(rng, 16, 31) : 168
  const ip = [a, b, int(rng, 0, 255), int(rng, 1, 254)]
  const v = ((ip[0] * 256 + ip[1]) * 256 + ip[2]) * 256 + ip[3]
  const size = 2 ** (32 - prefix)
  const net = v - (v % size)
  const bc = net + size - 1
  const octet = prefix >= 24 ? 4 : 3
  const block = prefix >= 24 ? 2 ** (32 - prefix) : 2 ** (24 - prefix)
  return {
    kind: 'subnet',
    title: 'Network & broadcast dari IP',
    prompt: `Host ${ip.join('.')}/${prefix}. Tentukan network address dan broadcast address subnetnya.`,
    fields: [
      { label: 'Network', answer: intToIp(net) },
      { label: 'Broadcast', answer: intToIp(bc) },
    ],
    explain: `Mask /${prefix} = ${maskOf(prefix)}. Oktet ke-${octet} yang "menarik", block size = 256 − ${maskOf(prefix).split('.')[octet - 1]} = ${block}. ${ip[octet - 1]} dibulatkan ke bawah ke kelipatan ${block} → network ${intToIp(net)}, broadcast = network + ${size} − 1 = ${intToIp(bc)}. Host pertama ${intToIp(net + 1)}, terakhir ${intToIp(bc - 1)}.`,
    lab: 'vlsm',
  }
}

export function prefixQuiz(rng: Rng): Quiz {
  const hosts = pick(rng, [2, 6, 7, 14, 15, 30, 31, 32, 62, 63, 100, 126, 127, 200, 254, 255, 256, 500, 510, 511, 1000])
  const b = blockFor(hosts)
  return {
    kind: 'prefix',
    title: 'Prefix buat sejumlah host',
    prompt: `Satu subnet butuh ${hosts} host. Prefix paling kecil (blok paling hemat) yang muat berapa? Tulis /x.`,
    fields: [{ label: 'Prefix', answer: `/${b.prefix}`, alt: [String(b.prefix)] }],
    explain: `${hosts} host + 2 (network + broadcast) = ${hosts + 2}. Pangkat 2 terkecil yang ≥ ${hosts + 2} itu ${b.size} = 2^${32 - b.prefix}, jadi /${32 - (32 - b.prefix)} (mask ${maskOf(b.prefix)}, muat ${b.size - 2} host).`,
    lab: 'vlsm',
  }
}

export function crcQuiz(rng: Rng): Quiz {
  const g = pick(rng, ['1001', '1011', '1101', '10011', '111'])
  let d = '1'
  for (let k = 0; k < int(rng, 4, 7); k++) d += rng() < 0.5 ? '0' : '1'
  const s = crcSender(d, g)
  return {
    kind: 'crc',
    title: 'Hitung CRC',
    prompt: `D = ${d}, G = ${g}. Berapa R (${g.length - 1} bit) yang dikirim bareng D?`,
    fields: [{ label: 'R', answer: s.remainder }],
    explain: `r = ${g.length - 1}, jadi bagi ${d}${'0'.repeat(g.length - 1)} dengan ${g} pakai XOR. Sisanya ${s.remainder}, yang dikirim ${s.codeword}.`,
    lab: 'crc',
  }
}

export function rsaQuiz(rng: Rng): Quiz {
  for (;;) {
    const p = pick(rng, [3, 5, 7, 11, 13])
    const q = pick(rng, [5, 7, 11, 13, 17, 19].filter((x) => x !== p))
    const z = BigInt((p - 1) * (q - 1))
    const e = pick(rng, suggestE(z, 4))
    const k = makeKeys(p, q, e)
    if (!k.d || k.d === k.e) continue
    const m = int(rng, 2, Number(k.n) - 2)
    const c = modPow(BigInt(m), k.e, k.n).result
    return {
      kind: 'rsa',
      title: 'RSA angka kecil',
      prompt: `p = ${p}, q = ${q}, e = ${e}. Hitung n, d (paling kecil yang positif), lalu ciphertext c buat pesan m = ${m}.`,
      fields: [
        { label: 'n', answer: k.n.toString() },
        { label: 'd', answer: k.d.toString() },
        { label: 'c', answer: c.toString() },
      ],
      explain: `n = ${p}·${q} = ${k.n}, z = ${p - 1}·${q - 1} = ${z}. d = ${k.d} karena ${e}·${k.d} = ${k.e * k.d} = ${(k.e * k.d - 1n) / z}·${z} + 1. c = ${m}^${e} mod ${k.n} = ${c}.`,
      lab: 'rsa',
    }
  }
}

export function renoQuiz(rng: Rng): Quiz {
  const ssthresh0 = int(rng, 6, 16)
  const lossRound = int(rng, 6, 11)
  const ev: RenoEvent = pick(rng, ['dup3', 'timeout'] as const)
  const rows = renoTrace({ variant: 'reno', cwnd0: 1, ssthresh0, rounds: lossRound + 5, events: { [lossRound]: ev } })
  const ask = int(rng, lossRound + 1, lossRound + 4)
  const r = rows[ask - 1]
  const at = rows[lossRound - 1]
  return {
    kind: 'reno',
    title: 'TCP Reno per ronde',
    prompt: `TCP Reno, cwnd awal 1 MSS, ssthresh awal ${ssthresh0} MSS. Di ronde ${lossRound} ada loss yang ketahuan lewat ${
      ev === 'dup3' ? '3 dupACK' : 'timeout'
    }. Berapa cwnd dan ssthresh di ronde ${ask}? (konvensi grafik slide 25: slow start boleh dobel lewat ssthresh, 3 dupACK → cwnd = ssthresh + 3 lalu + 1 tiap ronde)`,
    fields: [
      { label: 'cwnd', answer: String(r.cwnd) },
      { label: 'ssthresh', answer: String(r.ssthresh) },
    ],
    explain: `Di ronde ${lossRound} cwnd = ${at.cwnd}. ${at.note} Urutan cwnd setelahnya: ${rows
      .slice(lossRound, ask)
      .map((x) => `ronde ${x.round} = ${x.cwnd} (${x.state})`)
      .join(', ')}.`,
    lab: 'reno',
  }
}

export const GENERATORS = [subnetQuiz, prefixQuiz, crcQuiz, rsaQuiz, renoQuiz]
