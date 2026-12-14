

export function Filter({ name, value, options, set }: {
  name: string; value: string; options: Record<string, string>; set: (v: string) => void
}) {
  return <select aria-label={name} value={value} onChange={e => set(e.target.value)}>
    {Object.entries(options).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
  </select>
}
