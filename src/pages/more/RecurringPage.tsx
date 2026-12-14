import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '@/components/common/PageHeader'
import { ListCard, TransactionRow } from '@/components/common/TransactionRow'
import { db } from '@/db/db'
import { describeRepeat, getNextDate } from '@/features/recurring'
import { getTemplateAmount, getTemplateTitle } from '@/features/transaction'
import { getIcon } from '@/lib/icons'
import { useUiStore } from '@/stores/uiStore'

export function RecurringPage() {
  const openEntrySheet = useUiStore((state) => state.openEntrySheet)
  const data = useLiveQuery(async () => {
    const rules = await db.recurringRules.toArray()
    return {
      categories: await db.categories.toArray(),
      rules: rules
        .filter(({ deletedAt }) => !deletedAt)
        .map((rule) => ({ rule, nextDate: getNextDate(rule) }))
        .sort((a, b) =>
          (a.nextDate ?? '9999').localeCompare(b.nextDate ?? '9999'),
        ),
    }
  })

  return (
    <>
      <PageHeader title="반복 거래" backTo="/more" />
      {data?.rules.length === 0 && (
        <p className="text-ink-muted">
          아직 없어요. 내역을 적을 때 ‘반복’을 고르면 여기에 모여요.
        </p>
      )}
      {data && data.rules.length > 0 && (
        <ListCard title="반복 중" aside={`${data.rules.length}건`}>
          {data.rules.map(({ rule, nextDate }) => (
            <TransactionRow
              key={rule.id}
              icon={getIcon(
                rule.template.kind === 'transfer'
                  ? 'arrow-left-right'
                  : data.categories.find(
                      ({ id }) => id === rule.template.categoryId,
                    )?.icon,
              )}
              title={getTemplateTitle(rule.template, data.categories)}
              meta={[
                ...(rule.template.fx ? [getTemplateAmount(rule.template)] : []),
                describeRepeat(rule),
                nextDate ? `다음 ${nextDate.replaceAll('-', '.')}` : '끝남',
              ]}
              kind={rule.template.kind}
              amount={rule.template.amount}
              isEstimated={Boolean(rule.template.fx)}
              onClick={() => openEntrySheet({ type: 'rule', id: rule.id })}
            />
          ))}
        </ListCard>
      )}
    </>
  )
}
