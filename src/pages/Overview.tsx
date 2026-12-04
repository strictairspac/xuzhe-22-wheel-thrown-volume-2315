import { Link } from 'react-router-dom'
import { meta } from '../core/workspace'
import { approvalValidity, evaluateLeak, fmt, lossText } from '../domain/leak'
import { useWorkspace } from '../store'
import { StatusPill } from '../library'

export default function Overview() {
  const { weighings, approvals, leak } = useWorkspace()
  const evaluation = evaluateLeak(leak, weighings)
  const valid = approvals.filter(row => approvalValidity(row.readings, weighings).valid).length
  return <main>
    <section className="hero">
      <div className="hero-copy">
        <span className="hero-kicker">{meta.direction}</span>
        <h1>{meta.title.split('·').at(-1)}</h1>
        <p>{meta.intro}</p>
        <div className="actions">
          <Link className="app-link" to="/judge">{meta.modules[2]} →</Link>
          <Link to="/weighings">{meta.modules[1]}</Link>
        </div>
      </div>
      <div className="hero-figure">
        <span className="hero-kicker">当前判定</span>
        <h2 className="hero-verdict">{evaluation.headline}</h2>
        <dl className="hero-metrics">
          <div><dt>样杯失重</dt><dd>{lossText(evaluation.sample.loss)}</dd></div>
          <div><dt>对照杯失重</dt><dd>{lossText(evaluation.control.loss)}</dd></div>
          <div><dt>净失重</dt><dd>{lossText(evaluation.net)}</dd></div>
        </dl>
        <StatusPill tone={evaluation.decision === 'pass' ? 'good' : evaluation.decision === 'pending' ? 'neutral' : 'warn'}>
          {evaluation.decision === 'pass' ? '可放行' : evaluation.decision === 'leak' ? '判漏' : evaluation.decision === 'retest' ? '补测' : '待补测'}
        </StatusPill>
        <p className="hero-note">{evaluation.summary}</p>
      </div>
    </section>
    <div className="overview-grid">
      <section className="panel"><h2>今日工作</h2><p>{meta.scenario}</p><ol className="inline-list">{meta.playbook.slice(0, 4).map(step => <li key={step}>{step}</li>)}</ol></section>
      <section className="panel"><h2>台账进度</h2><p>{weighings.filter(row => !row.voided).length} 条有效{meta.unit} · {approvals.length} 份放行 · 其中 {valid} 份引用读数仍有效</p>
        <p>渗漏限值 {fmt(leak.limit)} g · 留边 {fmt(leak.freeboard)} mm · 液面 {fmt(leak.area)} cm²</p>
        <Link className="app-link" to="/ledger">查看{meta.modules[3]}</Link>
      </section>
    </div>
  </main>
}
