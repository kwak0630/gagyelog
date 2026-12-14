import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Coffee } from 'lucide-react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { AmountText } from './AmountText'
import { Avatar } from './Avatar'
import { BottomSheet } from './BottomSheet'
import { SegmentedControl } from './SegmentedControl'
import { SummaryCard } from './SummaryCard'
import { TabBar } from './TabBar'
import { TransactionList, TransactionRow } from './TransactionRow'

it('AmountText는 종류를 글자와 부호로도 알린다', () => {
  const { container } = render(<AmountText kind="expense" amount={13490} />)
  expect(container).toHaveTextContent('지출 −13,490원')
})

describe('SummaryCard', () => {
  it('예산을 넘으면 막대는 100에서 멈추고 실제 값을 읽어 준다', () => {
    render(
      <SummaryCard
        label="이번 달 지출"
        amount={1200000}
        progress={{ label: '예산 사용', percent: 120 }}
      />,
    )
    const bar = screen.getByRole('progressbar', { name: '예산 사용' })
    expect(bar).toHaveAttribute('aria-valuenow', '100')
    expect(bar).toHaveAttribute('aria-valuetext', '120%')
  })

  it('예산이 없으면 막대를 그리지 않는다', () => {
    render(<SummaryCard label="이번 달 지출" amount={0} />)
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })
})

it('TransactionRow는 누를 수 있고 예상·예정 상태를 글자로 보여준다', async () => {
  const onClick = vi.fn()
  render(
    <TransactionList label="오늘">
      <TransactionRow
        icon={Coffee}
        title="커피"
        meta={['식비', 'USD 4.50']}
        kind="expense"
        amount={6264}
        isEstimated
        isScheduled
        onClick={onClick}
      />
    </TransactionList>,
  )
  const row = screen.getByRole('button', { name: /커피.*예정.*예상.*−6,264원/ })
  await userEvent.click(row)
  expect(onClick).toHaveBeenCalledOnce()
})

it('TabBar는 현재 탭만 aria-current로 표시한다', () => {
  render(<TabBar currentPath="/stats" />)
  expect(screen.getAllByRole('link')).toHaveLength(5)
  expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(
    '통계',
  )
})

it('Avatar는 사진, 이니셜, 미설정 순으로 보여준다', () => {
  const { rerender } = render(<Avatar name="소형" imageUrl="/me.png" />)
  expect(screen.getByRole('img', { name: '소형 프로필' })).toHaveAttribute(
    'src',
    '/me.png',
  )
  rerender(<Avatar name="소형" />)
  expect(screen.getByRole('img')).toHaveTextContent('소')
  rerender(<Avatar />)
  expect(screen.getByRole('img', { name: '프로필' })).toHaveTextContent('')
})

it('SegmentedControl은 누른 값을 알린다', async () => {
  const onChange = vi.fn()
  render(
    <SegmentedControl
      label="거래 종류"
      options={[
        { value: 'expense', label: '지출' },
        { value: 'income', label: '수입' },
      ]}
      value="expense"
      onChange={onChange}
    />,
  )
  expect(screen.getByRole('radio', { name: '지출' })).toBeChecked()
  await userEvent.click(screen.getByRole('radio', { name: '수입' }))
  expect(onChange).toHaveBeenCalledWith('income')
})

function SheetExample() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>열기</button>
      <BottomSheet open={open} onOpenChange={setOpen} title="직접 입력">
        <input aria-label="내용" />
      </BottomSheet>
    </>
  )
}

it('BottomSheet는 포커스를 가두고 ESC로 닫으면 연 버튼으로 돌려준다', async () => {
  render(<SheetExample />)
  const opener = screen.getByRole('button', { name: '열기' })
  await userEvent.click(opener)
  const sheet = await screen.findByRole('dialog', { name: '직접 입력' })
  await waitFor(() => expect(sheet).toContainElement(activeElement()))
  for (let i = 0; i < 4; i++) {
    await userEvent.tab()
    await waitFor(() => expect(sheet).toContainElement(activeElement()))
  }
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(sheet).not.toBeInTheDocument())
  expect(opener).toHaveFocus()
})

function activeElement() {
  return document.activeElement as HTMLElement | null
}
