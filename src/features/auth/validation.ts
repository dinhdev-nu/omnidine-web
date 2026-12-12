export function passwordError(password: string): string | undefined {
  const length = Array.from(password).length
  if (length < 8 || length > 64) return "Mật khẩu cần từ 8 đến 64 ký tự."
  if (new TextEncoder().encode(password).length > 72) {
    return "Mật khẩu vượt quá 72 byte. Hãy dùng ít ký tự có dấu hoặc biểu tượng hơn."
  }
}
