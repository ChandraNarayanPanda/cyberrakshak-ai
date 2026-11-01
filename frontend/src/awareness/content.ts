export type Category = 'Jobs' | 'Payments' | 'Phishing' | 'Impersonation' | 'Investment' | 'Blackmail'

export type Guide = {
  slug: string
  title: string
  tagline: string
  category: Category
  minutes: number
  emoji: string
  image?: string
  accent: string
  sensitive?: boolean
  intro: string
  howItWorks: string[]
  redFlags: string[]
  whatToDo: string[]
  ifHappened: string
  tool?: { label: string; to: string }
}

export const CATEGORIES: Category[] = ['Jobs', 'Payments', 'Phishing', 'Impersonation', 'Investment', 'Blackmail']

export const GUIDES: Guide[] = [
  {
    slug: 'fake-jobs',
    title: 'Fake jobs and internships',
    tagline: 'Real employers never charge you to join.',
    category: 'Jobs',
    minutes: 4,
    emoji: '💼',
    image: '/images/job-offer-poster.webp',
    accent: 'from-blue-600/40 to-cyan-500/20',
    intro:
      'Scammers post attractive openings, or message you first, and then ask for money or documents. Students and freshers are targeted because many have not seen a real hiring process yet.',
    howItWorks: [
      'You see a post or get a message about an easy job, a work-from-home role or a guaranteed internship.',
      'You are "selected" quickly, often after a short chat or online form and no real interview.',
      'Then comes a payment: registration, training, a security deposit, a kit or a laptop.',
      'After you pay, there is another fee, or the recruiter disappears. Some scammers also collect Aadhaar, PAN and bank details to misuse.',
    ],
    redFlags: [
      'Any fee to apply, train or join. Genuine employers do not charge candidates.',
      'An offer you never applied for, or hiring that happens only on Telegram or WhatsApp.',
      'A recruiter for a well-known company writing from a free email address such as Gmail.',
      'Pressure to pay or reply right now or "lose your seat".',
      'Requests for Aadhaar, PAN or bank details before a verified offer.',
      'Pay far above normal for very little work. This is a warning sign, but not proof by itself.',
    ],
    whatToDo: [
      'Type the company\'s website address yourself, open its Careers page and check that this exact role is listed.',
      'Contact HR using a phone number or email you find on the official site, not the one in the offer.',
      'Ask your college placement cell before you pay or share documents.',
      'Never pay to get a job. If you are asked to, stop.',
      'Use JobGuard AI for a quick check and a verification checklist.',
    ],
    ifHappened:
      'If you already paid or shared documents, tell your bank, call 1930 and report on cybercrime.gov.in. The Emergency page has a checklist for fake job payments.',
    tool: { label: 'Check an offer with JobGuard AI', to: '/jobguard' },
  },
  {
    slug: 'upi-qr-scams',
    title: 'UPI and QR code scams',
    tagline: 'You never need a PIN or a scan to receive money.',
    category: 'Payments',
    minutes: 4,
    emoji: '📱',
    image: '/images/piggy.webp',
    accent: 'from-amber-500/30 to-red-500/20',
    intro:
      'These scams rely on one confusion: scanning a QR code or approving a request always sends money out of your account. It never brings money in.',
    howItWorks: [
      'A "buyer" or "agent" says they will pay you and sends a QR code or a payment request.',
      'They tell you to scan it and enter your UPI PIN to "receive" the money.',
      'Approving it pays them. Receiving money never needs your PIN.',
      'Variations: fake refund or cashback links, a "wrong transfer" you are asked to send back, and QR stickers pasted over a shop\'s real code.',
    ],
    redFlags: [
      'Anyone asking you to scan a code or enter a PIN in order to receive money.',
      'A payment request you did not expect.',
      'A caller who stays on the line while you pay.',
      'Pressure to return a "wrong transfer" immediately.',
      'A QR sticker that looks pasted over another one.',
    ],
    whatToDo: [
      'Remember: a PIN is only for paying.',
      'Read the payee name and amount on your payment app before you approve anything.',
      'If money arrives by mistake, do not send it back yourself. Tell your bank and let them reverse it.',
      'At a shop, check that the name shown on your app matches the shop.',
      'Use the QR Checker to see what a code contains before you pay.',
    ],
    ifHappened:
      'Call your bank or payment app right away, then 1930, and report on cybercrime.gov.in. Keep screenshots of the chat and the transaction.',
    tool: { label: 'Check a QR code', to: '/qr' },
  },
  {
    slug: 'kyc-otp-phishing',
    title: 'KYC, OTP and "account blocked" messages',
    tagline: 'Banks never ask for your OTP or PIN.',
    category: 'Phishing',
    minutes: 4,
    emoji: '🏦',
    accent: 'from-cyan-500/30 to-blue-700/30',
    intro:
      'A message or call says your KYC has expired, your account will be blocked, or you have won a reward. It pushes you to click a link or share an OTP. This is called phishing.',
    howItWorks: [
      'An SMS, WhatsApp message or call creates panic with a deadline.',
      'It includes a link that opens a copy of a bank or government website.',
      'Whatever you type goes to the scammer. An OTP lets them approve payments from your account.',
    ],
    redFlags: [
      'An urgent deadline and a threat to block your account.',
      'A link to a website you do not recognize, or a shortened link.',
      'A request for an OTP, PIN, CVV or password.',
      'A domain that is slightly off, such as paypa1 instead of paypal, or an extra word like "secure-login".',
      'A "bank agent" who asks you to install an app.',
    ],
    whatToDo: [
      'Never share an OTP, PIN, CVV or password with anyone.',
      'Do not click the link. Open your bank\'s official app, or type its website address yourself.',
      'Call the number printed on your card or on the bank\'s official website.',
      'A padlock or https does not prove a site is genuine. Scam sites use it too.',
      'Paste the message or link into our checkers to see the warning signs.',
    ],
    ifHappened:
      'If you shared an OTP or entered card details, call your bank immediately, block the card, then call 1930 and report on cybercrime.gov.in.',
    tool: { label: 'Check a message or link', to: '/analyze' },
  },
  {
    slug: 'task-scams',
    title: 'Task and part-time earning scams',
    tagline: 'If you must deposit money to earn money, it is a scam.',
    category: 'Jobs',
    minutes: 3,
    emoji: '🧩',
    accent: 'from-violet-500/30 to-blue-600/20',
    intro:
      'You are offered money for liking videos, rating products or doing simple tasks. Early payouts build trust, then the real trap begins.',
    howItWorks: [
      'A message invites you to earn from simple online tasks.',
      'You receive a few small payments, so it feels real.',
      'Then a "manager" asks you to deposit money to unlock higher-paying tasks or to withdraw your earnings.',
      'The amounts keep growing, and the withdrawal never works.',
    ],
    redFlags: [
      'Payment for liking, subscribing, rating or reviewing.',
      'A deposit is needed before you can earn or withdraw.',
      'A Telegram group full of "members" posting payout screenshots. These can be fake.',
      'A manager who pushes you to add more money to "recover" what you already put in.',
    ],
    whatToDo: [
      'Stop at the very first deposit request.',
      'Do not add more money to recover earlier deposits.',
      'Save screenshots, then leave the group and report the account in the app.',
      'Paste the invitation into the Message checker to see the warning signs.',
    ],
    ifHappened:
      'Tell your bank or payment app, call 1930 and report on cybercrime.gov.in. Keep the chat, the payment receipts and the account names.',
    tool: { label: 'Check a message', to: '/analyze' },
  },
  {
    slug: 'digital-arrest',
    title: 'Fake police and "digital arrest" calls',
    tagline: 'There is no "digital arrest". Hang up.',
    category: 'Impersonation',
    minutes: 4,
    emoji: '🚔',
    accent: 'from-red-600/30 to-slate-700/30',
    intro:
      'Callers pretend to be police, customs or other officials and say you are linked to a crime. They try to frighten you into paying. Real agencies do not work this way.',
    howItWorks: [
      'You get a call or video call. The person claims a parcel in your name has illegal items, or that your SIM or Aadhaar is linked to a crime.',
      'They tell you that you are under "digital arrest", to stay on the call and not tell anyone.',
      'They demand money to "verify" your funds or "settle" the case, often to a personal account.',
      'Fake uniforms, ID cards and official-looking papers are shown on screen to make it look real.',
    ],
    redFlags: [
      'Threats of arrest and an order to stay on the call.',
      'A demand for money by call, UPI or transfer.',
      'Being told to keep it secret from family.',
      'A call that begins with a "courier" or "telecom" message and is passed to a "police officer".',
      'Requests to install an app or share your screen.',
    ],
    whatToDo: [
      'Hang up. There is no legal process called "digital arrest", and genuine police do not demand money over a call.',
      'Tell your family or a friend right away. Scammers rely on secrecy.',
      'To check, call your local police station using a number you find yourself.',
      'Never install apps or share your screen at a caller\'s request.',
    ],
    ifHappened:
      'If you paid or shared documents, call your bank, then 1930, and report on cybercrime.gov.in. Keep the phone numbers and screenshots.',
    tool: { label: 'Open the Emergency page', to: '/emergency' },
  },
  {
    slug: 'investment-scams',
    title: 'Investment and crypto lures',
    tagline: 'Guaranteed high returns are a red flag.',
    category: 'Investment',
    minutes: 4,
    emoji: '📈',
    accent: 'from-emerald-500/25 to-cyan-600/25',
    intro:
      'Fake trading apps and "insider tip" groups promise quick profits. The profits are only numbers on a screen.',
    howItWorks: [
      'A stranger or a chat group promises high, guaranteed returns on shares, crypto or a "trading app".',
      'A small first withdrawal works, to build your trust.',
      'You are pushed to invest much more. The app shows large profits.',
      'When you try to withdraw, new "taxes" or "fees" appear, and the money never comes out.',
    ],
    redFlags: [
      'Guaranteed or very high returns with no risk.',
      '"Insider tips" from strangers on Telegram or WhatsApp.',
      'An app that is not on your phone\'s official store, or a link sent by a stranger.',
      'Pressure to invest quickly, or fees to withdraw.',
    ],
    whatToDo: [
      'Invest only through platforms and advisers that are registered. Look them up on the regulator\'s official website (such as SEBI), typing the address yourself.',
      'Never invest because someone you met online said so.',
      'Stop sending money the moment a withdrawal fee is demanded.',
      'Talk to a trusted adult before putting in savings.',
    ],
    ifHappened:
      'Stop all payments, tell your bank, call 1930 and report on cybercrime.gov.in. Save chats, app names and payment receipts.',
    tool: { label: 'Check a message', to: '/analyze' },
  },
  {
    slug: 'blackmail',
    title: 'Sextortion and blackmail',
    tagline: 'It is not your fault, and help is available.',
    category: 'Blackmail',
    minutes: 4,
    emoji: '🛟',
    accent: 'from-rose-500/25 to-indigo-600/25',
    sensitive: true,
    intro:
      'Someone threatens to share your private pictures or videos unless you pay. Many people of all ages are targeted, and the blame belongs to the person making the threats.',
    howItWorks: [
      'A new online "friend" becomes close quickly and moves to private video chat.',
      'They persuade you to share intimate pictures, or they record the call.',
      'They threaten to send these to your family and contacts unless you pay.',
      'Paying rarely ends it. The demands usually grow.',
    ],
    redFlags: [
      'A stranger who becomes romantic or very friendly fast.',
      'A request for intimate photos or a private video call.',
      'Threats that name your family, friends or college.',
      'Demands for money in repeated small amounts.',
    ],
    whatToDo: [
      'Do not pay and do not send anything more.',
      'Stop replying. Save screenshots of the messages, profile, usernames and numbers.',
      'Report and block the account on the platform.',
      'Report on cybercrime.gov.in or call 1930. StopNCII.org can help stop intimate images from spreading on supported platforms.',
      'Tell someone you trust, such as a family member, friend or counselor.',
      'If you feel unsafe or hopeless, call 112, or Tele-MANAS at 14416, right now.',
    ],
    ifHappened:
      'The Emergency page has a gentle, step-by-step checklist for blackmail. You can open it any time.',
    tool: { label: 'Open the Emergency page', to: '/emergency' },
  },
  {
    slug: 'fake-support',
    title: 'Fake customer care and remote-access apps',
    tagline: 'Never install an app because a caller asks.',
    category: 'Impersonation',
    minutes: 4,
    emoji: '🎧',
    accent: 'from-sky-500/30 to-indigo-600/25',
    intro:
      'Fake "support agents" want control of your phone or computer. With it, they can read OTPs and move your money.',
    howItWorks: [
      'You search for a company\'s customer care number and call a fake one that appears in results or on social media. Or a caller claims to be from your bank or a courier.',
      'They ask you to install a screen-sharing app such as AnyDesk, TeamViewer or QuickSupport, "to fix a problem" or "process a refund".',
      'You give them the code, and they can now see your screen and use your banking apps.',
    ],
    redFlags: [
      'A support number taken from a search result or a post, instead of the official site.',
      'A request to install an app or to read out a 9-digit code.',
      'Being told to open your banking app while they watch.',
      'A caller who tells you to stay on the line.',
    ],
    whatToDo: [
      'Take customer care numbers only from the official app, website or your card.',
      'Never install a remote-access app at a caller\'s request.',
      'If you did: uninstall it, turn off the internet, call your bank, and change passwords from a different device.',
      'Check a suspicious message with our Message checker.',
    ],
    ifHappened:
      'Follow the "I installed a suspicious app" checklist on the Emergency page, and call your bank and 1930 if money moved.',
    tool: { label: 'Open the Emergency page', to: '/emergency' },
  },
]
