import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { QuestionStem } from '../src/components/QuestionStem'

test('separates JavaScript comparisons and preserves their literal text', () => {
  const { container } = render(<QuestionStem stem="在 JavaScript 中，令 x = '5'。依次计算 x == 5 和 x === 5。" />)
  expect([...container.querySelectorAll('code')].map(el => el.textContent)).toEqual(["x = '5'", 'x == 5', 'x === 5'])
})

test('highlights ordered comparisons in programming questions', () => {
  const { container } = render(<QuestionStem stem="在 JavaScript 中，3 < 2 < 1 的输出是什么？a > b 何时成立？" />)
  expect([...container.querySelectorAll('code')].map(el => el.textContent)).toEqual(['3 < 2 < 1', 'a > b'])
})

test('keeps localized paths and escaped literals inside highlighted code', () => {
  const command = 'git add 报告.txt'
  const code = String.raw`print("He said \"版本 1\"")`
  const { container } = render(<QuestionStem stem={'先执行 ' + command + '，再执行 ' + code + '。'} />)
  expect([...container.querySelectorAll('code')].map(el => el.textContent)).toEqual([command, code])
})

test('highlights a table signature and its column references', () => {
  const { container } = render(<QuestionStem stem="表 users(id, active) 中 active 为整数，查询用户的 id。" />)
  expect([...container.querySelectorAll('code')].map(el => el.textContent)).toEqual(['users(id, active)', 'active', 'id'])
})

test('preserves code indentation and displays markup as plain text', () => {
  const body = 'if a < 2:\n    print("<b>")'
  const { container } = render(<QuestionStem stem={'在 Python 3 中执行以下代码：\n' + body} />)
  expect(container.querySelector('.stem-block')?.textContent).toBe(body)
  expect(container.querySelector('b')).toBeNull()
  expect(container.querySelector('.stem-inline')).toBeNull()
})

test('keeps mathematical constraints and complexity bounds in the surrounding font', () => {
  const { container } = render(<QuestionStem stem="已知 1 < k < n，满足 n >= 1，时间复杂度为 O(n log k)。" />)
  expect(container.textContent).toBe('已知1<k<n，满足n>=1，时间复杂度为O(n log k)。')
  expect(container.querySelector('code')).toBeNull()
})

test('highlights referenced SQL aliases but not ordinary phrases or status values', () => {
  const { container } = render(<QuestionStem stem="查询 paid 订单。表为 users u 和 orders o，关联条件为 o.user_id = u.id。参考 User Guide。" />)
  expect([...container.querySelectorAll('code')].map(el => el.textContent))
    .toEqual(['users u', 'orders o', 'o.user_id = u.id'])
})

test('keeps the introductory colon outside JavaScript code', () => {
  const stem = "给出的代码:console.log(12 + 'A') 的结果是什么？"
  const { container } = render(<QuestionStem stem={stem} />)
  expect(container.textContent).toBe(stem)
  expect(container.querySelector('code')?.textContent).toBe("console.log(12 + 'A')")
})

test('keeps an extensionless Chinese path with git add', () => {
  const { container } = render(<QuestionStem stem="执行 git add 文档 后，如何提交？" />)
  expect(container.querySelector('code')?.textContent).toBe('git add 文档')
})
