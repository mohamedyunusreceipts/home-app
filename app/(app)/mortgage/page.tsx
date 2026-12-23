import Link from 'next/link'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { accessible, interestShare } from '@/lib/mortgage/ledger'
import { dateLabel, loadHouseholdFinance, monthLabel, purchaseTotals } from '@/lib/household-finance'
import { formatZarRounded as zar } from '@/components/money/format'
import { Banner, LinkRow, Page, PairTable, Panel, ShareBar, Tile } from '@/components/money/blocks'
import { LifetimeChart } from '@/components/mortgage/lifetime-chart'
import { formatRate } from '@/components/mortgage/format'

const RULE_NAME = {
  extras_less_interest: 'Your extras, less your share of interest',
  extras_only: 'Your extras, in full',
  bank_share: 'Share of what the bank allows',
} as const

export default async function MortgagePage() {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const f = await loadHouseholdFinance(supabase, householdId, user.id)
  const bond = f.bond

  if (!bond) {
    return (
      <Page>
        <ScreenHeader title="Bond" />
        <Panel>
          <div className="py-4 text-center">
            <p className="font-serif text-[19px] font-semibold text-terracotta-900">
              Let&apos;s set up your bond
            </p>
            <p className="mx-auto mt-2 max-w-sm text-[14px] text-[#6B5547]">
              See what you owe, who has put in what, and how much each of you can take back out.
            </p>
            <Link
              href="/mortgage/setup"
              className="mt-4 inline-flex min-h-[46px] items-center rounded-full bg-terracotta-400 px-6 text-[15px] font-semibold text-cream-50 hover:bg-terracotta-500"
            >
              Set up your bond
            </Link>
          </div>
        </Panel>
      </Page>
    )
  }

  const { now, started, paidOffMonth, interestSaved, milestones } = bond.summary
  const a = f.a.name
  const b = f.b.name
  const pay = now.instalment + now.fee
  const next = bond.ledger[now.index]
  const nextPay = next ? next.instalment + next.fee : 0
  const drops = pay - nextPay > 1
  const paidOff = 1 - now.closing / bond.principal
  const contributed = { a: now.cumNormal.a + now.cumExtras.a, b: now.cumNormal.b + now.cumExtras.b }
  const total = contributed.a + contributed.b
  const purchase = purchaseTotals(f)
  const stake = { a: purchase.a + contributed.a, b: purchase.b + contributed.b }
  const stakeTotal = stake.a + stake.b
  const ahead = stake.a - stakeTotal * f.ownershipA
  const rules = (['extras_less_interest', 'extras_only', 'bank_share'] as const).map((rule) => {
    const v = accessible(now, rule)
    return {
      label: RULE_NAME[rule] + (rule === bond.accessRule ? ' (your rule)' : ''),
      a: zar(v.a),
      b: zar(v.b),
      strong: rule === bond.accessRule,
    }
  })

  return (
    <Page>
      <ScreenHeader title="Bond" />

      {!started ? (
        <Banner>
          Your first instalment is in <strong>{monthLabel(bond.startDate)}</strong>. Until then, these
          figures show where you&apos;ll be after that first month.
        </Banner>
      ) : null}

      <section className="rounded-[22px] bg-[#C77B5C] p-[18px] text-cream-50">
        <p className="text-[13px] font-medium text-cream-50/90">
          {started ? 'You still owe' : `You'll owe after ${monthLabel(now.month)}`}
        </p>
        <p className="mt-1 font-serif text-[clamp(30px,10vw,42px)] leading-none font-semibold break-words tabular-nums">
          {zar(now.closing)}
        </p>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-cream-50/25">
          <div className="h-full rounded-full bg-cream-50" style={{ width: `${Math.round(paidOff * 100)}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-cream-50/95">
          {Math.round(paidOff * 100)}% of {zar(bond.principal)} paid off
          {paidOffMonth ? ` · done by ${monthLabel(paidOffMonth)}` : ''}
        </p>
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        <Tile
          label={`Instalment, ${monthLabel(now.month)}`}
          value={zar(pay)}
          note={`${a} ${zar(now.normal.a)} · ${b} ${zar(now.normal.b)}`}
        />
        <Tile
          label="Interest rate"
          value={formatRate(now.rate)}
          note={bond.primeLinked ? `Prime ${bond.primeDelta < 0 ? '−' : '+'} ${Math.abs(bond.primeDelta)}%` : 'Fixed to this bond'}
        />
        <Tile label="Bank lets you redraw" value={zar(now.redraw)} note="Original schedule less what you owe" />
        <Tile label="Interest you'll save" value={zar(interestSaved)} note="Over the life of the bond" />
      </div>

      {drops ? (
        <Banner>
          The instalment drops to <strong>{zar(nextPay)}</strong> from {monthLabel(next!.month)}, because
          your lump sums bring the balance down.
          {bond.extraMode === 'term_fixed'
            ? ' This assumes the bank recalculates it when you pay in extra. Confirm with them: many access bonds keep the instalment unless you ask.'
            : ''}
        </Banner>
      ) : null}

      <Panel title="What each of you can take out" aside={RULE_NAME[bond.accessRule]}>
        <div className="grid grid-cols-2 gap-2.5">
          <Tile label={a} value={zar(bond.access.a)} note={`of ${zar(Math.max(0, now.cumExtras.a))} extra paid in`} />
          <Tile label={b} value={zar(bond.access.b)} note={`of ${zar(Math.max(0, now.cumExtras.b))} extra paid in`} />
        </div>
        <details className="mt-3 text-[13.5px] text-[#6B5547]">
          <summary className="min-h-[32px] cursor-pointer font-semibold text-sage-600">
            How is this worked out?
          </summary>
          <p className="mt-1">
            {(interestShare(now) * 100).toFixed(1)}% of all the money you&apos;ve paid in so far goes to
            interest and fees, so each person&apos;s extras are reduced by that much. You can never take
            out more than the bank has available. Here are the other ways to share it:
          </p>
          <div className="mt-2">
            <PairTable a={a} b={b} rows={rules} showTotal={false} />
          </div>
          <Link href="/mortgage/setup" className="mt-2 inline-block font-semibold text-sage-600 underline">
            Change the rule
          </Link>
        </details>
      </Panel>

      <Panel title="Who has put in what" aside={zar(total)}>
        {total > 0 ? <ShareBar a={a} b={b} shareA={contributed.a / total} /> : null}
        <div className="mt-3">
          <PairTable
            a={a}
            b={b}
            rows={[
              { label: 'Instalments and fees', a: zar(now.cumNormal.a), b: zar(now.cumNormal.b), total: zar(now.cumNormal.a + now.cumNormal.b) },
              { label: 'Extra, less withdrawals', a: zar(now.cumExtras.a), b: zar(now.cumExtras.b), total: zar(now.cumExtras.a + now.cumExtras.b) },
              { label: 'Total into the bond', a: zar(contributed.a), b: zar(contributed.b), total: zar(total), strong: true },
            ]}
          />
        </div>
      </Panel>

      <Panel title="Your stake in the home" aside={`Owned ${Math.round(f.ownershipA * 100)} / ${100 - Math.round(f.ownershipA * 100)}`}>
        <PairTable
          a={a}
          b={b}
          rows={[
            { label: 'Deposit and buying costs', a: zar(purchase.a), b: zar(purchase.b), total: zar(purchase.a + purchase.b) },
            { label: 'Into the bond', a: zar(contributed.a), b: zar(contributed.b), total: zar(total) },
            { label: 'Total stake', a: zar(stake.a), b: zar(stake.b), total: zar(stakeTotal), strong: true },
          ]}
        />
        {Math.abs(ahead) > 1 ? (
          <p className="mt-3 text-[13.5px] text-[#6B5547]">
            <strong className="text-terracotta-900">{ahead > 0 ? a : b}</strong> has put in{' '}
            {zar(Math.abs(ahead))} more than their ownership share.
          </p>
        ) : null}
      </Panel>

      <Panel title="Getting to zero" aside={paidOffMonth ? monthLabel(paidOffMonth) : undefined}>
        <LifetimeChart
          points={bond.ledger
            .filter((r) => r.index % 6 === 1 || r.index === bond.ledger.length)
            .map((r) => ({ month: r.month, actual: r.closing, plan: r.scheduledClosing }))}
          nowMonth={started ? now.month : null}
        />
        <ul className="mt-3 divide-y divide-[#F2EBDF] text-[14px]">
          {milestones.map((m) => (
            <li key={m.label} className="flex items-center justify-between gap-3 py-2">
              <span className="text-terracotta-900">{m.label}</span>
              <span className="text-[#6B5547]">
                {m.reached ? '✓ ' : ''}
                {m.month ? monthLabel(m.month) : 'After the term'}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <nav aria-label="Bond" className="space-y-2">
        <LinkRow href="/mortgage/transactions" label="Extra payments and withdrawals" note={`${bond.transactions.length} logged`} />
        <LinkRow
          href="/mortgage/rates"
          label="Interest rate changes"
          note={bond.rateChanges[0] ? `Last: ${dateLabel(bond.rateChanges[0].effectiveOn)}` : 'Add one after each Reserve Bank change'}
        />
        <LinkRow href="/mortgage/purchase" label="Deposit and buying costs" note={`${zar(purchase.a + purchase.b)} so far`} />
        <LinkRow href="/mortgage/statements" label="Check against your bank statement" note="Optional, once a month" />
        <LinkRow href="/mortgage/calculators" label="What if we pay extra?" />
        <LinkRow href="/mortgage/setup" label="Bond details" note="Amount, rate, term and rules" />
      </nav>
    </Page>
  )
}
