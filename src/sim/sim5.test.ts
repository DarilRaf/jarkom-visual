import { describe, expect, it } from 'vitest'
import { renoTrace } from './reno'
import { makeKeys, modInverse, modPow, suggestE } from './rsa'
import { blockFor, intToIp, maskOf, vlsm } from './vlsm'

describe('RSA', () => {
  it('contoh buku p=5, q=7, e=5: n=35, z=24, d=5 (29 juga sah), m=12 → c=17', () => {
    const k = makeKeys(5, 7, 5)
    expect(k.problems).toEqual([])
    expect(k.n).toBe(35n)
    expect(k.z).toBe(24n)
    expect(k.d).toBe(5n)
    expect((5n * 29n) % 24n).toBe(1n)
    expect(modPow(12n, 5n, 35n).result).toBe(17n)
    expect(modPow(17n, 29n, 35n).result).toBe(12n)
  })

  it('p=61, q=53, e=17 → d=2753, enkripsi lalu dekripsi balik', () => {
    const k = makeKeys(61, 53, 17)
    expect(k.d).toBe(2753n)
    const c = modPow(65n, k.e, k.n).result
    expect(c).toBe(2790n)
    expect(modPow(c, k.d!, k.n).result).toBe(65n)
    // tanda tangan: pakai d, verifikasi pakai e
    const s = modPow(65n, k.d!, k.n).result
    expect(modPow(s, k.e, k.n).result).toBe(65n)
  })

  it('e yang ga coprime dengan z ditolak', () => {
    const k = makeKeys(5, 7, 6)
    expect(k.d).toBeUndefined()
    expect(k.problems[0]).toMatch(/gcd = 6/)
    expect(makeKeys(4, 7, 5).problems[0]).toMatch(/bukan prima/)
  })

  it('extended Euclid dan square-and-multiply', () => {
    expect(modInverse(7n, 40n).d).toBe(23n)
    const p = modPow(3n, 13n, 7n)
    expect(p.steps.map((s) => s.bit).join('')).toBe('1101')
    expect(p.result).toBe(3n)
    expect(suggestE(24n, 3)).toEqual([5, 7, 11])
  })
})

describe('TCP Reno trace', () => {
  it('trace standar: SS 1,2,4 → CA 8,9,10 → 3 dupACK → FR 8 → CA 5', () => {
    const r = renoTrace({ variant: 'reno', cwnd0: 1, ssthresh0: 8, rounds: 9, events: { 6: 'dup3' } })
    expect(r.map((x) => `${x.state}${x.cwnd}/${x.ssthresh}`)).toEqual([
      'SS1/8',
      'SS2/8',
      'SS4/8',
      'CA8/8',
      'CA9/8',
      'CA10/8',
      'FR8/5',
      'CA5/5',
      'CA6/5',
    ])
  })

  it('timeout: cwnd 1, slow start berhenti di ssthresh (4 → 6, bukan 8)', () => {
    const r = renoTrace({ variant: 'reno', cwnd0: 12, ssthresh0: 8, rounds: 6, events: { 1: 'timeout' } })
    expect(r.map((x) => x.cwnd)).toEqual([12, 1, 2, 4, 6, 7])
    expect(r[4].state).toBe('CA')
  })

  it('Tahoe nganggep 3 dupACK kayak timeout; frSimple langsung ke ssthresh', () => {
    const t = renoTrace({ variant: 'tahoe', cwnd0: 1, ssthresh0: 8, rounds: 8, events: { 6: 'dup3' } })
    expect(t[6]).toMatchObject({ state: 'SS', cwnd: 1, ssthresh: 5 })
    const s = renoTrace({ variant: 'reno', cwnd0: 1, ssthresh0: 8, rounds: 8, events: { 6: 'dup3' }, frSimple: true })
    expect(s[6]).toMatchObject({ state: 'CA', cwnd: 5, ssthresh: 5 })
  })
})

describe('VLSM', () => {
  it('ukuran blok: host + 2 dibulatkan ke pangkat 2', () => {
    expect(blockFor(2).prefix).toBe(30)
    expect(blockFor(7).prefix).toBe(28)
    expect(blockFor(32).prefix).toBe(26)
    expect(blockFor(254).prefix).toBe(24)
    expect(blockFor(256).prefix).toBe(23)
    expect(maskOf(23)).toBe('255.255.254.0')
    expect(maskOf(30)).toBe('255.255.255.252')
  })

  it('alokasi terbesar dulu, berurutan', () => {
    const r = vlsm('172.16.0.0/20', [
      { name: 'Tamu', hosts: 25 },
      { name: 'Lab', hosts: 300 },
      { name: 'Link1', hosts: 2 },
      { name: 'Kantor', hosts: 120 },
      { name: 'Gudang', hosts: 60 },
      { name: 'Link2', hosts: 2 },
    ])!
    expect(r.allocs.map((a) => `${a.name} ${intToIp(a.network)}/${a.prefix}`)).toEqual([
      'Lab 172.16.0.0/23',
      'Kantor 172.16.2.0/25',
      'Gudang 172.16.2.128/26',
      'Tamu 172.16.2.192/27',
      'Link1 172.16.2.224/30',
      'Link2 172.16.2.228/30',
    ])
    expect(intToIp(r.allocs[0].last)).toBe('172.16.1.254')
    expect(r.total - r.used).toBe(4096 - 512 - 128 - 64 - 32 - 8)
    expect(r.failed).toEqual([])
  })

  it('kebutuhan yang ga muat ditandai gagal', () => {
    const r = vlsm('10.0.0.0/24', [
      { name: 'A', hosts: 200 },
      { name: 'B', hosts: 100 },
    ])!
    expect(r.allocs.map((a) => a.name)).toEqual(['A'])
    expect(r.failed.map((a) => a.name)).toEqual(['B'])
  })
})

describe('Generator soal latihan', async () => {
  const { GENERATORS, isCorrect } = await import('./quiz')
  // rng deterministik biar tes stabil
  const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  it('tiap generator ngasih jawaban yang diterima checker-nya sendiri', () => {
    for (let s = 1; s < 60; s++)
      for (const g of GENERATORS) {
        const q = g(seeded(s))
        expect(q.fields.length).toBeGreaterThan(0)
        for (const f of q.fields) {
          expect(f.answer).not.toMatch(/undefined|NaN/)
          expect(isCorrect(f, ` ${f.answer.toUpperCase()} `)).toBe(true)
        }
      }
  })
  it('soal subnet: broadcast = network + ukuran − 1', async () => {
    const { subnetQuiz } = await import('./quiz')
    const q = subnetQuiz(seeded(7))
    const m = q.prompt.match(/\/(\d+)/)!
    const toInt = (ip: string) => ip.split('.').reduce((a, o) => a * 256 + Number(o), 0)
    expect(toInt(q.fields[1].answer) - toInt(q.fields[0].answer) + 1).toBe(2 ** (32 - Number(m[1])))
  })
})
