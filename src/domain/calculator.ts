import { formatMoney } from './money'

export type Operator = '+' | '-' | '*' | '/'
export type CalculatorKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '00'
  | '.'
  | 'backspace'
  | Operator

const OPERATORS = '+-*/'
const OPERATOR_SYMBOLS: Record<string, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
}
const MAX_INTEGER_DIGITS = 10
/** 1조. 이보다 크면 잘못 누른 것으로 본다. */
const MAX_AMOUNT = 1_000_000_000_000n

/**
 * 키를 하나 누른 뒤의 식을 돌려준다. 잘못된 입력은 무시한다.
 * @param fractionDigits 입력할 수 있는 소수 자릿수. 원화는 0
 */
export function pressKey(
  expression: string,
  key: CalculatorKey,
  fractionDigits = 0,
): string {
  if (key === 'backspace') return expression.slice(0, -1)

  if (OPERATORS.includes(key)) {
    if (expression === '') return expression
    return expression.replace(/[-+*/]$/, '') + key
  }

  const current = /[\d.]*$/.exec(expression)?.[0] ?? ''
  const before = expression.slice(0, expression.length - current.length)

  if (key === '.') {
    if (fractionDigits === 0 || current.includes('.')) return expression
    return before + (current || '0') + '.'
  }

  // 앞에 붙은 0은 버린다: '0' 다음 5 → '5'
  const next = (current + key).replace(/^0+(?=\d)/, '')
  const [integer, fraction = ''] = next.split('.')
  if (integer.length > MAX_INTEGER_DIGITS) return expression
  if (fraction.length > fractionDigits) return expression
  return before + next
}

interface Fraction {
  n: bigint
  d: bigint
}

function parseNumber(text: string): Fraction {
  const [integer, fraction = ''] = text.split('.')
  return { n: BigInt(integer + fraction), d: 10n ** BigInt(fraction.length) }
}

/**
 * 식을 계산해 최소 단위 정수로 돌려준다. 곱셈과 나눗셈을 먼저 하고, 반올림은 마지막에 한 번만 한다.
 * 비어 있거나 0으로 나누거나 너무 크면 undefined
 */
export function evaluateExpression(
  expression: string,
  fractionDigits = 0,
): number | undefined {
  const tokens = expression
    .replace(/[-+*/]$/, '')
    .match(/\d+(?:\.\d*)?|[-+*/]/g)
  if (!tokens) return undefined

  const terms: Fraction[] = [parseNumber(tokens[0])]
  for (let i = 1; i < tokens.length; i += 2) {
    const operator = tokens[i]
    const value = parseNumber(tokens[i + 1])
    const last = terms[terms.length - 1]
    if (operator === '+') terms.push(value)
    else if (operator === '-') terms.push({ n: -value.n, d: value.d })
    else if (operator === '*') {
      terms[terms.length - 1] = { n: last.n * value.n, d: last.d * value.d }
    } else {
      if (value.n === 0n) return undefined
      terms[terms.length - 1] = { n: last.n * value.d, d: last.d * value.n }
    }
  }

  const sum = terms.reduce((a, b) => ({
    n: a.n * b.d + b.n * a.d,
    d: a.d * b.d,
  }))
  const numerator = sum.n * 10n ** BigInt(fractionDigits)
  const abs = numerator < 0n ? -numerator : numerator
  const rounded = (abs * 2n + sum.d) / (sum.d * 2n)
  if (rounded > MAX_AMOUNT) return undefined
  return Number(numerator < 0n ? -rounded : rounded)
}

export const hasOperator = (expression: string) => /[-+*/]/.test(expression)

/** '12000+3500*2' → '12,000 + 3,500 × 2' */
export function formatExpression(expression: string): string {
  return expression
    .replace(/(\d+)(\.\d*)?|[-+*/]/g, (token, integer?: string, rest = '') =>
      integer
        ? formatMoney(Number(integer)) + rest
        : ` ${OPERATOR_SYMBOLS[token]} `,
    )
    .trim()
}
