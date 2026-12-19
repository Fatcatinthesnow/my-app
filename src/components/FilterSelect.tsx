interface FilterSelectProps<T extends string | number> {
  /** Read by screen readers; the options themselves say what the menu does ("All tracks", "By firm"). */
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** A compact dropdown for narrowing or arranging a list. */
export function FilterSelect<T extends string | number>({ label, options, value, onChange }: FilterSelectProps<T>) {
  return (
    <select
      className="filter-select"
      aria-label={label}
      value={String(value)}
      onChange={(event) => {
        const chosen = options.find((option) => String(option.value) === event.target.value)
        if (chosen) onChange(chosen.value)
      }}
    >
      {options.map((option) => (
        <option key={String(option.value)} value={String(option.value)}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
