import { expect, test } from '@playwright/test'
import { completeAllQuestionsAndSubmit, registerViaUi, startAssessmentForRole, uniqueEmail } from './helpers.ts'

test('错题本末页唯一一题标记掌握后，刷新期间不能跳回已消失的末页', async ({ page }) => {
  await registerViaUi(page, { email: uniqueEmail('wrongbook-pages'), name: '错题分页测试同学' })
  await startAssessmentForRole(page, '测试开发')
  const list = page.getByRole('region', { name: '错题列表' })
  const count = list.getByRole('status')
  const records = list.locator('.wb-record')
  const mark = page.getByRole('button', { name: '标记为已掌握' })

  // 单选题可能答对，按真实交卷结果补足 21 道，多余的先标记掌握。
  let total = 0
  for (let round = 0; round < 4 && total < 21; round++) {
    if (round > 0) {
      await page.getByRole('button', { name: '历史测评记录', exact: true }).click()
      await page.getByRole('button', { name: '复测该岗位' }).click()
    }
    await completeAllQuestionsAndSubmit(page)
    await page.getByRole('button', { name: '查看错题本' }).click()
    await expect(count).toHaveText(/共\d+条/)
    total = Number((await count.innerText()).slice(1, -1))
  }
  expect(total, '四次交卷后仍不足 21 道待复习错题').toBeGreaterThanOrEqual(21)
  for (let n = total; n > 21; n--) {
    await records.first().click()
    await mark.click()
    await expect(count).toHaveText(`共${n - 1}条`)
  }
  await list.getByRole('button', { name: '下一页' }).click()
  await expect(records).toHaveCount(1)
  const stem = await records.first().locator('strong').innerText()
  await records.first().click()
  const detail = page.getByRole('region', { name: '错题详情' })
  await expect(detail.getByRole('heading', { name: stem })).toBeVisible()
  await page.reload()
  await expect(detail.getByRole('heading', { name: stem })).toBeVisible()
  await expect(records).toHaveCount(1)
  await expect(records.first()).toHaveAttribute('aria-pressed', 'true')

  // 只延迟第一页请求，返回值仍由后端生成。
  const firstPage = (url: URL) => url.pathname.endsWith('/api/wrong-questions') && url.searchParams.get('offset') === '0'
  let release!: () => void
  const waiting = new Promise<void>((resolve) => { release = resolve })
  await page.route(firstPage, async (route) => {
    await waiting
    await route.continue()
  }, { times: 1 })
  try {
    await Promise.all([
      page.waitForRequest((request) => firstPage(new URL(request.url()))),
      mark.click(),
    ])
    await expect(list.getByRole('button', { name: '下一页', disabled: false })).toHaveCount(0)
  } finally {
    release()
  }
  await expect(count).toHaveText('共20条')
  await expect(records).toHaveCount(20)
  await expect(list.getByRole('navigation', { name: '错题分页' })).toBeHidden()
  await page.reload()
  await expect(records).toHaveCount(20)
  await expect(detail.getByRole('heading', { name: '选择一道错题' })).toBeVisible()
})
