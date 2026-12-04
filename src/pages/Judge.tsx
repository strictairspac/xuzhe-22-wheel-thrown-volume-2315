import { useState } from 'react'
import { meta } from '../core/workspace'
import type { LeakConfig } from '../core/types'
import { configFields, evaluateLeak, fmt } from '../domain/leak'
import { Button } from '../library'
import { useWorkspace, workspace } from '../store'
import VerdictPanel from '../components/VerdictPanel'
import FieldInput from '../components/FieldInput'
import SectionHead from '../components/SectionHead'

export default function Judge() {
  const { leak, weighings, role } = useWorkspace()
  const [draft, setDraft] = useState<LeakConfig>({ ...leak })
  const [error, setError] = useState('')
  const evaluation = evaluateLeak(leak, weighings)
  const built = evaluateLeak(draft, weighings)
  const dirty = JSON.stringify(draft) !== JSON.stringify(leak)
  const configurable = role !== 'reader'

  function save() {
    setError(workspace.saveLeak(draft))
  }

  return <main>
    <SectionHead title={meta.modules[2]} hint="起止时刻没称到就用前后读数夹出；净失重上限未超限才放行。" />
    <div className="work-grid">
      <form className="panel" noValidate onSubmit={event => { event.preventDefault(); save() }}>
        <h2>试漏台设置</h2>
        <div className="form-grid compact">
          {configFields.map(field => <FieldInput key={field.key} field={field}
            value={(draft as Record<string, string | number>)[field.key] ?? ''}
            onValue={value => setDraft({ ...draft, [field.key]: value } as LeakConfig)} />)}
        </div>
        <div className="actions action-row">
          <Button primary type="submit" disabled={!configurable}>{meta.action}</Button>
          {dirty && <Button onClick={() => { setDraft({ ...leak }); setError('') }}>还原</Button>}
        </div>
        {error && <p className="feedback" role="alert">{error}</p>}
        {!configurable && <p>访客仅可查看已有结论。</p>}
        {!dirty && <p className="muted">设置与已保存的一致；净失重按台账中的读数实时重算。</p>}
      </form>
      <VerdictPanel evaluation={dirty ? built : evaluation} />
    </div>
    <section className="panel legend-panel">
      <h2>判定口径</h2>
      <ol className="inline-list">
        <li>两端杯重由当时读数确定；没称到则用前后两条读数夹出区间，缺一头就待补测。</li>
        <li>样杯失重减去对照杯失重得到净失重区间；试漏中不补水。</li>
        <li>净失重上限 ≤ {fmt(leak.limit)} g 才放行；区间跨限补测；下限超限判漏。</li>
      </ol>
    </section>
  </main>
}
