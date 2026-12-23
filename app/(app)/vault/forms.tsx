'use client'

import { useState, type ReactNode } from 'react'
import { ConfirmButton, fields, useAction } from '@/components/calendar/action-ui'
import { Sheet } from '@/components/shell/sheet'
import { useShell } from '@/components/shell/shell-context'
import { Button } from '@/components/ui/button'
import { UploadField } from '@/components/vault/upload-field'
import type {
  DocumentRow,
  EmergencyContactRow,
  GiftIdeaRow,
  VehicleDocRow,
  VehicleRow,
  WarrantyRow,
} from '@/components/vault/map'
import {
  deleteVaultRecordAction,
  saveDocumentAction,
  saveEmergencyContactAction,
  saveVehicleAction,
  saveVehicleDocAction,
  saveWarrantyAction,
  saveGiftIdeaAction,
  type ActionResult,
} from './actions'

const inputClass =
  'w-full min-h-[44px] rounded-md border border-sage-300 bg-cream-50 px-3 py-2 text-[16px] text-sage-900 placeholder:text-sage-400 focus:border-terracotta-400 focus:outline-none focus:ring-2 focus:ring-terracotta-200 disabled:opacity-50'

function Field({
  label,
  optional,
  children,
}: {
  label: string
  optional?: boolean
  children: ReactNode
}) {
  return (
    <label className="block space-y-2">
      <span className="block text-sm font-medium text-sage-800">
        {label}
        {optional && <span className="text-sage-500"> (optional)</span>}
      </span>
      {children}
    </label>
  )
}

/**
 * An "Add …" / "Edit" button that opens a bottom sheet with the record's form.
 * With an `id` it edits that record and offers delete; without one it creates.
 */
function RecordEditor({
  id,
  table,
  noun,
  action,
  deleteConfirm = 'Tap again to delete for good',
  children,
}: {
  id?: string
  table: string
  /** Lower-case name, e.g. "document". */
  noun: string
  action: (formData: FormData) => Promise<ActionResult>
  deleteConfirm?: string
  /** Fields; pass `setUploading` to any UploadField so Save waits for it. */
  children: (setUploading: (uploading: boolean) => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const { showToast } = useShell()
  const { pending, error, run } = useAction()
  const title = `${id ? 'Edit' : 'Add'} ${noun}`

  function close() {
    setOpen(false)
    setUploading(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={id ? title : undefined}
        className="min-h-[44px] shrink-0 text-sm font-semibold text-terracotta-700"
      >
        {id ? 'Edit' : `+ ${title}`}
      </button>
      {open && (
        <Sheet title={title} onClose={close}>
          <form
            onSubmit={(e) => {
              // Not `action={…}`: React resets those forms, which would wipe what
              // was typed whenever saving fails.
              e.preventDefault()
              const formData = new FormData(e.currentTarget)
              run(
                () => action(formData),
                () => {
                  showToast('Saved')
                  close()
                },
              )
            }}
            className="space-y-4"
          >
            {id && <input type="hidden" name="id" value={id} />}
            <fieldset disabled={pending} className="space-y-4">
              {children(setUploading)}
            </fieldset>
            {error && (
              <p className="text-sm text-terracotta-700" role="alert">
                {error}
              </p>
            )}
            <Button
              type="submit"
              disabled={pending || uploading}
              className="h-12 w-full rounded-full text-[15px]"
            >
              {uploading ? 'Uploading…' : pending ? 'Saving…' : 'Save'}
            </Button>
            {id && (
              <ConfirmButton
                action={() => deleteVaultRecordAction(fields({ id, table }))}
                onDone={close}
                label={`Delete ${noun}`}
                confirmLabel={deleteConfirm}
                className="w-full"
              />
            )}
          </form>
        </Sheet>
      )}
    </>
  )
}

/** Options for a free-text column: keeps a saved value that isn't in the list. */
function KindSelect({ value, options }: { value?: string; options: Record<string, string> }) {
  return (
    <select name="kind" required defaultValue={value ?? ''} className={inputClass}>
      <option value="" disabled>Choose a kind…</option>
      {Object.entries(options).map(([key, label]) => (
        <option key={key} value={key}>{label}</option>
      ))}
      {value && !(value in options) && <option value={value}>{value}</option>}
    </select>
  )
}

// ── Documents ────────────────────────────────────────────────────────────────
export function DocumentEditor({ row }: { row?: DocumentRow }) {
  return (
    <RecordEditor id={row?.id} table="documents" noun="document" action={saveDocumentAction}>
      {(setUploading) => (
        <>
          <Field label="Name">
            <input name="name" defaultValue={row?.name ?? ''} type="text" required maxLength={120} className={inputClass} placeholder="e.g. Lease agreement" />
          </Field>
          <Field label="Kind">
            <KindSelect
              value={row?.kind}
              options={{
                id: 'ID',
                passport: 'Passport',
                contract: 'Contract',
                certificate: 'Certificate',
                other: 'Other',
              }}
            />
          </Field>
          <Field label="Expiry date" optional>
            <input name="expiry_date" defaultValue={row?.expiry_date ?? ''} type="date" className={inputClass} />
          </Field>
          <Field label="Tags" optional>
            <input name="tags" defaultValue={row?.tags.join(', ') ?? ''} type="text" className={inputClass} placeholder="comma, separated, tags" />
          </Field>
          <Field label="Notes" optional>
            <textarea name="notes" defaultValue={row?.notes ?? ''} rows={2} className={inputClass} />
          </Field>
          <UploadField module="Documents" subcategory="Other" initialDriveFileId={row?.drive_file_id} onUploadingChange={setUploading} />
        </>
      )}
    </RecordEditor>
  )
}

// ── Emergency contacts ─────────────────────────────────────────────────────────
export function EmergencyContactEditor({ row }: { row?: EmergencyContactRow }) {
  return (
    <RecordEditor id={row?.id} table="emergency_contacts" noun="contact" action={saveEmergencyContactAction}>
      {() => (
        <>
          <Field label="Name">
            <input name="name" defaultValue={row?.name ?? ''} type="text" required maxLength={120} className={inputClass} placeholder="e.g. Dr. Naidoo" />
          </Field>
          <Field label="Relationship" optional>
            <input name="relationship" defaultValue={row?.relationship ?? ''} type="text" maxLength={80} className={inputClass} placeholder="e.g. GP, neighbour" />
          </Field>
          <Field label="Phone" optional>
            <input name="phone" defaultValue={row?.phone ?? ''} type="tel" maxLength={40} className={inputClass} placeholder="e.g. 082 123 4567" />
          </Field>
          <Field label="Email" optional>
            <input name="email" defaultValue={row?.email ?? ''} type="email" maxLength={120} className={inputClass} />
          </Field>
          <Field label="Notes" optional>
            <textarea name="notes" defaultValue={row?.notes ?? ''} rows={2} className={inputClass} />
          </Field>
          <label className="flex items-center gap-2 text-sm font-medium text-sage-800">
            <input name="is_medical" type="checkbox" defaultChecked={row?.is_medical} className="size-4 accent-terracotta-500" />
            Medical contact
          </label>
        </>
      )}
    </RecordEditor>
  )
}

// ── Vehicles ────────────────────────────────────────────────────────────────
export function VehicleEditor({ row }: { row?: VehicleRow }) {
  return (
    <RecordEditor
      id={row?.id}
      table="vehicles"
      noun="vehicle"
      action={saveVehicleAction}
      deleteConfirm="Tap again to delete it and its documents"
    >
      {() => (
        <>
          <Field label="Label">
            <input name="label" defaultValue={row?.label ?? ''} type="text" required maxLength={80} className={inputClass} placeholder="e.g. Hilux" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Make" optional>
              <input name="make" defaultValue={row?.make ?? ''} type="text" maxLength={60} className={inputClass} />
            </Field>
            <Field label="Model" optional>
              <input name="model" defaultValue={row?.model ?? ''} type="text" maxLength={60} className={inputClass} />
            </Field>
            <Field label="Year" optional>
              <input name="year" defaultValue={row?.year ?? ''} type="number" inputMode="numeric" step="1" min="1900" max="2100" className={inputClass} />
            </Field>
            <Field label="Plate" optional>
              <input name="plate" defaultValue={row?.plate ?? ''} type="text" maxLength={20} className={inputClass} />
            </Field>
          </div>
          <Field label="VIN" optional>
            <input name="vin" defaultValue={row?.vin ?? ''} type="text" maxLength={40} className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Insurance expiry" optional>
              <input name="insurance_expiry" defaultValue={row?.insurance_expiry ?? ''} type="date" className={inputClass} />
            </Field>
            <Field label="Licence expiry" optional>
              <input name="license_expiry" defaultValue={row?.license_expiry ?? ''} type="date" className={inputClass} />
            </Field>
            <Field label="Service due" optional>
              <input name="service_due_date" defaultValue={row?.service_due_date ?? ''} type="date" className={inputClass} />
            </Field>
          </div>
          <Field label="Notes" optional>
            <textarea name="notes" defaultValue={row?.notes ?? ''} rows={2} className={inputClass} />
          </Field>
        </>
      )}
    </RecordEditor>
  )
}

// ── Vehicle docs ──────────────────────────────────────────────────────────────
export function VehicleDocEditor({
  row,
  vehicles,
}: {
  row?: VehicleDocRow
  vehicles: { id: string; label: string }[]
}) {
  if (vehicles.length === 0) {
    return (
      <p className="text-sm text-sage-600">
        Add a vehicle first, then you can file its documents here.
      </p>
    )
  }
  return (
    <RecordEditor id={row?.id} table="vehicle_docs" noun="car document" action={saveVehicleDocAction}>
      {(setUploading) => (
        <>
          <Field label="Vehicle">
            <select name="vehicle_id" required defaultValue={row?.vehicle_id ?? ''} className={inputClass}>
              <option value="" disabled>Choose a vehicle…</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Kind">
            <KindSelect
              value={row?.kind}
              options={{
                insurance: 'Insurance',
                license: 'Licence',
                service: 'Service record',
                registration: 'Registration',
                other: 'Other',
              }}
            />
          </Field>
          <Field label="Expiry date" optional>
            <input name="expiry_date" defaultValue={row?.expiry_date ?? ''} type="date" className={inputClass} />
          </Field>
          <UploadField module="Documents" subcategory="Car" initialDriveFileId={row?.drive_file_id} onUploadingChange={setUploading} />
        </>
      )}
    </RecordEditor>
  )
}

// ── Warranties ────────────────────────────────────────────────────────────────
export function WarrantyEditor({ row }: { row?: WarrantyRow }) {
  return (
    <RecordEditor id={row?.id} table="warranties" noun="warranty" action={saveWarrantyAction}>
      {(setUploading) => (
        <>
          <Field label="Item">
            <input name="item" defaultValue={row?.item ?? ''} type="text" required maxLength={120} className={inputClass} placeholder="e.g. Bosch dishwasher" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Purchase date" optional>
              <input name="purchase_date" defaultValue={row?.purchase_date ?? ''} type="date" className={inputClass} />
            </Field>
            <Field label="Expiry date" optional>
              <input name="expiry_date" defaultValue={row?.expiry_date ?? ''} type="date" className={inputClass} />
            </Field>
          </div>
          <Field label="Retailer" optional>
            <input name="retailer" defaultValue={row?.retailer ?? ''} type="text" maxLength={80} className={inputClass} placeholder="e.g. Makro" />
          </Field>
          <Field label="Notes" optional>
            <textarea name="notes" defaultValue={row?.notes ?? ''} rows={2} className={inputClass} />
          </Field>
          <UploadField module="Documents" subcategory="Warranties" initialDriveFileId={row?.drive_file_id} onUploadingChange={setUploading} />
        </>
      )}
    </RecordEditor>
  )
}

// ── Gift ideas ────────────────────────────────────────────────────────────────
export function GiftIdeaEditor({
  row,
  members,
}: {
  row?: GiftIdeaRow
  members: { id: string; label: string }[]
}) {
  return (
    <RecordEditor id={row?.id} table="gift_ideas" noun="gift idea" action={saveGiftIdeaAction}>
      {() => (
        <>
          <Field label="Idea">
            <input name="idea" defaultValue={row?.idea ?? ''} type="text" required maxLength={160} className={inputClass} placeholder="e.g. Running shoes" />
          </Field>
          <Field label="For" optional>
            <select name="for_user_id" defaultValue={row?.for_user_id ?? ''} className={inputClass}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Occasion" optional>
            <input name="occasion" defaultValue={row?.occasion ?? ''} type="text" maxLength={80} className={inputClass} placeholder="e.g. Birthday" />
          </Field>
          <Field label="Estimated price (R)" optional>
            <input name="price_estimate" defaultValue={row?.price_estimate ?? ''} type="number" inputMode="decimal" step="0.01" min="0" className={inputClass} />
          </Field>
          <Field label="Link" optional>
            <input name="url" defaultValue={row?.url ?? ''} type="url" maxLength={500} className={inputClass} placeholder="https://…" />
          </Field>
          <p className="text-xs text-sage-600">
            The person a gift is for won&apos;t be able to see it — only you and anyone
            else in your household will.
          </p>
        </>
      )}
    </RecordEditor>
  )
}
