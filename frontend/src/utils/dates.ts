export const displayDate = (value: string, time = false) =>
  new Date(value).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    ...(time && { hour: 'numeric', minute: '2-digit' }),
  })

export function localDeadline(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
