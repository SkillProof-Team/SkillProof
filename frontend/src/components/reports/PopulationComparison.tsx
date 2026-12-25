import { useEffect, useState } from 'react'
import { apiRequest } from '../../api'
import type { ReportDimension } from '../../types/report'
import { DIMENSION_ORDER, scoreText } from '../../lib/reportUtils'
import { DimensionBars } from './DimensionBars'
import { RadarChart } from './RadarChart'

type Population = {
  roleId: string
  sampleCount: number
  source: 'preset' | 'weighted' | 'samples'
  vector: Record<string, number>
  weight: number
}

export function PopulationComparison({ roleId, dimensions }: {
  roleId: string; dimensions: ReportDimension[]
}) {
  const [compare, setCompare] = useState(false)
  const [reload, setReload] = useState(0)
  const [state, setState] = useState<{ roleId: string; data?: Population; error?: string }>()
  useEffect(() => {
    const controller = new AbortController()
    apiRequest<Population>(`/roles/${encodeURIComponent(roleId)}/population`, {
      signal: controller.signal, authenticated: true,
    }).then((data) => {
      if (controller.signal.aborted) return
      if (data.roleId !== roleId || !Number.isInteger(data.sampleCount) || data.sampleCount < 0 ||
        !['preset', 'weighted', 'samples'].includes(data.source) ||
        !data.vector || DIMENSION_ORDER.some((id) => !Number.isFinite(data.vector[id]) ||
          data.vector[id] < 0 || data.vector[id] > 100)) throw new Error('群体数据格式无效')
      setState({ roleId, data })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ roleId, error: error instanceof Error ? error.message : '加载失败' })
    })
    return () => controller.abort()
  }, [roleId, reload])
  const data = state?.roleId === roleId ? state.data : undefined
  return <div className="result-profile">
    <div className="result-profile__header">
      <h2 className="result-section__title" id="result-charts-title">六维知识表现</h2>
      <button type="button" className="result-compare-toggle" aria-pressed={compare}
        onClick={() => setCompare(!compare)}>{compare ? '切换为个人画像' : '切换为群体对比'}</button>
    </div>
    <div className="result-charts">
      <RadarChart dimensions={dimensions} reference={compare && data ? data.vector : undefined} showCaption={false} />
      <DimensionBars dimensions={dimensions} />
    </div>
    <p className="result-profile__note">维度分 = 该维度答对题数 ÷ 题数 × 100</p>
    {compare && !data && (state?.roleId === roleId && state.error
      ? <p role="alert">{state.error} <button onClick={() => { setState(undefined); setReload(reload + 1) }}>重试</button></p>
      : <p role="status">正在加载同岗位群体参考…</p>)}
    {compare && data && <div className="result-profile__comparison">
      <p>紫色实线指个人得分，橙色虚线指同岗位群体参考。</p>
      <p>有效样本数：{data.sampleCount}。{data.source === 'preset' ? '预设基准（暂无有效用户）'
        : data.source === 'weighted' ? `含预设权重的群体参考值（虚拟样本权重 ${data.weight}）` : '仅由真实样本计算的均值'}。</p>
      {data.sampleCount > 0 && <p>每人计入最新一次有效结果，本人也参与统计。</p>}
      <div className="result-table-wrap"><table className="result-table">
        <caption className="result-visually-hidden">个人与同岗位群体六维对比</caption>
        <thead><tr><th>维度</th><th>个人得分</th><th>群体参考</th><th>差值（个人减群体）</th></tr></thead>
        <tbody>{dimensions.map((d) => {
          const delta = d.score - data.vector[d.id]
          return <tr key={d.id}><th scope="row">{d.name}</th><td>{scoreText(d.score)}</td>
            <td>{scoreText(data.vector[d.id])}</td><td>{delta > 0 ? '+' : ''}{scoreText(delta)}</td></tr>
        })}</tbody>
      </table></div>
    </div>}
  </div>
}
