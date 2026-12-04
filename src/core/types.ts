export type InputValue = string | number
export type Field = { key: string; label: string; type: 'number' | 'text' | 'select' | 'time'; unit?: string; min?: number; max?: number; step?: number; options?: string[] }
export type Tone = 'good' | 'warn' | 'neutral'

export type Role = 'operator' | 'reviewer' | 'reader'
export type Cup = 'sample' | 'control'

export type Weighing = { id: string; cup: Cup; at: string; grams: number; voided: boolean; note: string }
export type LeakConfig = {
  sampleCup: string
  controlCup: string
  freeboard: number
  area: number
  startAt: string
  endAt: string
  limit: number
}
export type Reading = { id: string; cup: Cup; at: string; grams: number }
export type WeightRange = [number, number]
export type Bracket = { status: 'ok' | 'pending'; range: WeightRange | null; refs: Reading[]; reason: string; exact: boolean }
export type LossRange = [number, number]
export type LeakDecision = 'pass' | 'leak' | 'retest' | 'pending'
export type CupResult = { start: Bracket; end: Bracket; loss: LossRange | null }
export type LeakEvaluation = {
  config: LeakConfig
  sample: CupResult
  control: CupResult
  net: LossRange | null
  decision: LeakDecision
  headline: string
  summary: string
  refs: Reading[]
}

export type Approval = {
  id: string
  at: string
  note: string
  config: LeakConfig
  sampleLoss: LossRange
  controlLoss: LossRange
  netLoss: LossRange
  limit: number
  readings: Reading[]
}

export type State = { role: Role; leak: LeakConfig; weighings: Weighing[]; approvals: Approval[] }
