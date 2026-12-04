import type { Cup, LeakEvaluation } from '../core/types'
import { cupNames, decisionLabels, decisionTones, fmt, lossText, pointText } from '../domain/leak'
import { StatusPill } from '../library'

function CupCard({ cup, result }: { cup: Cup; result: LeakEvaluation['sample'] }) {
  return <section className="panel cup-card">
    <div className="cup-title"><h2>{cupNames[cup]}</h2>
      <StatusPill tone={result.loss ? 'neutral' : 'warn'}>{result.loss ? '已夹出' : '待补测'}</StatusPill></div>
    <dl className="cup-loss">
      <div><dt>开始时刻</dt><dd>{pointText(result.start.range)}</dd><small>{result.start.reason}</small></div>
      <div><dt>结束时刻</dt><dd>{pointText(result.end.range)}</dd><small>{result.end.reason}</small></div>
      <div><dt>失重</dt><dd>{lossText(result.loss)}</dd><small>{result.loss ? '结束杯重减开始杯重' : '两端均需夹出'}</small></div>
    </dl>
  </section>
}

export default function VerdictPanel({ evaluation }: { evaluation: LeakEvaluation }) {
  const { config, sample, control, net, decision } = evaluation
  return <div className="verdict-stack" data-testid="verdict">
    <section className="panel">
      <div className="verdict-head">
        <div>
          <span className="hero-kicker">{config.sampleCup} · 留边 {fmt(config.freeboard)} mm · 液面 {fmt(config.area)} cm²</span>
          <h2>{evaluation.headline}</h2>
          <p>{evaluation.summary}</p>
        </div>
        <StatusPill tone={decisionTones[decision]}>{decisionLabels[decision]}</StatusPill>
      </div>
      <dl className="metrics">
        <div className="metric"><dt>样杯失重</dt><dd><strong>{lossText(sample.loss)}</strong><small>{pointText(sample.start.range)} → {pointText(sample.end.range)}</small></dd></div>
        <div className="metric"><dt>对照杯失重</dt><dd><strong>{lossText(control.loss)}</strong><small>同液面面积对照</small></dd></div>
        <div className="metric"><dt>净失重</dt><dd><strong>{lossText(net)}</strong><small>样杯 − 对照杯，渗漏限值 {fmt(config.limit)} g</small></dd></div>
      </dl>
    </section>
    <div className="cup-pair"><CupCard cup="sample" result={sample} /><CupCard cup="control" result={control} /></div>
    <section className="panel">
      <h2>引用读数</h2>
      {evaluation.refs.length
        ? <ul className="ref-list">{evaluation.refs.map(ref => <li key={ref.id}>
          <span>{cupNames[ref.cup]}</span><code>{ref.at}</code><strong>{fmt(ref.grams)} g</strong>
        </li>)}</ul>
        : <p>当前没有可引用的读数。请先在称重登记中补录。</p>}
    </section>
  </div>
}
