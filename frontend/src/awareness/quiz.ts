export type Question = {
  id: string
  guide?: string
  question: string
  options: string[]
  correct: number
  explanation: string
}

export const QUESTIONS: Question[] = [
  {
    id: 'q1', guide: 'upi-qr-scams',
    question: 'A message says: "Scan this QR code and enter your UPI PIN to receive Rs 5,000." What should you do?',
    options: ['Scan it, because money is coming in', 'Scan it, but do not type the PIN', 'Do not scan it. Receiving money never needs a scan or a PIN', 'Forward it to your friends so they can earn too'],
    correct: 2,
    explanation: 'Scanning and approving a payment request sends money out. You never need a PIN to receive money.',
  },
  {
    id: 'q2', guide: 'fake-jobs',
    question: 'A recruiter says you are selected for an internship and asks for a Rs 999 registration fee. What is true?',
    options: ['Small fees are normal for internships', 'Genuine employers do not charge candidates, so you should stop', 'Pay, but ask for a receipt', 'Pay half now and half later'],
    correct: 1,
    explanation: 'Real employers do not charge you to apply, train or join. A fee request is the clearest sign of a job scam.',
  },
  {
    id: 'q3', guide: 'kyc-otp-phishing',
    question: 'Which is a safe thing to do with an OTP?',
    options: ['Read it out to the bank staff who called you', 'Share it with a delivery person on the phone', 'Never share it with anyone', 'Post it in a group to prove your identity'],
    correct: 2,
    explanation: 'Banks and genuine companies never ask for your OTP. Anyone who does is trying to get into your account.',
  },
  {
    id: 'q4', guide: 'kyc-otp-phishing',
    question: 'A link starts with https:// and shows a padlock. Does that prove the website is safe?',
    options: ['Yes, always', 'No. Scam websites can use https too', 'Yes, if the padlock is green', 'Yes, if the link is short'],
    correct: 1,
    explanation: 'The padlock only means the connection is encrypted. It does not tell you who runs the site.',
  },
  {
    id: 'q5', guide: 'digital-arrest',
    question: 'A caller in a police uniform says you are under "digital arrest" and must pay to settle the case. Best response?',
    options: ['Pay quickly to avoid arrest', 'Stay on the call and follow every instruction', 'Hang up. There is no "digital arrest", and police do not demand money by call', 'Send your Aadhaar so they can verify you'],
    correct: 2,
    explanation: 'No legal process called "digital arrest" exists. Scammers use fear and secrecy. Tell someone and hang up.',
  },
  {
    id: 'q6', guide: 'task-scams',
    question: 'A group paid you Rs 150 for liking videos, and now asks for a Rs 3,000 deposit to unlock higher pay. What does this suggest?',
    options: ['A normal part-time job', 'A task scam. Stop at the deposit request', 'You should deposit a smaller amount first', 'You should ask friends to join'],
    correct: 1,
    explanation: 'Small early payouts build trust. The deposit is the trap, and withdrawals do not work.',
  },
  {
    id: 'q7', guide: 'investment-scams',
    question: 'Which is a red flag in an investment offer?',
    options: ['Guaranteed high returns with no risk', 'The adviser is registered on the regulator\'s website', 'Written details of the risks', 'Time to think before deciding'],
    correct: 0,
    explanation: 'No genuine investment can guarantee high returns without risk. Verify advisers on the official regulator site.',
  },
  {
    id: 'q8', guide: 'blackmail',
    question: 'A stranger threatens to share your private photos unless you pay. What should you do?',
    options: ['Pay once to end it', 'Do not pay. Stop replying, save evidence and report it', 'Delete everything and tell no one', 'Send more photos to prove you are cooperating'],
    correct: 1,
    explanation: 'Paying usually leads to more demands. Keep evidence, report it, and tell someone you trust. It is not your fault.',
  },
  {
    id: 'q9', guide: 'fake-support',
    question: 'A "support agent" asks you to install AnyDesk to fix your bank problem. What should you do?',
    options: ['Install it and give the code', 'Install it but do not share the code', 'Refuse. Call the number on your card or the official site', 'Install it on an old phone instead'],
    correct: 2,
    explanation: 'Remote-access apps give full control of your device. Genuine banks do not ask you to install them.',
  },
  {
    id: 'q10', guide: 'upi-qr-scams',
    question: 'You receive money by mistake and the sender asks you to send it back right away. Best step?',
    options: ['Send it back immediately', 'Do not send it yourself. Tell your bank and let them reverse it', 'Keep it and say nothing', 'Send half back'],
    correct: 1,
    explanation: '"Wrong transfer" is a known trick. Let your bank handle the reversal.',
  },
  {
    id: 'q11', guide: 'fake-jobs',
    question: 'Which recruiter email is more suspicious for a big, well-known company?',
    options: ['careers@ its own official website domain', 'hr.companyname.jobs@gmail.com', 'Both look equally fine', 'Neither is suspicious'],
    correct: 1,
    explanation: 'Large companies write from their own domain. A free address needs checking through the official website.',
  },
  {
    id: 'q12',
    question: 'You already paid a scammer. What is a useful first step?',
    options: ['Wait and see if they reply', 'Call your bank and the 1930 helpline quickly', 'Pay again to recover the money', 'Delete the chats'],
    correct: 1,
    explanation: 'Fast reporting improves the chances of action. Keep the chats as evidence. The Emergency page has a full checklist.',
  },
]
