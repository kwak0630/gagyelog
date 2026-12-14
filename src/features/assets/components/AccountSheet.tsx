import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { BottomSheet } from '@/components/common/BottomSheet'
import { CheckField, Field } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import { CURRENCIES } from '@/domain/currencies'
import type { Account, AccountGroup } from '@/domain/model'
import { showUndoToast } from '@/lib/toast'
import {
  AccountError,
  createAccount,
  deleteAccount,
  updateAccount,
  type AccountInput,
} from '../lib/accountRepository'
import { isDebtType } from '../lib/accountType'
import { toBalance, toBalanceValue } from '../lib/balanceValue'
import { BalanceInput } from './BalanceInput'

interface AccountSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 없으면 새로 만든다. */
  account?: Account
  onDeleted?: () => void
}

export function AccountSheet({
  open,
  onOpenChange,
  account,
  onDeleted,
}: AccountSheetProps) {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={account ? '계좌 수정' : '계좌 추가'}
    >
      <AccountLoader
        account={account}
        onClose={() => onOpenChange(false)}
        onDeleted={onDeleted}
      />
    </BottomSheet>
  )
}

interface AccountLoaderProps {
  account?: Account
  onClose: () => void
  onDeleted?: () => void
}

function AccountLoader(props: AccountLoaderProps) {
  const data = useLiveQuery(async () => {
    const [groups, accounts] = await Promise.all([
      db.accountGroups.toArray(),
      db.accounts.toArray(),
    ])
    return { groups: groups.sort((a, b) => a.order - b.order), accounts }
  })
  return data ? <AccountForm {...props} {...data} /> : null
}

interface AccountFormProps extends AccountLoaderProps {
  groups: AccountGroup[]
  accounts: Account[]
}

function AccountForm({
  account,
  groups,
  accounts,
  onClose,
  onDeleted,
}: AccountFormProps) {
  const [input, setInput] = useState<AccountInput>(() => ({
    groupId:
      account?.groupId ?? groups.find(({ type }) => type === 'bank')?.id ?? '',
    name: account?.name ?? '',
    includeInTotal: account?.includeInTotal ?? true,
    isHidden: account?.isHidden ?? false,
    defaultCurrency: account?.defaultCurrency,
    settlementDay: account?.settlementDay,
    paymentDay: account?.paymentDay,
    paymentAccountId: account?.paymentAccountId,
  }))
  const [balance, setBalance] = useState(() => toBalanceValue(0, false))
  const [error, setError] = useState('')
  const [isSaving, setSaving] = useState(false)

  const type = groups.find(({ id }) => id === input.groupId)?.type
  const isCard = type === 'card'
  const isDebt = isDebtType(type)

  function update(patch: Partial<AccountInput>) {
    setInput((current) => ({ ...current, ...patch }))
    setError('')
  }

  async function run(action: () => Promise<void>) {
    if (isSaving) return
    setSaving(true)
    try {
      await action()
    } catch (e) {
      setError(
        e instanceof AccountError
          ? e.message
          : '저장하지 못했어요. 잠시 뒤 다시 해 주세요.',
      )
      setSaving(false)
    }
  }

  function save() {
    const name = input.name.trim()
    if (!name) return setError('이름을 적어 주세요.')
    if (isCard && Boolean(input.settlementDay) !== Boolean(input.paymentDay)) {
      return setError('마감일과 결제일을 모두 골라 주세요.')
    }
    const values: AccountInput = {
      ...input,
      name,
      // 카드가 아니면 결제 정보를 남기지 않는다.
      ...(!isCard && {
        settlementDay: undefined,
        paymentDay: undefined,
        paymentAccountId: undefined,
      }),
    }
    void run(async () => {
      const undo = account
        ? await updateAccount(account.id, values)
        : await createAccount(values, toBalance(balance, isDebt))
      showUndoToast(account ? '고쳤어요.' : '계좌를 추가했어요.', undo)
      onClose()
    })
  }

  function remove(id: string) {
    void run(async () => {
      showUndoToast(
        '계좌를 지웠어요. 내역은 남아 있어요.',
        await deleteAccount(id),
      )
      onClose()
      onDeleted?.()
    })
  }

  return (
    <div className="space-y-3">
      <div className="divide-y divide-line border-y border-line">
        <Field label="종류">
          <select
            className={inputClass}
            value={input.groupId}
            onChange={(e) => update({ groupId: e.target.value })}
          >
            {groups.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="이름">
          <input
            type="text"
            className={inputClass}
            autoComplete="off"
            enterKeyHint="done"
            maxLength={30}
            placeholder={isCard ? '예: 생활비 카드' : '예: 월급 통장'}
            value={input.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </Field>
        {!account && (
          <BalanceInput isDebt={isDebt} value={balance} onChange={setBalance} />
        )}
        {isCard && (
          <>
            <DayField
              label="마감일"
              value={input.settlementDay}
              onChange={(settlementDay) => update({ settlementDay })}
            />
            <DayField
              label="결제일"
              value={input.paymentDay}
              onChange={(paymentDay) => update({ paymentDay })}
            />
            <Field label="결제 계좌">
              <select
                className={inputClass}
                value={input.paymentAccountId ?? ''}
                onChange={(e) =>
                  update({ paymentAccountId: e.target.value || undefined })
                }
              >
                <option value="">안 정함</option>
                {accounts
                  .filter(
                    (a) =>
                      a.id === input.paymentAccountId ||
                      (a.id !== account?.id && !a.deletedAt && !a.isHidden),
                  )
                  .map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
              </select>
            </Field>
          </>
        )}
        <Field label="기본 통화">
          <select
            className={inputClass}
            value={input.defaultCurrency ?? 'KRW'}
            onChange={(e) =>
              update({
                defaultCurrency:
                  e.target.value === 'KRW' ? undefined : e.target.value,
              })
            }
          >
            {CURRENCIES.map(({ code, name }) => (
              <option key={code} value={code}>
                {code} {name}
              </option>
            ))}
          </select>
        </Field>
        <CheckField
          label="자산 합계에 넣을게요"
          checked={input.includeInTotal}
          onChange={(includeInTotal) => update({ includeInTotal })}
        />
        <CheckField
          label="목록에서 숨길게요"
          checked={input.isHidden}
          onChange={(isHidden) => update({ isHidden })}
        />
      </div>
      {isCard && (
        <p className="text-caption text-ink-muted">
          마감일은 카드 사용 기간의 마지막 날이에요. 카드 앱의 ‘이용 기간’에서
          볼 수 있어요.
        </p>
      )}

      <p role="alert" className="text-label text-expense empty:hidden">
        {error}
      </p>
      <div className="grid grid-cols-3 gap-2">
        {account && (
          <Button
            variant="danger"
            disabled={isSaving}
            onClick={() => remove(account.id)}
          >
            삭제
          </Button>
        )}
        <Button
          className={account ? 'col-span-2' : 'col-span-3'}
          disabled={isSaving}
          onClick={save}
        >
          저장
        </Button>
      </div>
    </div>
  )
}

const inputClass = 'min-h-tap w-full min-w-0 flex-1 bg-transparent'

interface DayFieldProps {
  label: string
  value?: number
  onChange: (day?: number) => void
}

function DayField({ label, value, onChange }: DayFieldProps) {
  return (
    <Field label={label}>
      <select
        className={inputClass}
        value={value ?? ''}
        onChange={(e) => onChange(Number(e.target.value) || undefined)}
      >
        <option value="">안 정함</option>
        {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => (
          <option key={day} value={day}>
            {day === 31 ? '말일' : `${day}일`}
          </option>
        ))}
      </select>
    </Field>
  )
}
