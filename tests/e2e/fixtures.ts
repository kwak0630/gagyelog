import { test as base, expect, type Page } from '@playwright/test'

export { expect }

/** 매 테스트는 빈 장부(새 브라우저 저장소)로 시작한다. */
export const test = base.extend({
  page: async ({ page }, run) => {
    // 실제 환율 API에 나가지 않는다.
    await page.route('https://api.frankfurter.dev/**', (route) =>
      route.fulfill({ json: { date: '2026-12-11', rates: { KRW: 1392 } } }),
    )
    // 공유 창 대신 내려받기로 저장하게 한다.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'canShare', { value: undefined })
    })
    await run(page)
  },
})

/** + 버튼으로 지출을 적는다. 금액을 눌러 키패드를 열고 누른다. */
export async function addExpense(
  page: Page,
  {
    amount,
    content,
    category,
  }: { amount: string; content: string; category?: string },
) {
  await page.getByRole('button', { name: /내역 추가$/ }).click()
  const sheet = page.getByRole('dialog', { name: '직접 입력' })
  await sheet.getByRole('button', { name: '금액 키패드 열기' }).click()
  for (const key of amount)
    await sheet.getByRole('button', { name: key, exact: true }).click()
  await sheet.getByRole('textbox', { name: '내용' }).fill(content)
  if (category) {
    // 라디오는 눈에 보이지 않아서 사람처럼 칩을 누른다.
    const group = sheet.getByRole('group', { name: '분류' })
    await group.locator('label', { hasText: category }).click()
    await expect(group.getByRole('radio', { name: category })).toBeChecked()
  }
  await sheet.getByRole('button', { name: '저장' }).click()
  await expect(sheet).toBeHidden()
}

export const row = (page: Page, text: string | RegExp) =>
  page.getByRole('button', { name: text })
