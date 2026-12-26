import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { ResultPage } from '../src/pages/reports/ResultPage'
import { stubFetch } from './stubFetch'

test('opens each report at the top but keeps the reading position on the same report', () => {
  stubFetch().mockReturnValue(new Promise<Response>(() => undefined))
  const page = document.documentElement
  page.scrollTop = 2500
  const { rerender } = render(<ResultPage attemptId="first" />)
  expect(page.scrollTop).toBe(0)

  page.scrollTop = 400
  rerender(<ResultPage attemptId="first" />)
  expect(page.scrollTop).toBe(400)
  rerender(<ResultPage attemptId="second" />)
  expect(page.scrollTop).toBe(0)
})
