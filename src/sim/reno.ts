/**
 * Trace cwnd TCP per ronde transmisi (satuan MSS), gaya grafik buku.
 * Kejadian dipasang di ronde tertentu: loss di window ronde itu ketahuan lewat 3 dupACK atau timeout.
 *
 * Aturan (FSM slide):
 *  - Slow start: cwnd dobel tiap ronde, tapi ga lewat ssthresh. cwnd ≥ ssthresh → congestion avoidance.
 *  - Congestion avoidance: cwnd + 1 tiap ronde.
 *  - Timeout (semua varian): ssthresh = ⌊cwnd/2⌋, cwnd = 1, slow start.
 *  - 3 dupACK, Tahoe: sama kayak timeout.
 *  - 3 dupACK, Reno: ssthresh = ⌊cwnd/2⌋, cwnd = ssthresh + 3 (fast recovery), ronde berikutnya new ACK → cwnd = ssthresh, CA.
 *    Opsi frSimple: langsung cwnd = ssthresh dan CA (gaya grafik buku yang ga nampilin +3).
 */

export type RenoEvent = 'dup3' | 'timeout'
export type RenoState = 'SS' | 'CA' | 'FR'

export interface RenoRow {
  round: number
  state: RenoState
  cwnd: number
  ssthresh: number
  event?: RenoEvent
  note: string
}

export interface RenoOpts {
  variant: 'reno' | 'tahoe'
  cwnd0: number
  ssthresh0: number
  rounds: number
  events: Record<number, RenoEvent>
  frSimple?: boolean
}

const half = (x: number) => Math.max(1, Math.floor(x / 2))

export function renoTrace(o: RenoOpts): RenoRow[] {
  const rows: RenoRow[] = []
  let cwnd = o.cwnd0
  let ssthresh = o.ssthresh0
  let state: RenoState = cwnd >= ssthresh ? 'CA' : 'SS'
  for (let round = 1; round <= o.rounds; round++) {
    const event = o.events[round]
    const row: RenoRow = { round, state, cwnd, ssthresh, event, note: '' }
    rows.push(row)
    if (event === 'timeout' || (event === 'dup3' && o.variant === 'tahoe')) {
      const ns = half(cwnd)
      row.note = `${event === 'timeout' ? 'Timeout' : '3 dupACK (Tahoe nganggep kayak timeout)'}: ssthresh = ⌊${cwnd}/2⌋ = ${ns}, cwnd = 1, balik slow start.`
      ssthresh = ns
      cwnd = 1
      state = 'SS'
      continue
    }
    if (event === 'dup3') {
      const ns = half(cwnd)
      ssthresh = ns
      if (o.frSimple) {
        row.note = `3 dupACK: ssthresh = ⌊${cwnd}/2⌋ = ${ns}, cwnd langsung = ssthresh = ${ns}, lanjut congestion avoidance.`
        cwnd = ns
        state = 'CA'
      } else {
        row.note = `3 dupACK: fast retransmit. ssthresh = ⌊${cwnd}/2⌋ = ${ns}, cwnd = ${ns} + 3 = ${ns + 3}, masuk fast recovery.`
        cwnd = ns + 3
        state = 'FR'
      }
      continue
    }
    if (state === 'FR') {
      row.note = `ACK baru (segmen yang hilang udah sampai): keluar fast recovery, cwnd = ssthresh = ${ssthresh}, masuk CA.`
      cwnd = ssthresh
      state = 'CA'
      continue
    }
    if (state === 'SS') {
      const next = Math.min(cwnd * 2, Math.max(ssthresh, cwnd + 1))
      if (next >= ssthresh) {
        row.note =
          cwnd * 2 > ssthresh
            ? `Slow start: dobel jadi ${cwnd * 2} kelewat ssthresh, jadi berhenti di ${next}. Pindah CA.`
            : `Slow start: ${cwnd} → ${next} = ssthresh. Pindah CA.`
        state = 'CA'
      } else row.note = `Slow start: cwnd dobel ${cwnd} → ${next}.`
      cwnd = next
      continue
    }
    row.note = `Congestion avoidance: cwnd + 1 → ${cwnd + 1}.`
    cwnd += 1
  }
  return rows
}
