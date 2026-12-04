import type {
  Bracket, Cup, CupResult, Field, LeakConfig, LeakDecision, LeakEvaluation, LossRange, Reading, WeightRange, Weighing,
} from '../core/types'

export const configFields: Field[] = [
  { key: 'sampleCup', label: '烧后样杯', type: 'text' },
  { key: 'controlCup', label: '同液面面积对照杯', type: 'text' },
  { key: 'freeboard', label: '标定留边', type: 'number', unit: 'mm', min: 0, max: 100, step: 1 },
  { key: 'area', label: '液面面积', type: 'number', unit: 'cm²', min: 0.1, max: 2000, step: 0.1 },
  { key: 'startAt', label: '试漏开始', type: 'time' },
  { key: 'endAt', label: '试漏结束', type: 'time' },
  { key: 'limit', label: '渗漏限值', type: 'number', unit: 'g', min: 0, max: 10000, step: 0.1 },
]

export const weighingFields: Field[] = [
  { key: 'cup', label: '称重杯', type: 'select', options: ['sample', 'control'] },
  { key: 'at', label: '称重时刻', type: 'time' },
  { key: 'grams', label: '称重重量', type: 'number', unit: 'g', min: 0, max: 20000, step: 0.1 },
]

export const seedConfig: LeakConfig = {
  sampleCup: 'V-07 烧后样杯',
  controlCup: 'V-07 对照杯',
  freeboard: 10,
  area: 30,
  startAt: '10:40',
  endAt: '11:40',
  limit: 5,
}

export const seedWeighings: Weighing[] = [
  { id: 'W-01', cup: 'sample', at: '10:38', grams: 402.4, voided: false, note: '按标定留边注水，静置后称重。' },
  { id: 'W-02', cup: 'control', at: '10:38', grams: 352.6, voided: false, note: '同液面面积对照杯，与样杯同台。' },
  { id: 'W-03', cup: 'sample', at: '10:52', grams: 400.1, voided: false, note: '' },
  { id: 'W-04', cup: 'control', at: '10:52', grams: 351.4, voided: false, note: '' },
  { id: 'W-05', cup: 'sample', at: '11:12', grams: 397.8, voided: false, note: '' },
  { id: 'W-06', cup: 'control', at: '11:12', grams: 350.3, voided: false, note: '' },
  { id: 'W-07', cup: 'sample', at: '11:38', grams: 396.1, voided: false, note: '' },
  { id: 'W-08', cup: 'control', at: '11:38', grams: 349.8, voided: false, note: '' },
  { id: 'W-09', cup: 'sample', at: '11:52', grams: 395.2, voided: false, note: '结束后补称，用于夹住结束时刻。' },
  { id: 'W-10', cup: 'control', at: '11:52', grams: 349.6, voided: false, note: '结束后补称，用于夹住结束时刻。' },
]

export const cupNames: Record<Cup, string> = { sample: '样杯', control: '对照杯' }

export function isCup(value: unknown): value is Cup {
  return value === 'sample' || value === 'control'
}

/** "HH:MM" 或 "HH:MM:SS" 换算成秒，供夹取和先后比较使用。 */
export function toSeconds(at: string): number | undefined {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(at.trim())
  if (!match) return undefined
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + (match[3] ? Number(match[3]) : 0)
}

export function normalizeTime(at: string): string {
  const seconds = toSeconds(at)
  if (seconds === undefined) return at.trim()
  const hour = Math.floor(seconds / 3600)
  const minute = Math.floor((seconds % 3600) / 60)
  const second = seconds % 60
  const pad = (value: number) => String(value).padStart(2, '0')
  return second ? `${pad(hour)}:${pad(minute)}:${pad(second)}` : `${pad(hour)}:${pad(minute)}`
}

export function fmt(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return (Math.round(value * 100) / 100).toFixed(2)
}

export function pointText(range: WeightRange | null): string {
  if (!range) return '待补测'
  return range[0] === range[1] ? `${fmt(range[0])} g` : `${fmt(range[0])}–${fmt(range[1])} g`
}

export function lossText(range: LossRange | null): string {
  if (!range) return '待补测'
  return range[0] === range[1] ? `${fmt(range[0])} g` : `${fmt(range[0])}–${fmt(range[1])} g`
}

/** 取某一时刻的杯重区间：刚称到就取单点，否则用前后读数夹住；缺一头则为待补测。 */
export function bracketOf(readings: Weighing[], cup: Cup, at: string): Bracket {
  const target = toSeconds(at)
  if (target === undefined) {
    return { status: 'pending', range: null, refs: [], reason: `${at || '时刻'}格式不正确。`, exact: false }
  }
  const active = readings
    .filter(row => row.cup === cup && !row.voided && toSeconds(row.at) !== undefined)
    .sort((a, b) => (toSeconds(a.at) ?? 0) - (toSeconds(b.at) ?? 0))
  const exact = active.find(row => toSeconds(row.at) === target)
  if (exact) {
    return {
      status: 'ok', range: [exact.grams, exact.grams], exact: true,
      refs: [{ id: exact.id, cup, at: exact.at, grams: exact.grams }],
      reason: `${at} 已称重。`,
    }
  }
  const before = [...active].reverse().find(row => (toSeconds(row.at) ?? 0) < target)
  const after = active.find(row => (toSeconds(row.at) ?? Infinity) > target)
  if (before && after) {
    const lo = Math.min(before.grams, after.grams)
    const hi = Math.max(before.grams, after.grams)
    return {
      status: 'ok', range: [lo, hi], exact: false,
      refs: [
        { id: before.id, cup, at: before.at, grams: before.grams },
        { id: after.id, cup, at: after.at, grams: after.grams },
      ],
      reason: `未在 ${at} 称重，以 ${before.at} 与 ${after.at} 的读数夹出。`,
    }
  }
  const missing = before ? `${at} 之后还缺一次称重` : after ? `${at} 之前还缺一次称重` : `${at} 前后都没有称重`
  return { status: 'pending', range: null, refs: [], reason: missing + '，需补测。', exact: false }
}

function cupResult(start: Bracket, end: Bracket): CupResult {
  const loss: LossRange | null = start.range && end.range
    ? [start.range[0] - end.range[1], start.range[1] - end.range[0]]
    : null
  return { start, end, loss }
}

export const decisionLabels: Record<LeakDecision, string> = {
  pass: '放行', leak: '判漏', retest: '补测', pending: '待补测',
}

export const decisionTones: Record<LeakDecision, 'good' | 'warn' | 'neutral'> = {
  pass: 'good', leak: 'warn', retest: 'warn', pending: 'neutral',
}

function configProblem(config: LeakConfig): string {
  if (!config.sampleCup.trim() || !config.controlCup.trim()) return '请填写样杯与对照杯。'
  if (config.sampleCup.trim() === config.controlCup.trim()) return '对照杯需与样杯分开登记。'
  if (!(Number.isFinite(config.freeboard) && config.freeboard >= 0)) return '标定留边应为非负数值。'
  if (!(Number.isFinite(config.area) && config.area > 0)) return '液面面积应大于零。'
  const start = toSeconds(config.startAt)
  const end = toSeconds(config.endAt)
  if (start === undefined || end === undefined) return '请按 HH:MM 填写起止时刻。'
  if (end <= start) return '结束时刻应晚于开始时刻。'
  if (!(Number.isFinite(config.limit) && config.limit >= 0)) return '渗漏限值应为非负数值。'
  return ''
}

export function evaluateLeak(config: LeakConfig, readings: Weighing[]): LeakEvaluation {
  const problem = configProblem(config)
  if (problem) {
    const pending: Bracket = { status: 'pending', range: null, refs: [], reason: problem, exact: false }
    return {
      config, sample: cupResult(pending, pending), control: cupResult(pending, pending),
      net: null, decision: 'pending', headline: '试漏台设置待完善', summary: problem, refs: [],
    }
  }

  const sample = cupResult(
    bracketOf(readings, 'sample', config.startAt),
    bracketOf(readings, 'sample', config.endAt),
  )
  const control = cupResult(
    bracketOf(readings, 'control', config.startAt),
    bracketOf(readings, 'control', config.endAt),
  )

  const refsById = new Map<string, Reading>()
  for (const bracket of [sample.start, sample.end, control.start, control.end]) {
    for (const ref of bracket.refs) refsById.set(ref.id, ref)
  }
  const refs = [...refsById.values()].sort((a, b) => (toSeconds(a.at) ?? 0) - (toSeconds(b.at) ?? 0))

  if (!sample.loss || !control.loss) {
    const tips = [
      ['样杯开始时刻', sample.start] as const,
      ['样杯结束时刻', sample.end] as const,
      ['对照杯开始时刻', control.start] as const,
      ['对照杯结束时刻', control.end] as const,
    ].filter(([, bracket]) => bracket.status !== 'ok').map(([label, bracket]) => `${label}：${bracket.reason}`)
    return {
      config, sample, control, net: null, decision: 'pending', headline: '待补测',
      summary: tips.join(' '), refs,
    }
  }

  const net: LossRange = [sample.loss[0] - control.loss[1], sample.loss[1] - control.loss[0]]
  const eps = 1e-9
  let decision: LeakDecision
  let headline: string
  let summary: string
  if (net[1] <= config.limit + eps) {
    decision = 'pass'
    headline = '可放行'
    summary = `扣除对照杯失重后，样杯净失重上限 ${fmt(net[1])} g 未超过渗漏限值 ${fmt(config.limit)} g。`
  } else if (net[0] > config.limit + eps) {
    decision = 'leak'
    headline = '判为渗漏'
    summary = `净失重下限 ${fmt(net[0])} g 已超过渗漏限值 ${fmt(config.limit)} g，按渗漏处理。`
  } else {
    decision = 'retest'
    headline = '失重区间跨限，需补测'
    summary = `净失重区间 ${fmt(net[0])}–${fmt(net[1])} g 跨过限值 ${fmt(config.limit)} g，请在起止时刻附近补称后重算。`
  }
  return { config, sample, control, net, decision, headline, summary, refs }
}

/** 放行引用当时的读数快照；读数被作废、删除或改值，放行即失效。 */
export function approvalValidity(readings: Reading[], current: Weighing[]): { valid: boolean; reason: string } {
  for (const ref of readings) {
    const row = current.find(item => item.id === ref.id)
    if (!row) return { valid: false, reason: `${cupNames[ref.cup]} ${ref.at} 的称重已不存在。` }
    if (row.voided) return { valid: false, reason: `${cupNames[ref.cup]} ${ref.at} 的称重已作废。` }
    if (row.grams !== ref.grams) return { valid: false, reason: `${cupNames[ref.cup]} ${ref.at} 的称重已变更。` }
  }
  return { valid: true, reason: '引用的称重均有效。' }
}

/** 同一杯同一时刻已登记且未作废时，视为同一次称重的重试，不重复登记。 */
export function duplicateWeighing(readings: Weighing[], cup: Cup, at: string, ignoreId = ''): Weighing | undefined {
  return readings.find(row => row.id !== ignoreId && row.cup === cup && row.at === at.trim() && !row.voided)
}

/** 试漏中不补水：杯重随时间只能下降。新读数若比先前轻或比之后重，说明中间补过水。 */
export function refillConflict(readings: Weighing[], cup: Cup, at: string, grams: number): Weighing | undefined {
  const target = toSeconds(at)
  if (target === undefined) return undefined
  for (const row of readings) {
    if (row.cup !== cup || row.voided) continue
    const time = toSeconds(row.at)
    if (time === undefined || time === target) continue
    if ((time < target && row.grams < grams) || (time > target && row.grams > grams)) return row
  }
  return undefined
}
