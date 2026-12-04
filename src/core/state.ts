import { configFields, duplicateWeighing, isCup, normalizeTime, refillConflict, seedConfig, seedWeighings, toSeconds } from '../domain/leak'
import type { Approval, LeakConfig, Role, State, Weighing } from './types'
import { readState, writeState } from './storage'
import { validateFields } from './validation'

function seed(): State {
  return { role: 'operator', leak: structuredClone(seedConfig), weighings: structuredClone(seedWeighings), approvals: [] }
}

export function createWorkspace() {
  let current: State = readState() ?? seed()
  const observers = new Set<() => void>()

  function commit(next: State) {
    const error = writeState(next)
    if (!error) {
      current = next
      for (const refresh of observers) refresh()
    }
    return error
  }

  return {
    state: () => current,
    subscribe(refresh: () => void) {
      observers.add(refresh)
      return () => { observers.delete(refresh) }
    },
    role(role: Role) { return commit({ ...current, role }) },
    saveLeak(config: LeakConfig) {
      if (current.role === 'reader') return '访客仅可查看已有结论。'
      const error = validateFields(configFields, { ...config })
      if (error) return error
      if (toSeconds(config.endAt)! <= toSeconds(config.startAt)!) return '结束时刻应晚于开始时刻。'
      return commit({ ...current, leak: { ...config, startAt: normalizeTime(config.startAt), endAt: normalizeTime(config.endAt) } })
    },
    weigh(source: { cup: string; at: string; grams: string; note: string }) {
      if (current.role !== 'operator') return '请切换到录入员登记称重。'
      if (!isCup(source.cup)) return '请选择称重杯。'
      if (toSeconds(source.at) === undefined) return '称重时刻请按 HH:MM 填写。'
      const at = normalizeTime(source.at)
      const grams = Number(source.grams)
      if (source.grams.trim() === '' || !Number.isFinite(grams) || grams < 0) return '称重重量需要填写有效数值。'
      const duplicate = duplicateWeighing(current.weighings, source.cup, at)
      if (duplicate && duplicate.grams === grams) return '同一杯在这一时刻的称重已登记，重试不会重复记录。'
      if (duplicate) return `同一杯在 ${duplicate.at} 已登记 ${duplicate.grams} g，请先作废再补录。`
      const conflict = refillConflict(current.weighings, source.cup, at, grams)
      if (conflict) return `称重与 ${conflict.at} 的读数矛盾：试漏中不补水，杯重只能下降。`
      const next: Weighing = {
        id: crypto.randomUUID(), cup: source.cup, at, grams, voided: false, note: source.note.trim(),
      }
      return commit({ ...current, weighings: [...current.weighings, next] })
    },
    voidWeigh(id: string) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      if (!current.weighings.some(row => row.id === id)) return '这条称重记录已经不存在。'
      return commit({ ...current, weighings: current.weighings.map(row => row.id === id ? { ...row, voided: true } : row) })
    },
    approve(approval: Omit<Approval, 'id' | 'at'>) {
      if (current.role !== 'reviewer') return '请切换到复核员后放行。'
      const existing = current.approvals.find(row =>
        row.netLoss[0] === approval.netLoss[0] && row.netLoss[1] === approval.netLoss[1]
        && JSON.stringify(row.readings.map(ref => ref.id).sort()) === JSON.stringify(approval.readings.map(ref => ref.id).sort()))
      if (existing) return '同一批读数的放行已经存在。'
      return commit({ ...current, approvals: [{ ...approval, id: crypto.randomUUID(), at: new Date().toISOString() }, ...current.approvals] })
    },
  }
}

export const workspace = createWorkspace()
