import { addExpense, expect, row, test } from './fixtures.ts'

test('백업 파일을 내려받아 새 기기에서 복원한다', async ({
  page,
  browser,
}, testInfo) => {
  await page.goto('/')
  await addExpense(page, { amount: '4500', content: '커피' })
  await page.goto('/more/backup')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '백업 파일 만들기' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(
    /^gagyelog-\d{4}-\d{2}-\d{2}\.gagyelog$/,
  )
  const file = testInfo.outputPath('backup.gagyelog')
  await download.saveAs(file)

  // 저장소가 빈 새 기기
  const context = await browser.newContext({
    ...testInfo.project.use,
    serviceWorkers: 'block',
  })
  const other = await context.newPage()
  await other.goto('/more/backup')
  await other.getByLabel('백업 파일').setInputFiles(file)
  const sheet = other.getByRole('dialog', { name: '장부를 바꿀까요?' })
  await expect(sheet).toContainText('내역 1건')
  await sheet.getByRole('button', { name: '복원하기' }).click()
  await other.getByRole('link', { name: '홈' }).click()
  await expect(row(other, /커피.*−4,500원/)).toBeVisible()
  await context.close()
})
