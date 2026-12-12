import type { Rule } from './types'

// Scam stories that are common in India and that the first rule set missed.
// Most need two ideas in the same message (a story AND a demand), so that an ordinary message
// about a parcel, a bill or a new phone number does not raise a warning.

const MONEY = String.raw`(?:₹|rs\.?|inr|rupees?)\s?\d[\d,]*`
const both = (a: string, b: string, gap = 160) => [
  new RegExp(String.raw`\b(?:${a})\b.{0,${gap}}?(?:${b})`, 'gi'),
]

export const INDIA_RULES: Rule[] = [
  {
    id: 'family_emergency_money',
    title: 'Claims to be family or a friend in trouble and needs money',
    category: 'impersonation',
    severity: 'high',
    patterns: [
      ...both(
        String.raw`(?:this is |it'?s )?my new (?:number|phone)|new number|(?:phone|mobile) (?:is |was |got )?(?:lost|stolen|broken|damaged|fell)|lost my (?:phone|wallet)|stuck (?:abroad|at)|wallet (?:was|is|got) stolen`,
        String.raw`\b(?:send|transfer|need|lend|pay)\b[^.]{0,40}(?:${MONEY}|\bmoney\b|\burgently\b)`,
      ),
      ...both(String.raw`your (?:son|daughter|brother|sister|father|mother|husband|wife|child)`, String.raw`\b(?:arrested|accident|custody|jail|kidnapped|hospital)\b.{0,120}(?:${MONEY}|\bsend\b|\btransfer\b|\bbail\b)`, 60),
    ],
    explanation: 'Scammers pretend to be a relative with a new number, or say a relative is in trouble, so that you pay before you think.',
    advice: 'Call the person on the number you already have, or ask something only they would know. Do not send money until you have spoken to them.',
  },
  {
    id: 'secrecy_request',
    title: 'Asks you to keep it secret',
    category: 'impersonation',
    severity: 'medium',
    patterns: [/\b(?:do not|don'?t|dont)\s+(?:tell|inform|talk to|discuss (?:this |it )?with)\s+(?:anyone|anybody|your (?:family|parents|friends|bank)|family|parents|police|mom|dad|uncle|aunty|papa|mummy)\b/gi, /\bkeep (?:this|it) (?:a )?(?:secret|confidential between us)\b/gi],
    explanation: 'Scammers isolate you, because a friend or family member would spot the trick.',
    advice: 'Tell someone you trust right now. A genuine person will not mind if you check first.',
  },
  {
    id: 'fake_official',
    title: 'Claims to be from a government office, the police or a regulator',
    category: 'impersonation',
    severity: 'medium',
    patterns: [
      /\b(?:calling|speaking|message|notice|officer|this is|i am|we are)\b[^.]{0,25}\b(?:from|of)\s+(?:the\s+)?(?:trai|cbi|rbi|ncb|enforcement directorate|cyber (?:cell|crime)(?: department| police)?|customs(?: department)?|income tax(?: department)?|narcotics(?: department)?|crime branch|telecom department|supreme court)\b/gi,
      /\b(?:money laundering|drug trafficking|illegal (?:activity|activities|parcel|items|transactions?))\b/gi,
    ],
    explanation: 'Real agencies do not phone or message people to accuse them of crimes and settle it on the spot.',
    advice: "Stop the call or chat. Find the office's number on its official website and ask there. Nobody can arrest you over a phone or video call.",
  },
  {
    id: 'safe_account_transfer',
    title: 'Tells you to move money to a "safe" account',
    category: 'impersonation',
    severity: 'high',
    patterns: [/\b(?:transfer|move|send|deposit)\b[^.]{0,60}\b(?:safe|secure|verification|rbi|government|supervision)\s+(?:bank\s+)?(?:account|wallet)\b/gi],
    explanation: 'There is no such thing as a government or RBI "safe account". Money you move there goes straight to the scammer.',
    advice: 'Do not transfer anything. Call your bank on the number printed on your card.',
  },
  {
    id: 'parcel_customs_fee',
    title: 'Says a parcel is held and asks you to pay or act',
    category: 'impersonation',
    severity: 'high',
    patterns: both(
      String.raw`parcel|courier|package|shipment|consignment`,
      String.raw`\b(?:held|seized|stuck|on hold|detained|customs|illegal|undelivered|returned)\b.{0,120}?(?:\bpay\b|\bfees?\b|\bcharges?\b|\bduty\b|${MONEY}|\bclick\b|\bpress \d\b|\bofficer\b)`,
      80,
    ),
    explanation: 'Fake courier and customs messages ask for a small fee, card details, or scare you with "illegal items" in a parcel.',
    advice: "Do not pay or press any key. Check the tracking number on the courier's official website or app.",
  },
  {
    id: 'service_cutoff_threat',
    title: 'Threatens to cut off your electricity, SIM or another service',
    category: 'phishing',
    severity: 'medium',
    patterns: [
      ...both(
        String.raw`electricity|power supply|power connection|gas connection|water connection|sim(?: card)?|mobile (?:number|connection|service)|phone number|broadband`,
        String.raw`\b(?:disconnected|deactivated|cut off|stopped|terminated|blocked)\b.{0,160}?\b(?:tonight|today|immediately|within|in \d+ (?:hours?|minutes?)|call|contact|press \d|officer|click|download)\b`,
        60,
      ),
    ],
    explanation: 'Fake "your power or SIM will be cut tonight" messages push you to call the scammer or install an app.',
    advice: "Do not call the number in the message. Check your bill in the provider's official app, or call the number on an old bill.",
  },
  {
    id: 'advance_fee',
    title: 'Asks you to pay first to get a loan, prize or gift',
    category: 'payment_scam',
    severity: 'high',
    patterns: [
      ...both(
        String.raw`loan|lottery|lucky draw|prize|winner|won|free (?:gift|iphone|laptop|phone)|iphone|reward|cashback|refund|scholarship`,
        String.raw`\bpay\b[^.]{0,30}(?:${MONEY}|\b(?:fee|charges?|tax|gst)\b)`,
      ),
      /\b(?:file|delivery|insurance|release|clearance|gst|tax)\s+charges?\b[^.]{0,20}\b(?:first|before|to release|to claim)\b/gi,
    ],
    explanation: 'Real lenders take fees out of the loan, and real prizes are free. "Pay a little first" is how advance-fee scams start.',
    advice: 'Do not pay. If you did not enter a contest, you did not win it. Check lenders on the RBI website.',
  },
  {
    id: 'lottery_win',
    title: 'Says you won a lottery or prize',
    category: 'payment_scam',
    severity: 'medium',
    patterns: [
      /\b(?:you(?:'ve| have)?|your (?:number|sim|mobile))\b[^.]{0,30}\b(?:won|been selected|selected|is a winner)\b[^.]{0,50}\b(?:lottery|lucky draw|prize|iphone|car|lakhs?|crores?|gift (?:card|voucher|hamper))\b/gi,
      /\b(?:kbc|kaun banega crorepati)\b[^.]{0,40}\b(?:lottery|winner|prize|lucky)\b/gi,
      /\bclaim your (?:prize|reward|winnings|lottery|gift)\b/gi,
    ],
    explanation: 'You cannot win a lottery you never entered. These messages lead to a fee, or to your bank details.',
    advice: 'Ignore it and block the sender. Never share bank details to "receive" a prize.',
  },
  {
    id: 'card_details_request',
    title: 'Asks for your full card details',
    category: 'payment_scam',
    severity: 'high',
    skipIfNegated: true,
    patterns: [/\b(?:reply with|share|send|give|tell|provide|enter|confirm|update)\b[^.]{0,50}\b(?:card (?:number|no)|expiry(?: date)?|cvv|card details|atm card)\b/gi],
    explanation: 'Your card number, expiry date and CVV together are enough to spend your money online.',
    advice: 'Do not share card details in any message or call. If you already did, block the card now in your bank app.',
  },
  {
    id: 'test_payment_trick',
    title: 'Asks you to send a small "test" payment first',
    category: 'payment_scam',
    severity: 'high',
    patterns: [
      /\b(?:first )?(?:you )?(?:send|pay|transfer)\s+(?:me\s+)?(?:only\s+)?(?:₹|rs\.?|inr)\s?(?:1|2|5|10)\b(?![\d,.]\d)[^.]{0,50}\b(?:check|verify|test|confirm|working)\b/gi,
      /\b(?:enter|put|type)\b[^.]{0,20}\bupi pin\b[^.]{0,40}\b(?:receive|get|credit|refund|accept)\b/gi,
      /\b(?:accept|approve)\b[^.]{0,30}\b(?:collect|payment|upi) request\b[^.]{0,40}\b(?:receive|get|credit|refund)\b/gi,
    ],
    explanation: 'A buyer or tenant never needs you to pay, approve a request or enter a PIN in order to pay you.',
    advice: 'Do not send anything or approve any request. Receiving money by UPI needs no PIN and no payment from you.',
  },
  {
    id: 'money_doubling',
    title: 'Promises to double or multiply your money',
    category: 'investment_scam',
    severity: 'high',
    patterns: [
      /\b(?:get|receive|earn|returns?)\b[^.]{0,20}\b(?:double|triple|2x|3x|5x|10x)\b/gi,
      /\b(?:crypto|bitcoin|money|investment|trading)\b[^.]{0,20}\b(?:doubling|multiplier)\b/gi,
      /\b(?:join|add(?:ed)?)\b[^.]{0,50}\b(?:telegram|whatsapp)\b[^.]{0,60}\b(?:sure[- ]?shot|daily profits?|guaranteed|stock tips|trading tips|ipo allotment)\b/gi,
    ],
    explanation: 'Nobody can double your money on demand. Early "profits" shown in the app are fake, to make you deposit more.',
    advice: 'Do not send money or crypto. Check any adviser or platform on the SEBI website.',
  },
  {
    id: 'gift_card_request',
    title: 'Asks you to buy gift cards and send the codes',
    category: 'impersonation',
    severity: 'high',
    patterns: [/\b(?:buy|purchase|get|arrange)\b[^.]{0,50}\b(?:gift cards?|vouchers?|google play|amazon pay card|steam card)\b.{0,120}?\b(?:send|share|forward|reply)\b[^.]{0,30}\b(?:codes?|pins?|numbers?|photos?|pictures?)\b/gi],
    explanation: 'A favourite trick of people pretending to be your boss, teacher or principal. Gift card codes cannot be traced or refunded.',
    advice: 'Do not buy them. Call your boss or teacher on a number you already have.',
  },
  {
    id: 'sextortion',
    title: 'Threatens to share private photos or videos',
    category: 'blackmail',
    severity: 'high',
    patterns: [
      /\b(?:recorded|recording|video|photos?|pictures?|screenshots?)\b.{0,80}?\b(?:send|share|post|leak|upload|viral)\b[^.]{0,40}\b(?:contacts?|family|friends|everyone|social media|internet|facebook|instagram|youtube|parents|viral)\b[^.]{0,40}(?:\b(?:pay|unless|if you|hours?)\b)/gi,
      /\bpay\b.{0,60}?\b(?:or|otherwise|else)\b[^.]{0,40}\b(?:send|share|post|leak|upload|make)\b[^.]{0,40}\b(?:contacts?|family|friends|everyone|viral|social media)\b/gi,
    ],
    explanation: 'This is blackmail, and it is a crime. Paying almost never stops it: they ask for more.',
    advice: 'Do not pay and do not reply. Keep screenshots, block them, and report at cybercrime.gov.in or call 1930. You are not in trouble and you are not alone.',
  },
  {
    id: 'screen_share_support',
    title: 'Asks you to share your screen or install a support app',
    category: 'impersonation',
    severity: 'high',
    skipIfNegated: true,
    patterns: [
      /\b(?:share|sharing|mirror)\s+(?:the |your |me your )?(?:mobile |phone )?screen\b(?! (?:sharing|shot))/gi,
      /\b(?:download|install)\b[^.]{0,40}\b(?:support app|helpdesk app|\.?apk\b|screen[- ]?shar\w+ app)/gi,
    ],
    explanation: 'Anyone who can see your screen can read your OTPs. Apps sent as files (APK) can take over your phone.',
    advice: 'Do not share your screen or install the app. Contact the company through its official app.',
  },
  {
    id: 'compulsory_kit_payment',
    title: 'Makes you pay for a training kit or seat',
    category: 'job_scam',
    severity: 'high',
    patterns: [
      /\b(?:training|starter|joining|work)\s+kit\b[^.]{0,60}(?:₹|\brs\.?|\binr)\s?\d/gi,
      /\bpay\b[^.]{0,30}\b(?:to )?(?:reserve|confirm|book|secure|block)\b[^.]{0,15}\b(?:seat|slot|position|job|internship)\b/gi,
    ],
    explanation: 'Employers pay you, not the other way round. A "refundable" kit or seat fee is not refunded.',
    advice: "Do not pay. Contact the company's HR through its official website.",
  },
]
