import type { Field, InputValue } from './types'
import { toSeconds } from '../domain/leak'

export function validateFields(fields: Field[], values: Record<string, InputValue>) {
  for (const field of fields) {
    const value = values[field.key]
    if (field.type === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value)) return field.label + '需要填写有效数值。'
      if (field.min !== undefined && value < field.min) return field.label + '应至少为 ' + field.min + '。'
      if (field.max !== undefined && value > field.max) return field.label + '应至多为 ' + field.max + '。'
    } else if (typeof value !== 'string' || !value.trim()) {
      return '请填写' + field.label + '。'
    } else if (field.type === 'select' && !field.options?.includes(value)) {
      return '请重新选择' + field.label + '。'
    } else if (field.type === 'time' && toSeconds(value) === undefined) {
      return field.label + '请按 HH:MM 填写。'
    }
  }
  return ''
}

export function fieldValue(raw: string, field: Field): InputValue {
  return field.type === 'number' && raw.trim() !== '' ? Number(raw) : raw
}
