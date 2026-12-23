'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Field, FormSheet, inputCls, MoneyInput } from '@/components/money/ui'
import { deleteExpenseAction, saveExpenseAction } from './actions'
import { parseReceiptResult } from '@/components/money/receipt'
import type { MemberOption } from '@/components/money/map'
import type { SplitType } from '@/components/money/split'

export interface ExpenseItem {
  id: string
  date: string
  amount: number
  category: string
  paidBy: string
  splitType: SplitType
  description: string | null
  receiptFileId: string | null
  shares: Record<string, number>
}

type Props = {
  members: MemberOption[]
  currentUserId: string
  categories: string[]
  /** Today's date as YYYY-MM-DD, computed server-side in the app timezone. */
  today: string
  /** The expense being edited, or null to add one. */
  expense: ExpenseItem | null
  onClose: () => void
}

export function ExpenseForm({ members, currentUserId, categories, today, expense, onClose }: Props) {
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? currentUserId)
  const other = members.find((m) => m.userId !== paidBy)?.userId ?? null
  const label = (id: string) =>
    id === currentUserId ? 'me' : (members.find((m) => m.userId === id)?.name.split(' ')[0] ?? 'them')
  const shareOf = (id: string) => expense?.shares[id] ?? ''
  const [splitType, setSplitType] = useState<SplitType>(expense?.splitType ?? (members.length > 1 ? 'equal' : 'me_only'))

  // Receipt OCR state.
  const [ocrBusy, setOcrBusy] = useState(false)
  const [ocrNote, setOcrNote] = useState<string | null>(null)
  const [receiptFileId, setReceiptFileId] = useState<string>(expense?.receiptFileId ?? '')

  // Controlled pre-fillable fields (so OCR can populate them).
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '')
  const [date, setDate] = useState(expense?.date ?? today)
  const [category, setCategory] = useState(expense?.category ?? categories[0] ?? 'Other')
  const [description, setDescription] = useState(expense?.description ?? '')

  async function handleReceipt(file: File) {
    setOcrBusy(true)
    setOcrNote(null)
    try {
      // 1. Try to upload the image to Drive (subcategory Receipts). Degrade on 409.
      const uploadForm = new FormData()
      uploadForm.append('file', file)
      uploadForm.append('module', 'Money')
      uploadForm.append('subcategory', 'Receipts')
      try {
        const up = await fetch('/api/drive/upload', { method: 'POST', body: uploadForm })
        if (up.ok) {
          const { driveFileId } = (await up.json()) as { driveFileId?: string }
          if (driveFileId) setReceiptFileId(driveFileId)
        } else if (up.status === 409) {
          setOcrNote('Drive isn’t connected — saving without the receipt image.')
        }
      } catch {
        setOcrNote('Could not reach Drive — saving without the receipt image.')
      }

      // 2. OCR via the AI suggest endpoint. Read the image as base64 for the prompt.
      const base64 = await fileToBase64(file)
      const res = await fetch('/api/ai/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'receipt_ocr',
          context: { imageBase64: base64, mediaType: file.type || 'image/jpeg' },
        }),
      })

      if (res.status === 500) {
        const body = (await res.json().catch(() => ({}))) as { code?: string }
        if (body.code === 'AI_NOT_CONFIGURED') {
          setOcrNote('Receipt scanning isn’t set up — please enter the details manually.')
          return
        }
      }
      if (res.status === 429) {
        setOcrNote('Monthly AI limit reached — please enter the details manually.')
        return
      }
      if (!res.ok) {
        setOcrNote('Couldn’t read the receipt — please enter the details manually.')
        return
      }

      const { result } = (await res.json()) as { result?: string }
      const prefill = parseReceiptResult(result ?? '')
      if (prefill.amount != null) setAmount(String(prefill.amount))
      if (prefill.date) setDate(prefill.date)
      if (prefill.suggestedCategory && categories.includes(prefill.suggestedCategory)) {
        setCategory(prefill.suggestedCategory)
      }
      if (prefill.merchant) setDescription(prefill.merchant)
      setOcrNote((prev) =>
        prefill.amount != null || prefill.merchant
          ? 'Pre-filled from the receipt — please check and confirm.'
          : (prev ?? 'Couldn’t read much — please enter the details manually.'),
      )
    } finally {
      setOcrBusy(false)
    }
  }

  return (
    <FormSheet
      title={expense ? 'Edit expense' : 'Add an expense'}
      onClose={onClose}
      action={saveExpenseAction}
      saved={expense ? 'Expense updated' : 'Expense added'}
      onDelete={expense ? () => deleteExpenseAction(expense.id) : undefined}
    >
      <input type="hidden" name="id" value={expense?.id ?? ''} />
      <input type="hidden" name="receipt_drive_file_id" value={receiptFileId} />

      {expense ? null : (
        <Field label="Scan a slip (optional)" hint={ocrBusy ? 'Reading the slip…' : ocrNote}>
          <input
            type="file"
            accept="image/*"
            className="block w-full text-[14px] text-[#6B5547] file:mr-3 file:min-h-[44px] file:rounded-full file:border-0 file:bg-sage-100 file:px-4 file:font-semibold file:text-sage-800"
            disabled={ocrBusy}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void handleReceipt(f)
            }}
          />
        </Field>
      )}
      <Field label="How much?">
        <MoneyInput name="amount" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="250" />
      </Field>
      <Field label="What was it?">
        <input name="description" maxLength={200} className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Dinner, petrol…" />
      </Field>
      <Field label="Who paid?">
        <select name="paid_by_user_id" className={inputCls} value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
          {members.map((m) => (
            <option key={m.userId} value={m.userId}>
              {m.userId === currentUserId ? 'Me' : m.name}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label="Who is it for?"
        hint={
          other ? undefined : (
            <>
              <Link href="/settings" className="font-semibold underline">
                Invite your partner
              </Link>{' '}
              to share expenses.
            </>
          )
        }
      >
        <select name="split_type" className={inputCls} value={splitType} onChange={(e) => setSplitType(e.target.value as SplitType)}>
          {other ? <option value="equal">Both of us, half each</option> : null}
          <option value="me_only">Only {label(paidBy)} (nothing to pay back)</option>
          {other ? <option value="partner_only">Only {label(other)} (pays it all back)</option> : null}
          {other ? <option value="custom_amount">Both of us, different amounts</option> : null}
        </select>
      </Field>
      {splitType === 'custom_amount' && other ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label={paidBy === currentUserId ? 'My part' : `${label(paidBy)}'s part`}>
            <MoneyInput name="custom_me" required defaultValue={shareOf(paidBy)} />
          </Field>
          <Field label={other === currentUserId ? 'My part' : `${label(other)}'s part`}>
            <MoneyInput name="custom_partner" required defaultValue={shareOf(other)} />
          </Field>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Category">
          <select name="category" className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input name="date" type="date" required className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
    </FormSheet>
  )
}

/** Read a File into a base64 string (no data: prefix) for the OCR prompt. */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result === 'string') {
        const comma = result.indexOf(',')
        resolve(comma >= 0 ? result.slice(comma + 1) : result)
      } else {
        reject(new Error('Could not read file'))
      }
    }
    reader.onerror = () => reject(reader.error ?? new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}
