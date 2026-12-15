import { describe, expect, it } from 'vitest'
import { messageKey, parseMessage, splitMessages } from './parseMessage'

// 주의: 아직 실제 문자를 받기 전이라, 카드사들이 쓰는 형식을 본뜬 예시다.
// 실제 문자를 받으면 여기에 그대로(이름·가게만 가려서) 더하고 맞춘다.
const SHINHAN =
  '[Web발신]\n신한카드(1234)승인 곽*형 12,800원(일시불)12/14 13:20 스타벅스강남점 누적1,234,567원'
const HYUNDAI =
  '[Web발신]\n현대카드 M 승인\n곽*형\n45,000원 일시불\n12/15 19:05\n교보문고\n누적842,100원'
const TODAY = '2026-12-15'

describe('parseMessage', () => {
  it('신한카드 한 줄 승인 문자를 읽는다', () => {
    const result = parseMessage(SHINHAN, TODAY)
    expect(result).toMatchObject({
      ok: true,
      payment: {
        issuer: { name: '신한카드' },
        isCancel: false,
        amount: 12800,
        date: '2026-12-14',
        time: '13:20',
        merchant: '스타벅스강남점',
        cardTail: '1234',
      },
    })
  })

  it('현대카드 여러 줄 승인 문자를 읽는다', () => {
    const result = parseMessage(HYUNDAI, TODAY)
    expect(result).toMatchObject({
      ok: true,
      payment: {
        amount: 45000,
        date: '2026-12-15',
        time: '19:05',
        merchant: '교보문고',
      },
    })
  })

  it('할부 개월과 취소를 알아본다', () => {
    const result = parseMessage(
      '[Web발신]\n신한카드(1234)승인취소 곽*형 300,000원(3개월)12/10 10:00 하이마트',
      TODAY,
    )
    expect(result).toMatchObject({
      ok: true,
      payment: {
        isCancel: true,
        amount: 300000,
        installmentMonths: 3,
        merchant: '하이마트',
      },
    })
  })

  it('오늘보다 뒤 날짜면 작년 문자로 본다', () => {
    const result = parseMessage(SHINHAN.replace('12/14', '12/31'), '2027-01-02')
    expect(result.ok && result.payment.date).toBe('2026-12-31')
  })

  it('결제 문자가 아니거나 해외 결제면 이유를 알려 준다', () => {
    expect(
      parseMessage('[Web발신]\n신한카드 12월 결제 예정 금액 안내', TODAY),
    ).toMatchObject({ ok: false, reason: expect.stringContaining('승인') })
    expect(parseMessage('택배가 도착했어요', TODAY)).toMatchObject({
      ok: false,
    })
    expect(
      parseMessage(
        '[Web발신]\n신한카드(1234)승인 곽*형 USD 13.49 12/14 13:20 NETFLIX',
        TODAY,
      ),
    ).toMatchObject({ ok: false, reason: expect.stringContaining('해외') })
  })
})

describe('splitMessages', () => {
  it('[Web발신]이나 빈 줄로 나눈다', () => {
    expect(splitMessages(`${SHINHAN}\n${HYUNDAI}`)).toHaveLength(2)
    expect(splitMessages('첫 문자\n\n둘째 문자\n이어짐')).toEqual([
      '첫 문자',
      '둘째 문자\n이어짐',
    ])
    expect(splitMessages('  ')).toEqual([])
    expect(splitMessages(`${HYUNDAI}\n\n택배 도착`)).toEqual([
      HYUNDAI,
      '택배 도착',
    ])
    expect(splitMessages('[Web발신]\n\n본문')).toEqual(['[Web발신]\n본문'])
  })
})

describe('messageKey', () => {
  it('띄어쓰기만 다른 같은 문자는 같은 열쇠다', () => {
    expect(messageKey(SHINHAN)).toBe(messageKey(SHINHAN.replace(/\n/g, ' ')))
    expect(messageKey(SHINHAN)).not.toBe(messageKey(HYUNDAI))
  })
})
