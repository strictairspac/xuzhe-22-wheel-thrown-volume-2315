import { meta } from './workspace'
import { isCup, seedConfig } from '../domain/leak'
import type { Approval, Reading, State, Weighing } from './types'

const key = meta.slug + ':workspace:v1'

function validReading(value: unknown): value is Reading {
  const row = value as Reading
  return !!row && typeof row.id === 'string' && isCup(row.cup)
    && typeof row.at === 'string' && typeof row.grams === 'number' && Number.isFinite(row.grams)
}

function validWeighing(value: unknown): value is Weighing {
  const row = value as Weighing
  return validReading(row) && typeof row.voided === 'boolean' && typeof row.note === 'string'
}

function validApproval(value: unknown): value is Approval {
  const row = value as Approval
  return !!row && typeof row.id === 'string' && Array.isArray(row.readings) && row.readings.every(validReading)
}

export function readState(): State | undefined {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<State> | null
    if (!data || !['operator', 'reviewer', 'reader'].includes(data.role ?? '')) return
    if (!Array.isArray(data.weighings) || !data.weighings.every(validWeighing)) return
    if (!Array.isArray(data.approvals) || !data.approvals.every(validApproval)) return
    const leak = data.leak ?? seedConfig
    if (typeof leak !== 'object' || !leak) return
    return { role: data.role!, leak: { ...seedConfig, ...leak }, weighings: data.weighings, approvals: data.approvals }
  } catch {
    return undefined
  }
}

export function writeState(state: State) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
    return ''
  } catch {
    return '浏览器无法保存本次更改，请释放存储空间后重试，或先导出放行凭证。'
  }
}
