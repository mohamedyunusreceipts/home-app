'use client'

/** On/off switch with a full-size tap target. */
export function Switch({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string
  checked: boolean
  disabled?: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="-my-[7px] shrink-0 py-[7px] disabled:opacity-50"
    >
      <span
        className="flex h-[30px] w-[52px] items-center rounded-full px-[3px] transition-colors"
        style={{ backgroundColor: checked ? '#5F8160' : '#CDBEA3' }}
      >
        <span
          className="size-[24px] rounded-full bg-white shadow-sm transition-transform"
          style={{ transform: checked ? 'translateX(22px)' : 'none' }}
        />
      </span>
    </button>
  )
}
