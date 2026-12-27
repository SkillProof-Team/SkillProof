import { expect, it } from 'vitest'
import { formatDisplayText, formatQuestionText } from '../src/lib/formatText'

it.each([
  ['Git 分支创建与切换 · 关联第 16 题', 'Git分支创建与切换 · 关联第16题'],
  ['使用  Python\u3000编程', '使用Python编程'],
  ['共\u00a018 道题', '共18道题'],
  ['Git git branch 分支查看与管理', 'Git git branch分支查看与管理'],
  ['git checkout -b branch-name', 'git checkout -b branch-name'],
  ['SELECT * FROM users', 'SELECT * FROM users'],
  ['2026/12/27 15:05', '2026/12/27 15:05'],
  ['Git\n分支', 'Git\n分支'],
  ['', ''],
])('formats display label %s', (input, expected) => {
  expect(formatDisplayText(input)).toBe(expected)
  expect(formatDisplayText(expected)).toBe(expected)
})

it('formats question prose without changing Python code, indentation or literals', () => {
  const code = '\r\nif True:\r\n    print("第 1 题")'
  expect(formatQuestionText('在 Python 3 中执行以下代码，最后输出什么？' + code))
    .toBe('在Python 3中执行以下代码，最后输出什么？' + code)
  expect(formatQuestionText('用 Git 执行 `git checkout -b demo`，输出“第 1 题”'))
    .toBe('用Git执行 `git checkout -b demo`，输出“第 1 题”')
})

it('removes spacing around numbers and version conditions in explanations', () => {
  expect(formatQuestionText('版本变为 8，第二个请求的 version=7 条件不再匹配。受影响行数为 0 表示更新未生效。'))
    .toBe('版本变为8，第二个请求的version=7条件不再匹配。受影响行数为0表示更新未生效。')
})

it('preserves command arguments and quoted spaces in answer options', () => {
  expect(formatQuestionText('git diff --cached 显示第 3 行')).toBe('git diff --cached显示第3行')
  expect(formatQuestionText('git checkout -b branch-name')).toBe('git checkout -b branch-name')
  expect(formatQuestionText("SELECT '第 3 行' FROM users")).toBe("SELECT '第 3 行' FROM users")
})

it('preserves spaces before localized paths in commands', () => {
  const command = 'git add 报告.txt 资料/计划.md'
  expect(formatQuestionText('先执行 ' + command + '，再查看第 2 题。'))
    .toBe('先执行' + command + '，再查看第2题。')
})

it('preserves spaces inside escaped string literals', () => {
  const code = String.raw`print("He said \"版本 1\"")`
  const singleQuoted = String.raw`print('It\'s 版本 1')`
  expect(formatQuestionText('在 Python 中执行 ' + code + '，输出什么？'))
    .toBe('在Python中执行' + code + '，输出什么？')
  expect(formatQuestionText('执行 ' + singleQuoted + '，输出什么？'))
    .toBe('执行' + singleQuoted + '，输出什么？')
})

it('compacts math but leaves executable comparisons, assignments and SQL intact', () => {
  expect(formatQuestionText('数学公式：a + b × 2')).toBe('数学公式：a+b×2')
  expect(formatQuestionText('在JavaScript中，3 < 2 < 1的输出是什么？')).toBe('在JavaScript中，3 < 2 < 1的输出是什么？')
  expect(formatQuestionText('赋值 b = a')).toBe('赋值b = a')
  expect(formatQuestionText('SELECT id FROM users WHERE active = 1')).toBe('SELECT id FROM users WHERE active = 1')
})

it('preserves a bare Chinese git add argument without absorbing explanatory prose', () => {
  expect(formatQuestionText('git add 会议记录')).toBe('git add 会议记录')
  expect(formatQuestionText('git add 文档')).toBe('git add 文档')
  expect(formatQuestionText('git add 用于暂存')).toBe('git add用于暂存')
  expect(formatQuestionText('用 git add 暂存，然后提交')).toBe('用git add暂存，然后提交')
})
