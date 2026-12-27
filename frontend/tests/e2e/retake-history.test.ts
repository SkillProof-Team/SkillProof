import { expect, test } from '@playwright/test'
import {
  attachFailureDiagnostics,
  completeAllQuestionsAndSubmit,
  registerViaUi,
  startAssessmentForRole,
  trackPageDiagnostics,
  uniqueEmail,
} from './helpers.ts'

test.describe('桌面端同岗位复测与历史对比回归', () => {
  test('同岗位再次测评及历史结果对比', async ({ page }, testInfo) => {
    const readLogs = trackPageDiagnostics(page)
    let failed = false
    try {
      const email = uniqueEmail('retake-history')
      await registerViaUi(page, { email, name: '历史对比测试同学' })

      // 第一次测评（前端开发）
      await startAssessmentForRole(page, '前端开发')
      const firstReportId = await completeAllQuestionsAndSubmit(page)
      await expect(page.getByRole('heading', { name: '前端开发 · 能力画像' })).toBeVisible()

      // 进入历史页确认只有 1 条记录，并通过“复测该岗位”开始第二次同岗位测评
      await page.getByRole('button', { name: '查看历史测评记录' }).click()
      await expect(page).toHaveURL(/\/history$/)
      await expect(page.getByRole('heading', { name: '历次测评与复测对比' })).toBeVisible()
      await expect(page.getByRole('status')).toContainText('共 1 条记录')
      await expect(page.getByText('该岗位只有一次可对比的已提交记录，完成一次复测后即可对比两次结果。')).toBeVisible()

      const record = page.getByRole('article')
      await expect(record.getByRole('button', { name: '查看结果' })).toBeVisible()
      await expect(record.getByText(/抽题蓝图/)).toBeHidden()
      await record.getByText('记录详情', { exact: true }).click()
      await expect(record.getByText(/抽题蓝图/)).toBeVisible()

      await page.getByRole('button', { name: '复测该岗位' }).click()
      await expect(page).toHaveURL(/\/attempts\/[^/]+$/)
      await expect(page.getByRole('heading', { name: '能力测评' })).toBeVisible()

      const secondReportId = await completeAllQuestionsAndSubmit(page)
      expect(secondReportId).not.toBe(firstReportId)

      // 返回历史页，勾选同岗位两条已提交记录进行六维结果对比
      await page.getByRole('button', { name: '查看历史测评记录' }).click()
      await expect(page).toHaveURL(/\/history$/)
      await expect(page.getByRole('status')).toContainText('共 2 条记录')

      const compareCheckboxes = page.getByRole('checkbox', { name: '加入对比' })
      await expect(compareCheckboxes).toHaveCount(2)
      await compareCheckboxes.nth(0).check()
      await expect(page.getByText('已选择 1 条，再选择一条同岗位的已提交记录进行对比。')).toBeVisible()
      await compareCheckboxes.nth(1).check()

      const compareSection = page.locator('section.history-compare')
      await expect(compareSection.getByText(/较早：/)).toBeVisible()
      await expect(compareSection.getByText(/较晚：/)).toBeVisible()

      const compareTable = compareSection.getByRole('table', { name: '两次测评各维度得分与差值' })
      await expect(compareTable.getByRole('columnheader', { name: '差值' })).toBeVisible()
      for (const dim of ['程序设计', '算法基础', '数据库', '计算机网络', '操作系统', '软件工程']) {
        await expect(compareTable.getByRole('rowheader', { name: dim })).toBeVisible()
      }

      await page.getByRole('combobox', { name: '状态' }).selectOption('in_progress')
      await expect(page.getByText('当前筛选条件下没有记录')).toBeVisible()
      await expect(compareTable).toBeHidden()
      await page.getByRole('button', { name: '清除筛选' }).click()
      await expect(compareCheckboxes.first()).not.toBeChecked()
      await compareCheckboxes.first().check()
      await compareCheckboxes.last().check()
      await expect(compareTable).toBeVisible()

      // 清空对比选择后恢复初始引导文案
      await compareSection.getByRole('button', { name: '清空选择' }).click()
      await expect(compareSection.getByText(/勾选两条.*同岗位、已提交.*的记录/)).toBeVisible()

      await page.setViewportSize({ width: 320, height: 640 })
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
      await page.getByRole('button', { name: '查看结果' }).last().click()
      await expect(page.getByRole('heading', { name: '前端开发 · 能力画像' })).toBeInViewport()
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
      await expect(page.getByRole('region', { name: '总分概览' })).toBeInViewport()
    } catch (error) {
      failed = true
      throw error
    } finally {
      await attachFailureDiagnostics(testInfo, [{ label: 'desktop', read: readLogs }], failed)
    }
  })
})
