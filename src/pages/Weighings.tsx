import { useState } from 'react'
import { meta } from '../core/workspace'
import type { Weighing } from '../core/types'
import { duplicateWeighing, fmt, toSeconds, weighingFields } from '../domain/leak'
import { Button, StatusPill } from '../library'
import { useWorkspace, workspace } from '../store'
import FieldInput from '../components/FieldInput'
import SectionHead from '../components/SectionHead'

const blank = { cup: 'sample', at: '', grams: '', note: '' }

export default function Weighings() {
  const { weighings, role } = useWorkspace()
  const [form, setForm] = useState<Record<string, string>>({ ...blank })
  const [error, setError] = useState('')
  const [confirmId, setConfirmId] = useState('')
  const editable = role === 'operator'
  const duplicate = form.at.trim() ? duplicateWeighing(weighings, form.cup as 'sample' | 'control', form.at) : undefined

  const sorted = [...weighings].sort((a, b) => (toSeconds(a.at) ?? 0) - (toSeconds(b.at) ?? 0) || a.cup.localeCompare(b.cup))

  function submit() {
    const message = workspace.weigh(form as { cup: string; at: string; grams: string; note: string })
    setError(message)
    if (!message) setForm({ ...blank })
  }

  return <main>
    <SectionHead title={meta.modules[1]} hint="按杯登记称重时刻和重量。试漏中不补水；同一杯同一时刻的重试不重复登记。" />
    <div className="work-grid">
      <form className="panel" noValidate onSubmit={event => { event.preventDefault(); submit() }}>
        <h2>登记称重</h2>
        <div className="form-grid compact">
          {weighingFields.map(field => <FieldInput key={field.key} field={field} optionLabels={{ sample: '样杯', control: '对照杯' }}
            value={form[field.key] ?? ''} onValue={value => setForm({ ...form, [field.key]: String(value) })} />)}
        </div>
        <label className="field"><span>备注</span><textarea rows={2} value={form.note} onChange={event => setForm({ ...form, note: event.target.value })} /></label>
        {duplicate && <p className="feedback">这一杯在 {duplicate.at} 已有读数，保存会被视为重试而不再登记。</p>}
        <div className="actions action-row"><Button primary type="submit" disabled={!editable}>保存称重</Button></div>
        {error && <p className="feedback" role="alert">{error}</p>}
        {!editable && <p>请切换到录入员登记称重。</p>}
      </form>
      <section className="panel">
        <h2>称重读数</h2>
        <div className="table-scroll"><table aria-label="称重读数">
          <thead><tr><th scope="col">杯</th><th scope="col">时刻</th><th scope="col">重量</th><th scope="col">状态</th><th scope="col">备注</th>{editable && <th scope="col">操作</th>}</tr></thead>
          <tbody>{sorted.map((row: Weighing) => <tr key={row.id} className={row.voided ? 'voided' : undefined}>
            <th scope="row">{row.cup === 'sample' ? '样杯' : '对照杯'}</th><td><code>{row.at}</code></td>
            <td>{fmt(row.grams)} g</td><td>{row.voided ? <StatusPill tone="warn">已作废</StatusPill> : <StatusPill tone="good">有效</StatusPill>}</td>
            <td>{row.note || '—'}</td>
            {editable && <td>{!row.voided && (confirmId === row.id
              ? <Button className="small-button" onClick={() => { const message = workspace.voidWeigh(row.id); setError(message); setConfirmId('') }}>确认作废</Button>
              : <Button className="small-button" onClick={() => setConfirmId(row.id)}>作废</Button>)}</td>}
          </tr>)}</tbody>
        </table></div>
        {!sorted.length && <div className="empty">还没有称重读数。</div>}
      </section>
    </div>
  </main>
}
