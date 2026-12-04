import { useState } from 'react'
import { Link } from 'react-router-dom'
import { meta, rowTime } from '../core/workspace'
import type { Approval, Weighing } from '../core/types'
import { approvalValidity, cupNames, evaluateLeak, fmt, lossText } from '../domain/leak'
import { Button, StatusPill } from '../library'
import { useWorkspace, workspace } from '../store'
import SectionHead from '../components/SectionHead'

export function exportApproval(approval: Approval, valid: boolean, reason: string) {
  const payload = {
    workspace: meta.title,
    approval: {
      id: approval.id, at: approval.at, config: approval.config,
      sampleLoss: approval.sampleLoss, controlLoss: approval.controlLoss,
      netLoss: approval.netLoss, limit: approval.limit,
      readings: approval.readings, valid, reason,
    },
  }
  const text = JSON.stringify(payload, null, 2)
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }))
  const anchor = Object.assign(document.createElement('a'), {
    href: url, download: meta.slug + '-approval-' + approval.id.slice(0, 8) + '.json',
  })
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function LedgerTable({ approvals, weighings, role, selected, onSelect }: {
  approvals: Approval[]; weighings: Weighing[]; role: string
  selected: string; onSelect: (id: string) => void
}) {
  return <div className="table-scroll ledger-table"><table aria-label="放行台账">
    <thead><tr>
      <th scope="col">时间</th><th scope="col">样杯失重</th><th scope="col">对照失重</th><th scope="col">净失重</th>
      <th scope="col">引用读数</th><th scope="col">状态</th><th scope="col">操作</th>
    </tr></thead>
    <tbody>{approvals.map(row => {
      const status = approvalValidity(row.readings, weighings)
      return <tr key={row.id} className={selected === row.id ? 'selected' : undefined}>
        <th scope="row">{rowTime(row.at)}</th>
        <td>{lossText(row.sampleLoss)}</td>
        <td>{lossText(row.controlLoss)}</td>
        <td>{lossText(row.netLoss)}</td>
        <td><span className="ref-inline">{row.readings.map(ref => `${cupNames[ref.cup]} ${ref.at} ${fmt(ref.grams)}`).join('；')}</span></td>
        <td>
          <StatusPill tone={status.valid ? 'good' : 'warn'}>{status.valid ? '有效' : '失效'}</StatusPill>
          {!status.valid && <small className="ref-inline">{status.reason}</small>}
        </td>
        <td><div className="actions">
          <Button className="small-button" onClick={() => onSelect(row.id)}>查看</Button>
          <Button className="small-button" disabled={role === 'reader'} onClick={() => exportApproval(row, status.valid, status.reason)}>导出</Button>
        </div></td>
      </tr>
    })}</tbody>
  </table></div>
}

export default function Ledger() {
  const { approvals, weighings, role, leak } = useWorkspace()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [selected, setSelected] = useState('')
  const evaluation = evaluateLeak(leak, weighings)
  const canApprove = role === 'reviewer' && evaluation.decision === 'pass' && !!evaluation.net
  const active = approvals.find(row => row.id === selected) ?? approvals[0]

  function approve() {
    if (!evaluation.net || !evaluation.sample.loss || !evaluation.control.loss) return
    setError(workspace.approve({
      config: evaluation.config,
      sampleLoss: evaluation.sample.loss,
      controlLoss: evaluation.control.loss,
      netLoss: evaluation.net,
      limit: evaluation.config.limit,
      readings: evaluation.refs,
      note: note.trim(),
    }))
  }

  return <main>
    <SectionHead title={meta.modules[3]} hint="放行保存当时的读数快照。共用读数作废后，引用它的放行失效；补测后重算。" />
    <div className="ledger-stack">
      <section className="panel">
        <div className="verdict-head">
          <div>
            <h2>当前判定</h2>
            <p>{evaluation.headline} · 净失重 <strong>{lossText(evaluation.net)}</strong> · 限值 {fmt(leak.limit)} g</p>
          </div>
          <StatusPill tone={evaluation.decision === 'pass' ? 'good' : evaluation.decision === 'pending' ? 'neutral' : 'warn'}>
            {evaluation.decision === 'pass' ? '可放行' : evaluation.decision === 'leak' ? '判漏' : evaluation.decision === 'retest' ? '补测' : '待补测'}
          </StatusPill>
        </div>
        <div className="approve-bar">
          <label className="field grow"><span>放行说明</span>
            <input value={note} onChange={event => setNote(event.target.value)}
              disabled={role !== 'reviewer' || !canApprove}
              placeholder={canApprove ? '记录本次试漏与补测情况' : '仅净失重上限未超限时可放行'} />
          </label>
          <Button primary disabled={!canApprove} onClick={approve}>{meta.handoff}</Button>
        </div>
        {!canApprove && <p>{role !== 'reviewer' ? '请切换到复核员放行。' : evaluation.summary}</p>}
        {error && <p className="feedback" role="alert">{error}</p>}
      </section>
      <section className="panel">
        <h2>放行台账</h2>
        {approvals.length
          ? <LedgerTable approvals={approvals} weighings={weighings} role={role} selected={selected} onSelect={setSelected} />
          : <p className="muted">暂无放行记录。</p>}
        {active && <div className="approval-detail">
          <div className="verdict-head">
            <h3>当时读数快照 · {rowTime(active.at)}</h3>
            <span className="muted">{active.note || '—'}</span>
          </div>
          <ul className="ref-list">{active.readings.map(ref => <li key={ref.id}>
            <span>{cupNames[ref.cup]}</span><code>{ref.at}</code><strong>{fmt(ref.grams)} g</strong>
          </li>)}</ul>
          {!approvalValidity(active.readings, weighings).valid
            && <p className="feedback">这条放行已失效，但当时的读数仍按快照保留；补测后重算并重新放行。</p>}
        </div>}
        {!approvals.length && <p><Link className="app-link" to="/judge">前往{meta.modules[2]}</Link></p>}
      </section>
    </div>
  </main>
}
