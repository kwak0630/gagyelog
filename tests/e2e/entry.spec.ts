import { addExpense, expect, row, test } from './fixtures.ts'

test('적은 내역은 다시 열어도 남고, 지웠다가 휴지통에서 되살린다', async ({
  page,
}) => {
  await page.goto('/')
  await expect(
    page.getByText('아직 적은 내역이 없어요', { exact: false }),
  ).toBeVisible()

  await addExpense(page, { amount: '9500', content: '점심', category: '식비' })
  await expect(row(page, /점심.*−9,500원/)).toBeVisible()
  await expect(page.getByText('9,500', { exact: false }).first()).toBeVisible()

  // 실제 IndexedDB에 저장됐는지 새로 열어 확인한다.
  await page.reload()
  await row(page, /점심/).click()
  const sheet = page.getByRole('dialog', { name: '내역 수정' })
  await sheet.getByRole('button', { name: '삭제' }).click()
  await expect(row(page, /점심/)).toBeHidden()

  await page.getByRole('link', { name: '더보기' }).click()
  await page.getByRole('link', { name: '휴지통' }).click()
  await page.getByRole('button', { name: '점심 되살리기' }).click()
  await page.getByRole('link', { name: '홈' }).click()
  await expect(row(page, /점심.*−9,500원/)).toBeVisible()
})

test('예산을 정하면 홈 카드와 가계부 합계에 함께 반영된다', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: '예산 정하기' }).click()
  const sheet = page.getByRole('dialog', { name: /월 예산/ })
  await sheet.getByRole('textbox', { name: '전체' }).fill('300000')
  await sheet.getByRole('button', { name: '저장' }).click()
  await expect(page.getByText('예산 300,000원의 0%')).toBeVisible()

  await addExpense(page, {
    amount: '30000',
    content: '장보기',
    category: '생활',
  })
  await expect(page.getByText('예산 300,000원의 10%')).toBeVisible()
  await expect(
    page.getByRole('progressbar', { name: '예산 사용률' }),
  ).toHaveAttribute('aria-valuenow', '10')

  await page.getByRole('link', { name: '가계부' }).click()
  await expect(page.getByRole('region', { name: /합계/ })).toContainText(
    '30,000',
  )
  await expect(row(page, /장보기/)).toBeVisible()
})

test('외화로 적으면 그날 환율로 원화를 정해 저장한다', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /내역 추가$/ }).click()
  const sheet = page.getByRole('dialog', { name: '직접 입력' })
  await sheet.getByRole('combobox', { name: '통화' }).selectOption('USD')
  await sheet.getByRole('button', { name: '금액 키패드 열기' }).click()
  for (const key of ['2', '0', '소수점', '5'])
    await sheet.getByRole('button', { name: key, exact: true }).click()
  await expect(sheet.getByText('≈ 28,536원')).toBeVisible()
  await sheet.getByRole('textbox', { name: '내용' }).fill('앱 구독')
  await sheet.getByRole('button', { name: '저장' }).click()
  await expect(row(page, /USD 20.50.*−28,536원/)).toBeVisible()
})

test('아이폰에서만 입력 칸 자동 확대를 막고, 입력 글자는 글자 크기 설정을 따른다', async ({
  page,
}, testInfo) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'gagyelog:appearance',
      JSON.stringify({ theme: 'light', pointColor: 'mustard', fontScale: 's' }),
    ),
  )
  await page.goto('/')
  const viewport = await page
    .locator('meta[name="viewport"]')
    .getAttribute('content')
  expect(viewport?.includes('maximum-scale=1')).toBe(
    testInfo.project.name === 'iphone',
  )
  await page.getByRole('button', { name: /내역 추가$/ }).click()
  await expect(page.getByRole('textbox', { name: '내용' })).toHaveCSS(
    'font-size',
    '14px',
  )
})
