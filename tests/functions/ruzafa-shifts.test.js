import { describe, it, expect } from 'vitest'
import { normalizeShiftPlan } from '../../netlify/functions/ruzafa-shifts.js'

const plan = () => ({ names: ['Equipo'], contracts: [20], weeks: {} })

describe('Días de apertura del cuadrante', () => {
  it('conserva los planes históricos sin ajustes', () => {
    expect(normalizeShiftPlan(plan()).openDaysByWeek).toEqual({})
  })
  it('guarda lunes abierto y conserva turnos de días cerrados', () => {
    const input = plan()
    input.weeks['2026-12-21'] = [{ person: 0, slot: '0-0', start: '10:30', end: '14:00' }]
    input.openDaysByWeek = { '2026-12-21': [false, true, true, true, true, true, true] }
    expect(normalizeShiftPlan(input)).toMatchObject(input)
    input.openDaysByWeek['2026-12-21'][0] = true
    expect(normalizeShiftPlan(input).openDaysByWeek['2026-12-21'][0]).toBe(true)
  })
  it('rechaza ajustes mal formados y días fuera del calendario', () => {
    for (const days of [[true], [1,true,true,true,true,true,true], null]) {
      expect(normalizeShiftPlan({ ...plan(), openDaysByWeek: { '2026-12-21': days } })).toBeNull()
    }
    expect(normalizeShiftPlan({ ...plan(), openDaysByWeek: { '2026-12-22': Array(7).fill(true) } })).toBeNull()
  })
})
