// Shows an account address without giving it away: "aiservice.kshrd213@kshrd.app" → "ais*****@k****.a**".
export function maskEmail(value: string): string {
  const at = value.lastIndexOf('@')
  if (at <= 0) return value
  const local = value.slice(0, at)
  const domain = value
    .slice(at + 1)
    .split('.')
    .map((part) => (part ? part[0] + '*'.repeat(Math.min(4, Math.max(2, part.length - 1))) : part))
    .join('.')
  return `${local.slice(0, Math.min(3, local.length))}*****@${domain}`
}
