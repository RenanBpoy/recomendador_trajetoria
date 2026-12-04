export function isDisciplineCode(value) {
  const code = String(value ?? '').trim().toUpperCase()
  return /^[A-Z0-9][A-Z0-9._-]{1,39}$/.test(code) && /[0-9]/.test(code)
}
