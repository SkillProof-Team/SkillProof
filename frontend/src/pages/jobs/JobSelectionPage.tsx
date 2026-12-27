import { formatDisplayText } from '../../lib/formatText'
import { useEffect, useState } from 'react'
import { getCatalog, type Catalog, type User } from '../../api'
import TopNav from '../../components/TopNav'
import { RoleReference } from '../../components/reports/RoleReference'
import '../../styles/app-shell.css'
import '../../styles/jobs.css'

const DEFAULT_VISIBLE_TOPICS = 6

type JobSelectionPageProps = {
  user: User
  logout: () => Promise<void>
  isLoggingOut: boolean
  accountError: string
  selectedRoleId: string | null
  onSelectRole: (roleId: string) => Promise<void>
  onStartAssessment: () => Promise<void>
  assessmentError: string
  isStarting: boolean
  onOpenHistory: () => void
  onOpenWrongbook?: () => void
  onOpenHome?: () => void
}

export default function JobSelectionPage({
  user, logout, isLoggingOut, accountError, selectedRoleId, onSelectRole, onStartAssessment, isStarting,
  assessmentError, onOpenHistory, onOpenWrongbook, onOpenHome,
}: JobSelectionPageProps) {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [selectingRoleId, setSelectingRoleId] = useState<string | null>(null)
  const [referenceRole, setReferenceRole] = useState<string | null>(null)
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const controller = new AbortController()
    getCatalog(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setCatalog(data)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : '岗位查询失败，请重试')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [retryCount])

  function retry() {
    setIsLoading(true)
    setError('')
    setRetryCount(retryCount + 1)
  }

  async function selectRole(roleId: string) {
    if (selectingRoleId || isLoggingOut || isStarting) return
    setSelectingRoleId(roleId)
    try {
      await onSelectRole(roleId)
    } finally {
      setSelectingRoleId(null)
    }
  }

  const selectedRole = catalog?.roles.find((role) => role.id === selectedRoleId && role.enabled === true)
  const navDisabled = isLoggingOut || selectingRoleId !== null || isStarting

  const collapsibleDimensions = selectedRole && catalog
    ? catalog.dimensions.filter((dimension) => (selectedRole.topics?.[dimension.id]?.length ?? 0) > DEFAULT_VISIBLE_TOPICS)
    : []
  const allExpanded =
    collapsibleDimensions.length > 0
    && collapsibleDimensions.every((dimension) => expandedTopics[`${selectedRole?.id}:${dimension.id}`])

  function toggleDimensionTopics(roleId: string, dimensionId: string) {
    const key = `${roleId}:${dimensionId}`
    setExpandedTopics((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  function toggleAllTopics() {
    if (!selectedRole || collapsibleDimensions.length === 0) return
    const nextValue = !allExpanded
    setExpandedTopics((prev) => {
      const next = { ...prev }
      for (const dimension of collapsibleDimensions) {
        next[`${selectedRole.id}:${dimension.id}`] = nextValue
      }
      return next
    })
  }

  return (
    <div className="app-shell jobs-page">
      <TopNav
        active="jobs"
        userName={user.name}
        onLogout={logout}
        isLoggingOut={isLoggingOut}
        disabled={navDisabled}
        onOpenHome={onOpenHome}
        onOpenHistory={onOpenHistory}
        onOpenWrongbook={onOpenWrongbook}
      />

      <main className="jobs-main">
        <div className="jobs-content">
          {accountError && <p className="jobs-alert" role="alert">{accountError}</p>}

          <div className="jobs-hero">
            <h1>选择目标岗位</h1>
            <p className="jobs-desc">选择岗位后，即可查看考点并开始测评。</p>
          </div>

          <section aria-label="岗位列表" aria-busy={isLoading}>
            {isLoading && (
              <div className="jobs-state-box">
                <p role="status">正在加载岗位…</p>
              </div>
            )}

            {error && (
              <div className="jobs-state-box jobs-state-error">
                <p role="alert">{error}</p>
                <button
                  className="jobs-btn-secondary"
                  type="button"
                  onClick={retry}
                  disabled={isLoading || isLoggingOut}
                >
                  重新加载
                </button>
              </div>
            )}

            {!isLoading && !error && catalog && (
              <>
                {catalog.roles.length === 0 && (
                  <div className="jobs-state-box">
                    <p role="status">暂无岗位数据，请稍后重新加载。</p>
                    <button
                      className="jobs-btn-secondary"
                      type="button"
                      onClick={retry}
                      disabled={isLoggingOut}
                    >
                      重新加载
                    </button>
                  </div>
                )}

                {catalog.roles.length > 0 && !catalog.roles.some((role) => role.enabled === true) && (
                  <p className="jobs-status-banner" role="status">目前暂无开放岗位。</p>
                )}

                {catalog.roles.length > 0 && (
                  <div className="jobs-workspace">
                    <div>
                      <div className="jobs-role-list">
                        {catalog.roles.map((role) => {
                          const isSelected = role.id === selectedRole?.id
                          const isDisabled = role.enabled !== true
                          const canSelect = !isDisabled && !navDisabled
                          return (
                            <article
                              className={`job-card${isSelected ? ' is-selected' : ''}${isDisabled ? ' is-disabled' : ''}`}
                              key={role.id}
                              onClick={() => {
                                if (canSelect) void selectRole(role.id)
                              }}
                            >
                              <div className="job-card-body">
                                <div className="job-card-info">
                                  <h2>{role.name}</h2>
                                  <p className="job-card-desc">{role.description}</p>
                                </div>
                                <div className="job-card-action">
                                  <button
                                    className={`job-select-btn${isSelected ? ' is-selected' : ''}${isDisabled ? ' is-closed' : ''}`}
                                    type="button"
                                    disabled={isDisabled || navDisabled}
                                    aria-pressed={isSelected}
                                    onClick={(event) => {
                                      event.stopPropagation()
                                      void selectRole(role.id)
                                    }}
                                  >
                                    {isDisabled
                                      ? '暂未开放'
                                      : selectingRoleId === role.id
                                        ? '选择中…'
                                        : isSelected
                                          ? '已选择'
                                          : '选择该岗位'}
                                  </button>
                                </div>
                              </div>
                            </article>
                          )
                        })}
                      </div>
                    </div>

                    {selectedRole && (
                      <div className="jobs-detail-pane">
                        <article className="jobs-detail-card" aria-label="已选岗位">
                          <div className="jobs-detail-header">
                            <div className="jobs-detail-intro">
                              <p className="jobs-selected-status" role="status">已选择：{selectedRole.name}</p>
                            </div>
                            <div className="jobs-detail-actions">
                              <button
                                className="jobs-btn-secondary jobs-ref-toggle"
                                type="button"
                                aria-expanded={referenceRole === selectedRole.id}
                                onClick={() => setReferenceRole(referenceRole === selectedRole.id ? null : selectedRole.id)}
                              >
                                查看六维参考
                              </button>
                              <button
                                className="jobs-btn-primary"
                                type="button"
                                disabled={navDisabled}
                                onClick={onStartAssessment}
                                aria-describedby="assessment-note"
                              >
                                {isStarting ? '正在创建或恢复测评…' : '开始/继续测评'}
                              </button>
                            </div>
                          </div>

                          {assessmentError && (
                            <p className="jobs-alert jobs-detail-alert" role="alert">{assessmentError}</p>
                          )}

                          {referenceRole === selectedRole.id && (
                            <div className="jobs-reference-box">
                              <RoleReference key={selectedRole.id} roleId={selectedRole.id} />
                            </div>
                          )}

                          <div className="jobs-dimensions-section">
                            <div className="jobs-dimensions-header">
                              <div>
                                <h3>六维能力与知识点</h3>
                                <p id="assessment-note" className="jobs-assessment-note">
                                  开始新测评；如有该岗位的进行中测评，将恢复已保存的答案。
                                </p>
                              </div>
                              {collapsibleDimensions.length > 0 && (
                                <button
                                  type="button"
                                  className="jobs-topics-all-toggle"
                                  aria-expanded={allExpanded}
                                  onClick={toggleAllTopics}
                                >
                                  {allExpanded ? '收起全部知识点' : '展开全部知识点'}
                                </button>
                              )}
                            </div>

                            {catalog.dimensions.length === 0 && (
                              <p className="jobs-empty-dims">暂无能力维度数据。</p>
                            )}

                            {catalog.dimensions.length > 0 && (
                              <dl className="job-dimensions">
                                {catalog.dimensions.map((dimension) => {
                                  const weight = selectedRole.id === 'backend' ? undefined : selectedRole.weights?.[dimension.id]
                                  const topics = selectedRole.topics?.[dimension.id] ?? []
                                  const key = `${selectedRole.id}:${dimension.id}`
                                  const isExpanded = Boolean(expandedTopics[key])
                                  const canCollapse = topics.length > DEFAULT_VISIBLE_TOPICS
                                  const visibleTopics = canCollapse && !isExpanded
                                    ? topics.slice(0, DEFAULT_VISIBLE_TOPICS)
                                    : topics
                                  const hiddenCount = topics.length - visibleTopics.length

                                  return (
                                    <div className="job-dimension-card" key={dimension.id}>
                                      <div className="job-dimension-top">
                                        <dt>{dimension.name}</dt>
                                        <div className="job-dimension-meta">
                                          {topics.length > 0 && (
                                            <span className="job-dimension-count">{topics.length}项考点</span>
                                          )}
                                          {weight !== undefined && (
                                            <dd className="job-dimension-weight">岗位权重 {weight}%</dd>
                                          )}
                                        </div>
                                      </div>
                                      <dd className="job-dimension-desc">{dimension.description}</dd>
                                      <dd className="job-dimension-topics">
                                        {visibleTopics.length > 0 ? (
                                          <>
                                            {visibleTopics.map((topic) => (
                                              <span className="job-topic-tag" key={topic}>{formatDisplayText(topic)}</span>
                                            ))}
                                            {canCollapse && (
                                              <button
                                                type="button"
                                                className="job-topic-toggle"
                                                aria-expanded={isExpanded}
                                                onClick={() => toggleDimensionTopics(selectedRole.id, dimension.id)}
                                              >
                                                {isExpanded ? '收起' : `展开其余${hiddenCount}项`}
                                              </button>
                                            )}
                                          </>
                                        ) : (
                                          <span className="job-topic-empty">暂无知识点</span>
                                        )}
                                      </dd>
                                    </div>
                                  )
                                })}
                              </dl>
                            )}
                          </div>
                        </article>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
