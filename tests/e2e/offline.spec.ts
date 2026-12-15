import { addExpense, expect, row, test } from './fixtures.ts'

test.use({ serviceWorkers: 'allow' })

test('한 번 연 뒤에는 인터넷 없이도 열고 적을 수 있다', async ({
  page,
  context,
}, testInfo) => {
  // Playwright의 웹킷은 오프라인에서 새로고침하면 내부 오류가 나서 크롬으로만 확인한다.
  // 아이폰은 실제 기기에서 확인한다.
  test.skip(testInfo.project.name === 'iphone', '크롬에서만 확인')
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  // 서비스 워커가 이 페이지를 맡도록 한 번 새로 연다.
  await page.reload()
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true)

  await context.setOffline(true)
  await page.reload()
  await addExpense(page, { amount: '1550', content: '지하철' })
  await expect(row(page, /지하철/)).toBeVisible()
  // 처음 여는 화면(나눠 받는 파일)도 열린다.
  await page.getByRole('link', { name: '통계' }).click()
  await expect(page).toHaveTitle(/통계/)
})
