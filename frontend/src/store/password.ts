// A short list of passwords that are tried first by attackers.
const COMMON = new Set([
  'password', 'password1', 'password12', 'password123', 'password1234', 'passw0rd', 'p@ssw0rd', 'p@ssword', 'password@123',
  '12345678', '123456789', '1234567890', '12341234', '11111111', '00000000', '87654321', '123123123', '1q2w3e4r', '1q2w3e4r5t',
  'qwerty123', 'qwertyui', 'qwertyuiop', 'qwerty@123', 'asdfghjk', 'asdfghjkl', 'zxcvbnm123',
  'iloveyou', 'iloveyou1', 'welcome1', 'welcome123', 'letmein123', 'admin123', 'admin@123', 'abc12345', 'abcd1234', 'test1234',
  'india123', 'india@123', 'cricket123', 'sachin10', 'cyberrakshak', 'cyberrakshak123',
])

const lettersOnly = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

/** What is wrong with a new password, or null if it is fine. */
export function passwordProblem(password: string, email = ''): string | null {
  if (!password) return 'Please enter a password.'
  if (password.length < 8 || password.length > 128) return 'Password must be 8 to 128 characters long.'
  if (COMMON.has(password.toLowerCase())) return 'That password is too common. Please choose one that is harder to guess.'
  const emailName = lettersOnly(email.split('@')[0])
  if (emailName.length >= 4 && lettersOnly(password).includes(emailName)) return 'Your password should not contain the first part of your email address.'
  if (/^(.)\1+$/.test(password)) return 'Your password cannot be one character repeated.'
  return null
}
