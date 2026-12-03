# SkillProof v2.0 验收汇总与多人并发提交验证报告

对应 [Issue #84](https://github.com/SkillProof-Team/SkillProof/issues/84)。验收日期：2026-12-03；基线提交：`main` `69eba28b13c161af73b0651e924006627af364a6`（含已合并 PR `#69`、`#70`、`#72`、`#73`、`#74`、`#86`、`#89`、`#90`、`#92`）；题库版本：`0.1.6`（548 题）。

验证环境：本地演示配置（FastAPI + Uvicorn + Vite + 临时 SQLite WAL 模式，macOS，Python 3.13，Node v24.15.0，Chromium `390 × 844`）。

## 1. v2.0 各模块验收状态汇总

| 任务 | 内容与负责人 | 当前状态 | 证据与说明 |
|---|---|---|---|
| `#64` / `#68` | 548 题正式题库导入与四岗位兼容性（付熙瑜、冯皙丹） | 通过 | PR `#70`、`#74` 已合入；见 [题库兼容性验证](issue-68-question-bank-compatibility.md) 与 [题库同步说明](question-bank-sync.md) |
| `#65` | 开放前端、算法、测开与后端四岗位测评（李宛霖） | 通过 | PR `#72` 已合入，四岗位配额与差异化权重生效 |
| `#66` | 错题本收集与错题重练（王斯语） | 通过 | PR `#69` 已合入；见 [错题本验证记录](wrongbook.md) |
| `#67` | 六维个人画像与同岗位群体雷达图对比（常嶅阳） | 通过 | PR `#73` 已合入；见 [群体参考验证](issue-67-population.md) |
| `#83` | 交卷后整卷回看与只看错题筛选（付熙瑜） | 通过 | PR `#90` 已合入，快照隔离与旧快照兼容已通过自动化测试 |
| `#85` | 四岗位预设六维基准与选岗预览（常嶅阳） | 通过 | PR `#89` 已合入，虚拟样本权重已调整为 10；见 [四岗位预设参考](issue-85-role-baselines.md) |
| `#81` | 选岗、保存答案、刷新及重登继续测评（李宛霖） | 通过 | PR `#88` 已合入；含 `issue-81-assessment-resume.md` 与 12 张截图 |
| `#82` | 错题收集、重练、掌握状态与原报告保留（王斯语） | 已实测待 Review | PR `#91` 四项 CI 全绿，等待队友 Review 后合并；含 `issue-82-wrongbook-acceptance.md` 与 11 张截图 |
| `#80` | 核对 v2.0 API 契约并约定维护流程（冯皙丹） | 未执行（进行中） | Issue `#80` 仍为 Open，尚未提交 PR |
| `#84` | 三账号同时保存提交与 390 px 抽查汇总（王绥源） | 通过 | 见下文并发实测、移动端抽查及 `evidence/issue-84/` 证据目录 |

## 2. 自动化测试与 CI 基线结果

- **来源**：GitHub Actions [Run #46906919040](https://github.com/SkillProof-Team/SkillProof/actions/runs/46906919040)（对应验收时 `main` 基线提交 `69eba28`）及本分支新增并发测试本地实测。
- **后端（`backend-checks`）**：`main` 基线 202 项测试全部通过，Ruff 与依赖检查通过；`backend/app/` 语句覆盖率 `94.14%`（门槛 ≥ 90%）、分支覆盖率 `84.28%`（门槛 ≥ 80%）。本分支新增 1 项三账号并发提交测试并通过。
- **前端（`frontend-checks`）**：ESLint、TypeScript 类型检查与构建通过；13 个测试文件 92 项单元测试全部通过；逻辑层语句覆盖率 `92.31%`（门槛 ≥ 85%）、分支覆盖率 `94.53%`（门槛 ≥ 80%）；前端整体语句覆盖率 `63.93%`。
- **前后端集成（`integration-checks`）**：真实 HTTP 直连集成测试通过。
- **必测清单（`qa-checks`）**：上述 CI 运行检出的是 PR #92 合并提交 `ae7c147`，仅验证了 Issue #87 的 1 条必测用例（测试文档链接检查）。本 PR（#84）的必测清单由本分支 CI 单独验证，包含并发提交测试和测试文档链接检查共 2 条。

## 3. 三账号同岗位并发保存与提交实测

复现脚本已固化至 `backend/tests/test_concurrent_submission.py`，另在独立 Uvicorn + 临时 SQLite 演示环境完成真实时间窗口测量（原始结果见 [concurrent-submit-results.json](evidence/issue-84/concurrent-submit-results.json)）。

- **基线核对**：三账号各自选择 `backend` 岗位生成 18 题测评后，提交前调用 `GET /api/roles/backend/population` 返回 HTTP `200`（`18.10 ms`），`sampleCount = 0`、`source = "preset"`、`weight = 10`。
- **同步并发执行**：通过 `threading.Barrier(3)` 将三账号的答案保存（`02:28:15.084Z`–`02:28:15.096Z`）与交卷请求（`02:28:15.096Z`–`02:28:15.120Z`）对齐到同一时间窗口，全部请求返回 HTTP `200`，未出现 SQLite 锁竞争报错。

| 账号 | 保存状态 / 耗时 | 提交状态 / 耗时 | 综合分（答对题数） | 报告读取 / 耗时 | 整卷回看 / 耗时 |
|---|---|---|---|---|---|
| `demo-concurrent-1@example.com` | `200` / `7.99 ms` | `200` / `7.81 ms` | `20.83`（`4 / 18`） | `200` / `4.19 ms` | `200` / `6.06 ms` |
| `demo-concurrent-2@example.com` | `200` / `11.25 ms` | `200` / `10.96 ms` | `8.33`（`1 / 18`） | `200` / `2.50 ms` | `200` / `9.25 ms` |
| `demo-concurrent-3@example.com` | `200` / `9.60 ms` | `200` / `22.73 ms` | `29.17`（`5 / 18`） | `200` / `11.71 ms` | `200` / `5.80 ms` |

- **样本增量确认**：并发提交完成后再次查询 `GET /api/roles/backend/population`，返回 HTTP `200`（`10.53 ms`），`sampleCount` 由 `0` 增至 `3`（增量 `+3`），`source` 切换为 `weighted`（`weight = 10`）。

## 4. 390 px 视口提交到报告流转抽查

在 Chromium `390 × 844` 视口下从零注册账号，选「后端开发」完成全部 18 题作答、保存并提交，跳转报告页后依次展开「切换为群体对比」与「查看本次作答（只看错题）」，结构化测量数据见 [mobile-390-check.json](evidence/issue-84/mobile-390-check.json)。

- **功能与一致性结果**：提交后直接打开同 ID 报告页，综合分 `20.83`、答对 `5 / 18`；群体对比显示 `有效样本数：1` 与预设加权说明；整卷回看「全部题目」18 道、切到「只看错题」显示 13 道（与 `18 - 5` 一致）。
- **页面布局与异常核查**：四个阶段页面均未发生外层横向溢出（`scrollWidth = 390`，`clientWidth = 390`，`pageErrors = 0`）。发现两处轻微问题：① 群体对比表在窄屏下依赖容器内部横向滚动查看最右侧“差值”列，表头右侧标题略有裁剪且缺少底部滚动提示；② 开发环境控制台出现 1 条 React 兄弟组件重复 `key` 警告（`ResultPage.tsx` 中 `AttemptReview` 与 `LearningRecommendations` 共用同一 `attemptId` 作为 `key`，不影响界面渲染和功能，另 1 条 401 为未登录首次查询 `/api/auth/me` 的预期响应）。

| 提交前确认（18/18 已保存） | 能力画像报告概览 | 群体对比视图 | 整卷回看（只看错题 13 题） |
|---|---|---|---|
| ![提交前页面](evidence/issue-84/01-mobile-390-before-submit.png) | ![报告概览](evidence/issue-84/02-mobile-390-report.png) | ![群体对比](evidence/issue-84/03-mobile-390-population.png) | ![整卷回看](evidence/issue-84/04-mobile-390-attempt-review.png) |

## 5. 现场演示前待留意事项

1. **待收口 PR 与文档单**：演示前需确认 [PR #91](https://github.com/SkillProof-Team/SkillProof/pull/91)（`#82`）完成合并，并跟进 `#80`（v2.0 API 契约核对）补齐接口文档；[PR #88](https://github.com/SkillProof-Team/SkillProof/pull/88)（`#81`）已合入。
2. **演示前清理数据库**：按 `#85` 当前口径，无实测样本时显示岗位预设（虚拟样本权重 `10`）；若现场需要演示「实测样本 `0 → 1`」的变化过程，需提前重置演示数据库，避免沿用预演残留数据。
3. **继续测评落点说明**：刷新或退出重新登录恢复进行中测评时，已保存的选项和进度会完整保留，但页面固定打开在第 1 题，可点击答题卡直接跳回对应题号。
4. **窄屏表格演示注意**：390 px 窄屏页面整体不溢出，但「个人与同岗位群体六维对比」表需要左右滑动容器才能查看“差值”列，现场展示群体数据对比建议优先使用桌面端宽度。
