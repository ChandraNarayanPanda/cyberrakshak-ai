export type BotLink = { label: string; to?: string; href?: string }
export type BotReply = { text: string; links?: BotLink[]; chips?: string[] }

type Intent = { id: string; priority: number; patterns: RegExp[]; reply: BotReply }

export const WELCOME: BotReply = {
  text:
    "Namaste! 👋 I'm **Rakshak**, your guide to CyberRakshak AI.\n\nI can explain how the app works, walk you through each feature step by step, and share simple tips to stay safe from online scams. What would you like to know?",
  chips: [
    'What can you do?',
    'Quick tour',
    'How do I check a message?',
    'How do I check a link?',
    'I think I was scammed',
    'Is my data private?',
  ],
}

const MORE = ['Quick tour', 'How do I check a message?', 'Is my data private?', 'What is coming soon?']

const INTENTS: Intent[] = [
  {
    id: 'distress',
    priority: 1000,
    patterns: [/suicid|kill myself|end my life|want to die|self[- ]?harm|hurt myself/],
    reply: {
      text:
        "I'm really sorry you're going through this. You matter, and you don't have to face it alone.\n\nIf you are in immediate danger, please call **112** (India's emergency number) right now. You can also call **Tele-MANAS at 14416**, India's mental-health helpline, or talk to a family member or friend you trust.\n\nI'm only a guide for this app, so I can't give the support a real person can, but please reach out to someone today.",
      links: [{ label: '📞 Call 112', href: 'tel:112' }, { label: '📞 Call 14416', href: 'tel:14416' }],
    },
  },
  {
    id: 'emergency',
    priority: 30,
    patterns: [
      /scammed|lost (my )?money|cheated|defrauded|fraud(ed)?|hacked|taken over|blackmail|sextort|threaten|unauthori[sz]ed|stolen|money (was )?(taken|deducted)|paid (a )?fee/,
      /shared (my )?(otp|pin|password|cvv)|gave (my )?(otp|pin|password)|what (do|should) i do (now|if)|i need help|help me/,
    ],
    reply: {
      text:
        "I'm sorry this happened. It can happen to anyone, and it is not your fault. Please act quickly:\n\n1. **Call your bank or payment app now** and ask them to block the card or account.\n2. **Call 1930**, India's cyber crime helpline, and report at cybercrime.gov.in.\n3. **Save evidence**: screenshots, chats, numbers, transaction details.\n4. **Do not send more money** for any \"fee\" to get your money back.\n5. **Change passwords** from a device you trust.\n\nRecovery can't be guaranteed, but fast reporting helps. Our Emergency page has a checklist for your exact situation.",
      links: [
        { label: '🚨 Open Emergency page', to: '/emergency' },
        { label: '📞 Call 1930', href: 'tel:1930' },
        { label: 'cybercrime.gov.in ↗', href: 'https://cybercrime.gov.in/' },
      ],
      chips: ['What are the helplines?', 'Is my data private?'],
    },
  },
  {
    id: 'helplines',
    priority: 25,
    patterns: [/1930|helpline|cyber ?crime|report (a |the )?(scam|fraud)|police|complaint|portal|where (do|can) i report/],
    reply: {
      text:
        "In India:\n• **1930**: national cyber crime helpline. Call it quickly if money was lost.\n• **cybercrime.gov.in**: the official portal to file a complaint.\n• **112**: emergency number if you or someone is in danger.\n• Your **bank or payment app**: call them first to block the card or account.\n\nI'd suggest re-checking numbers on official sites, since they can change.",
      links: [
        { label: '📞 Call 1930', href: 'tel:1930' },
        { label: 'cybercrime.gov.in ↗', href: 'https://cybercrime.gov.in/' },
        { label: '🚨 Emergency page', to: '/emergency' },
      ],
    },
  },
  {
    id: 'greeting',
    priority: 0,
    patterns: [/\b(hi|hii+|hello|hey|namaste|namaskar|good (morning|afternoon|evening))\b/],
    reply: { text: 'Hello! 😊 Great to see you. What would you like to know about CyberRakshak AI?', chips: MORE },
  },
  {
    id: 'thanks',
    priority: 0,
    patterns: [/\b(thanks|thank you|thx|awesome|great|helpful|nice|cool)\b/],
    reply: { text: "You're welcome! 😊 If you want to try it, the Analyze page is a good place to start. Anything else I can explain?", chips: MORE, links: [{ label: 'Open Analyze', to: '/analyze' }] },
  },
  {
    id: 'bye',
    priority: 0,
    patterns: [/\b(bye|goodbye|see you|good night)\b/],
    reply: { text: 'Take care, and stay safe online! 🛡️ Remember: **think before you click**. I am here whenever you need me.' },
  },
  {
    id: 'menu',
    priority: 5,
    patterns: [/^\s*(help|menu|options|\?)\s*$/],
    reply: { text: 'Here are some things I can help with:', chips: ['What can you do?', 'Quick tour', 'How do I check a message?', 'How do I check a link?', 'Scam safety tips', 'Is my data private?'] },
  },
  {
    id: 'who',
    priority: 12,
    patterns: [/who are you|your name|are you (a |an )?(human|real|bot|ai|robot|chatgpt|person)|what are you|talking to/],
    reply: {
      text:
        "I'm **Rakshak**, the friendly guide of CyberRakshak AI. 🤖 I'm an automated assistant, not a human. I answer from a built-in guide about this app and basic scam safety, so I can't chat about other topics or check a message myself. For that, use the Analyze page.",
      chips: MORE,
    },
  },
  {
    id: 'what_is',
    priority: 10,
    patterns: [/what is (this|cyberrakshak|the app)|about (this|the) (app|website|project|platform|site)|what does (it|this) do|purpose|tell me about/],
    reply: {
      text:
        "**CyberRakshak AI** helps you stay safe from online scams. Today you can:\n• Paste a suspicious **message** and see the exact warning signs\n• JobGuard AI: checks job and internship offers\n• Check a **link** for lookalike brands, shorteners and other red flags (we never open it)\n• Get step-by-step help if you think you were scammed\n• Make an account to keep a **private history** of your checks\n\nEvery warning shows its **evidence**, and we tell you what we could **not** verify. No tool can catch every scam, so it's a helper, not a guarantee.",
      chips: ['Quick tour', 'How accurate is it?', 'What is coming soon?'],
    },
  },
  {
    id: 'features',
    priority: 10,
    patterns: [/feature|what can (i|you|it|we) do|capabilit|modules|tools|functions|what do you offer/],
    reply: {
      text:
        "**Working today ✅**\n• Scam Detection: checks messages for warning signs\n• JobGuard AI: checks job and internship offers\n• LinkShield: inspects links (we never open them) and can optionally check Google Safe Browsing\n• QR Safety Checker: reads a QR photo and shows where it leads\n• Screenshot Analyzer: reads the text in a chat screenshot and checks it\n• Cyber Awareness Hub: 8 scam guides and a safety quiz\n• Community Watch: report and look up suspicious links, numbers, UPI IDs and emails\n• Emergency Response: 7 situation guides, helplines, incident summary\n• Accounts, a personal Dashboard, My Reports and a Privacy Center\n• Explainable results: evidence and \"what could not be verified\"\n\n**Coming soon 🚧**\n• Community scam reports",
      links: [{ label: 'Open Analyze', to: '/analyze' }],
      chips: ['Quick tour', 'What is coming soon?'],
    },
  },
  {
    id: 'tour',
    priority: 15,
    patterns: [/get(ting)? started|how (do i|to) (use|start)|where (do i|to|should i) start|tutorial|guide me|step by step|walk ?through|tour|how does (it|this|the app) work|how it works/],
    reply: {
      text:
        "Here's a quick tour:\n\n1. **Analyze**: paste a suspicious message or link and click Analyze.\n2. **Read the result**: you get a label, the warning signs, the evidence, and next steps.\n3. **Verify**: contact the real company using a number or website you find yourself.\n4. **Emergency**: if you already paid or shared details, open the Emergency page.\n5. **Sign up (optional)**: keep a private history in My Reports.\n\nWant details on any step?",
      links: [{ label: 'Go to Analyze', to: '/analyze' }, { label: 'Emergency page', to: '/emergency' }],
      chips: ['How do I check a message?', 'How do I check a link?', 'What do the results mean?', 'How do I sign up?'],
    },
  },
  {
    id: 'check_message',
    priority: 18,
    patterns: [/(check|analy[sz]e|scan|test|verify|paste).*(message|sms|email|whatsapp|text|dm)|message (checker|analy)|scam detection/],
    reply: {
      text:
        "To check a message:\n\n1. Open **Analyze** and stay on the **Message** tab.\n2. Paste the SMS, email, WhatsApp text or job offer. Remove real passwords, OTPs and card numbers first.\n3. Click **Analyze**.\n4. Read the colored card: the overall label comes first.\n5. Open each **warning sign** to see the exact words that triggered it and why it matters.\n6. Follow **Recommended next steps** and read **What could not be verified**.\n\nTip: links inside the message are checked too.",
      links: [{ label: 'Open Analyze', to: '/analyze' }],
      chips: ['What do the results mean?', 'How do I check a link?', 'How accurate is it?'],
    },
  },
  {
    id: 'check_link',
    priority: 18,
    patterns: [/(check|analy[sz]e|scan|test|verify).*(link|url|website|site|domain)|linkshield|is (this|the|that) (link|url|site|website)|suspicious link/],
    reply: {
      text:
        "To check a link with **LinkShield**:\n\n1. Open **Analyze** and click the **Link (LinkShield)** tab.\n2. Paste the full address, for example https://example.com/page.\n3. Click **Analyze**.\n\nIt looks for lookalike brand names, shortened links, raw IP addresses, tricks with the @ sign, odd endings and suspicious words.\n\n**Good to know:** we never open the link, and by default we don't check threat databases. If you tick the option, the link address is sent to **Google Safe Browsing** for a reputation check. A padlock or https does **not** mean a site is safe.",
      links: [{ label: 'Open Analyze', to: '/analyze' }],
      chips: ['What do the results mean?', 'Scam safety tips', 'How accurate is it?'],
    },
  },
  {
    id: 'labels',
    priority: 16,
    patterns: [/high concern|caution|label|what do (the )?results? mean|result.*mean|mean(ing)? of|no significant|unable to determine|understand (the )?(result|report)|risk (level|score)|colou?r/],
    reply: {
      text:
        "The result card shows one of five labels:\n• ⛔ **Flagged by Google Safe Browsing**: you ticked the optional reputation check on a link, and Google possibly lists it as unsafe. Google's lists are not perfect.\n• 🔴 **High concern**: several significant warning signs. Don't act on it before verifying.\n• 🟠 **Caution**: some suspicious signs that need checking.\n• 🔵 **No significant indicators found**: our checks found nothing big. This does **not** mean it's safe.\n• ⚪ **Unable to determine**: not enough text, or a check wasn't possible.\n\nWe show evidence instead of a percentage, because a made-up score could mislead you.",
      chips: ['How accurate is it?', 'How do I check a message?'],
    },
  },
  {
    id: 'accuracy',
    priority: 16,
    patterns: [/accura|reliab|trust (it|this|the)|guarantee|false (positive|negative)|how good|machine learning|\bml\b|\bmodel\b|ai model|miss (a )?scam|100 ?%|how does (the )?detection/],
    reply: {
      text:
        "Honest answer: it is a **first-stage checker**. It uses a starter set of fixed rules (version rules-0.1.0) and link checks. **No machine-learning model has been trained yet**, so it can miss real scams and can flag honest messages.\n\nOn our own **made-up** test set of English messages, it warned on about **68%** of the scams and wrongly warned on about **17%** of the honest ones. It does worst on impersonation scams (\"Hi mom, new number\", fake officials), and it warns on honest recruiters who use Gmail. These numbers are **not** real-world accuracy.\n\nUse it as a second opinion, never as proof. Always verify through the official website or phone number that **you** find yourself.",
      chips: ['What do the results mean?', 'What is coming soon?', 'Scam safety tips'],
    },
  },
  {
    id: 'privacy',
    priority: 16,
    patterns: [/privacy|private|stor(e|ed|age)|saved?\b|my data|delete|safe to paste|secure|encrypt|retention|30 days|who can see|share my/],
    reply: {
      text:
        "Here is how your data is handled:\n• The full message or image you check is **not stored**. Only a short **result summary** is saved (label, categories, warning titles, and the short matched phrases with long numbers hidden).\n• Summaries **auto-delete**: after 7, 30 or 90 days if you are logged in (your choice, default 30), or after 30 days for guests. Logged in, you can also turn saving off.\n• Logged in: only you can see and delete them. As a guest, results aren't linked to anyone.\n• We **never open** your links. (If you tick the optional Google Safe Browsing check, that link address is sent to Google.)\n• Passwords are **hashed**, not stored as plain text.\n• Data lives in a cloud database (MongoDB Atlas).\n• One login cookie only. No tracking, ads or analytics.\n• This chat runs in your browser and sends nothing.\n\nThe full details are in the **Privacy Policy**. Still, please don't type passwords, OTPs or card numbers anywhere, including here.",
      links: [{ label: 'Privacy Policy', to: '/privacy' }, { label: 'Privacy Center', to: '/privacy-center' }],
      chips: ['How do I sign up?', 'How accurate is it?', 'Terms of use'],
    },
  },
  {
    id: 'account',
    priority: 15,
    patterns: [/account|sign ?up|register|log ?in|login|log ?out|logout|my reports|history|profile|forgot password|reset password/],
    reply: {
      text:
        "An account is optional. It lets you keep a private history.\n\n1. Click **Sign up** in the top bar.\n2. Enter your name, email and a password of at least 8 characters.\n3. Analyze something while logged in.\n4. Open **My Reports** to see it. Use **Delete** to remove any report.\n5. Click **Log out** when you're done.\n\n**Security:** we email you a link to verify your address. **Forgot password?** on the log-in page sends a reset link. The **Security** page (in the menu under your name) lets you change your password or sign out on all devices.",
      links: [{ label: 'Sign up', to: '/register' }, { label: 'Log in', to: '/login' }, { label: 'My Reports', to: '/my-reports' }],
      chips: ['Is my data private?'],
    },
  },
  {
    id: 'jobs',
    priority: 14,
    patterns: [/\bjobs?\b|internship|recruit|offer letter|placement|registration fee|work from home|jobguard|hr (call|mail)|interview/],
    reply: {
      text:
        "**JobGuard AI** is live. Open **JobGuard** in the top bar, enter what you know (company, recruiter email, job link) and paste the offer text. It checks the email domain, links and wording, and gives you a checklist to verify the company yourself. It never decides alone that a company is real or fake.\n\n**Red flags to watch for:**\n• Any fee to apply, train or join. Real employers don't charge you.\n• Offers you didn't apply for, or interviews only on chat apps\n• Requests for Aadhaar, PAN or bank details before a verified offer\n• Pressure to pay or reply immediately\n\nVerify the company on its **official website** and contact HR through details you find yourself.",
      links: [{ label: 'Open JobGuard', to: '/jobguard' }, { label: 'Paid a fee? Get help', to: '/emergency' }],
      chips: ['Scam safety tips', 'What is coming soon?'],
    },
  },
  {
    id: 'soon',
    priority: 14,
    patterns: [/coming soon|roadmap|future|upcoming|planned|not available|extension|dashboard|awareness hub|what'?s next|new features/],
    reply: {
      text:
        "Planned, but **not available yet** 🚧:\n• A trained machine-learning model\n• Browser extension, plus Hindi and Odia support\n\nI'll only tell you about a feature as \"working\" once it really is.",
      chips: ['What can you do?', 'Quick tour'],
    },
  },
  {
    id: 'tips',
    priority: 14,
    patterns: [/\btips?\b|stay safe|avoid|spot (a )?scam|identify|recogni[sz]e|protect|red flags?|warning signs|prevent|safe online|advice/],
    reply: {
      text:
        "**Simple habits that stop most scams:**\n• **Never share** OTPs, UPI PINs, passwords or CVV, with anyone, ever.\n• You never need to enter a PIN or scan a QR code to **receive** money.\n• **Pause** when a message creates panic or a deadline.\n• Real jobs don't charge **fees**.\n• Don't install apps like AnyDesk because a caller asks.\n• **Type** the official website yourself, and don't trust links in messages.\n• No agency does \"digital arrest\". It is always a scam.\n• Guaranteed high returns = a red flag.",
      links: [{ label: 'Check something now', to: '/analyze' }],
      chips: ['Common scams', 'I think I was scammed'],
    },
  },
  {
    id: 'common',
    priority: 14,
    patterns: [/common scams?|types of scams?|\bupi\b|\bkyc\b|\botp\b|refund|cashback|lottery|investment|crypto|task scam|loan app|digital arrest|anydesk|remote access|phishing/],
    reply: {
      text:
        "Common scams in India:\n• **KYC or account-blocked SMS**: a link to a fake bank page.\n• **UPI refund or QR trick**: you're asked to scan or approve to \"receive\" money.\n• **Fake job or internship fee**: a payment for \"registration\" or a \"kit\".\n• **Task scams**: small payouts first, then asked to deposit.\n• **Investment lures**: guaranteed returns, often via Telegram groups.\n• **Digital arrest**: threats of arrest by fake officials on a video call.\n• **Remote-access apps**: a \"support agent\" asks you to install AnyDesk.\n\nOur message checker looks for signs of many of these.",
      links: [{ label: 'Check a message', to: '/analyze' }],
      chips: ['Scam safety tips', 'I think I was scammed'],
    },
  },
  {
    id: 'pricing',
    priority: 12,
    patterns: [/price|pricing|cost|\bfree\b|paid|subscription|how much/],
    reply: { text: "Every feature is **free to use today**, with no ads, and you don't need an account to run a check. I can't promise anything about the future, because the project is still being built.", links: [{ label: 'Open Analyze', to: '/analyze' }] },
  },
  {
    id: 'creator',
    priority: 12,
    patterns: [/who (made|built|created|developed|owns)|developer|creator|team|contact|support|feedback|report a bug|customer care/],
    reply: { text: "I don't have details about the team or a support channel, and I don't want to invent any. CyberRakshak AI is still under construction, and a feedback option isn't built yet. If something looks wrong, you can note the page and what you did." },
  },
  {
    id: 'language',
    priority: 12,
    patterns: [/hindi|odia|oriya|language|tamil|bengali|telugu|translate|multilingual|marathi/],
    reply: { text: "Right now, the app and I work in **English** only. Hindi and Odia support are planned, but not tested yet, so I won't claim they work.\n\nIf a message is mostly in Hindi, Odia or another non-English script, the checker says **\"Unable to determine\"** instead of giving a calm result. Hindi written in English letters (Hinglish) is checked with the English rules and may be missed." },
  },
  {
    id: 'trouble',
    priority: 12,
    patterns: [/not working|error|unreachable|unavailable|can'?t (log|sign|open)|failed|problem|stuck|slow|broken|something went wrong/],
    reply: {
      text:
        "If something isn't working:\n1. Refresh the page (Ctrl + Shift + R) and try again.\n2. Check your internet connection.\n3. If a yellow bar says the **server cannot be reached** or the **checking service is not answering**, the servers may be waking up or offline. Click **Try again** on the bar after a minute. The **Service status** page explains what you can do meanwhile.\n4. If a page says **\"This page stopped working\"**, click **Reload the page**.\n5. If login fails, check your email and password (min 8 characters).\n\n**Important:** when you see an error, no result was produced. Don't treat that as \"safe\". Verify the message another way.",
      links: [{ label: 'Service status', to: '/unavailable' }, { label: '🚨 Emergency page', to: '/emergency' }],
      chips: ['How do I sign up?', 'Quick tour'],
    },
  },
  {
    id: 'dashboard',
    priority: 17,
    patterns: [/dashboard|statistics|my stats|export (my )?data|download (my )?data|delete (my )?(account|data|reports?)|retention|privacy (center|centre|settings)|don'?t save|stop saving|turn off saving/],
    reply: {
      text:
        "When you are logged in, two pages help you stay in control:\n\n**Dashboard**: your real counts (total checks, last 7 days, results by risk and category, a 14-day chart and recent checks). A new account shows an honest empty state.\n\n**Privacy Center**:\n1. Turn saving of results on or off.\n2. Choose how long new reports are kept: 7, 30 or 90 days.\n3. Download all your data as a file.\n4. Delete all your reports.\n5. Delete your account (needs your password).\n\nGuests can still analyze without an account.",
      links: [{ label: 'Open Dashboard', to: '/dashboard' }, { label: 'Open Privacy Center', to: '/privacy-center' }],
      chips: ['Is my data private?', 'How do I sign up?'],
    },
  },  {
    id: 'qr',
    priority: 20,
    patterns: [/\bqr\b|qr ?code|barcode|scan (a |the |this )?(code|to pay)|scan to receive/],
    reply: {
      text:
        "The **QR Safety Checker** is live. To use it:\n\n1. Open **QR Checker** in the top bar.\n2. Upload a photo or screenshot of the QR code (PNG, JPEG or WEBP, up to 5 MB).\n3. Tick the box if someone told you to scan it to **receive** money, a refund or a prize.\n4. Click **Check this QR code**.\n5. Read what the code contains, then the warning signs.\n\nFor links it runs LinkShield. For UPI codes it shows the payee and amount. Nothing is opened or paid, and your image is not stored.\n\n**Remember:** scanning a UPI QR and approving it always sends money **out**. You never scan anything to receive money.",
      links: [{ label: 'Open QR Checker', to: '/qr' }],
      chips: ['Scam safety tips', 'Is my data private?'],
    },
  },  {
    id: 'screenshot',
    priority: 21,
    patterns: [/screenshot|\bocr\b|\bimages?\b|\bphotos?\b|chat (picture|image)|read (the )?text/],
    reply: {
      text:
        "You can check pictures in two ways:\n\n**Screenshot Analyzer** (for chats, SMS and offers):\n1. Open **Tools** then **Screenshot Analyzer**.\n2. Upload, drag in or paste (Ctrl + V) your screenshot, or try a sample.\n3. Click **Read and check**.\n4. Compare the **text we read** with your image, because OCR can make mistakes.\n5. Read the warning signs and next steps.\n\nCard, Aadhaar and PAN numbers, one-time codes and most of each phone number are hidden first. English text only.\n\n**QR Checker** is for photos of QR codes.",
      links: [{ label: 'Open Screenshot Analyzer', to: '/screenshot' }, { label: 'Open QR Checker', to: '/qr' }],
      chips: ['Is my data private?', 'How accurate is it?'],
    },
  },
  {
    id: 'later_media',
    priority: 14,
    patterns: [/\bpdf\b|audio|voice (note|message|call)|deepfake|video call|document/],
    reply: {
      text:
        "**PDF, audio and deepfake checks** are **coming soon**, so they don't work yet. For now:\n• Type or paste any message text into the **Message** checker.\n• Use the **Screenshot Analyzer** for pictures of chats, and the **QR Checker** for QR codes.\n\nI'll only call a feature \"working\" once it really is.",
      links: [{ label: 'Open Analyze', to: '/analyze' }],
      chips: ['What is coming soon?'],
    },
  },  {
    id: 'awareness',
    priority: 22,
    patterns: [/awareness|\bquiz\b|\blearn\b|lessons?|guides? (on|about|to)|scam guides?|educat|\bteach\b/],
    reply: {
      text:
        "The **Cyber Awareness Hub** is live. Open **Learn** in the top bar.\n\n• **8 guides**: fake jobs, UPI and QR scams, KYC and OTP phishing, task scams, \"digital arrest\", investment lures, blackmail, and fake customer care.\n• Each one explains how the scam works, the **red flags**, what to do, and what to do if it already happened.\n• A **safety quiz** with an explanation after every answer. It runs in your browser and saves nothing.",
      links: [{ label: 'Open the guides', to: '/awareness' }, { label: 'Take the quiz', to: '/awareness/quiz' }],
      chips: ['Scam safety tips', 'I think I was scammed'],
    },
  },  {
    id: 'report_actions',
    priority: 23,
    patterns: [/(download|save|export|print).{0,20}(report|result|pdf)|pdf (report|copy)|feedback|(result|report|answer) (was|is) (wrong|incorrect)|false alarm|report a mistake/],
    reply: {
      text:
        "At the bottom of every result you will find two boxes:\n\n**Download this report**\n1. Click **Download PDF**. It is made in your browser, and nothing is uploaded.\n2. Details you typed in, text read from an image and QR contents are **left out** unless you tick the box.\n3. Do it right after the check, because saved reports keep only a short summary.\n\n**Was this result useful?**\n1. Choose *Helpful*, *Too cautious*, *It missed something* or *Hard to understand*.\n2. Add an optional note (no passwords, OTPs or phone numbers).\n3. Click **Send feedback**. It is linked only to that result and kept for 180 days.\n\nFeedback needs the result to be saved, so it won't work if you turned saving off.",
      links: [{ label: 'Open Analyze', to: '/analyze' }, { label: 'Privacy Center', to: '/privacy-center' }],
      chips: ['Is my data private?', 'How accurate is it?'],
    },
  },  {
    id: 'community',
    priority: 24,
    patterns: [/community|moderat|report (a |this )?(suspicious )?(link|number|phone|upi|email|website)|look ?up (a |this )?(number|link|upi|phone)|reported by (others|users)/],
    reply: {
      text:
        "**Community Watch** is live. Open **Community** in the top bar.\n\n**To report** (you need to be logged in):\n1. Click **Report something**.\n2. Choose the kind of scam, then link, phone number, UPI ID or email.\n3. Add a short note, tick the consent box and send.\n\n**To look something up:** type it in the lookup box. You will see whether moderators approved reports about it.\n\n**How it stays fair:** moderators review every report first. Only website addresses are listed, written like example[.]com. Phone numbers, UPI IDs and emails are never shown. A report is **not proof**, and you can ask for a correction or removal.\n\nIf you lost money, call **1930** first.",
      links: [{ label: 'Open Community', to: '/community' }, { label: 'Report something', to: '/community/report' }, { label: 'Emergency page', to: '/emergency' }],
      chips: ['Is my data private?', 'I think I was scammed'],
    },
  },
  {
    id: 'legal',
    priority: 26,
    patterns: [/privacy policy|terms|conditions|cookies?|legal|contact (you|the team|us)|grievance|who runs|gdpr|dpdp/],
    reply: {
      text:
        "You can read both in plain language. The links are also at the bottom of every page:\n\n• **Privacy Policy**: what is stored and for how long, the one login cookie (no tracking), which companies handle data (MongoDB Atlas, an email provider, hosting, and Google Safe Browsing only if you tick the box), and how to download or delete your data.\n• **Terms of Use**: what results mean and their limits, fair use, and Community Watch rules.\n\nBoth are still **drafts** that a qualified person needs to review before launch. Contact details will be added there.",
      links: [{ label: 'Privacy Policy', to: '/privacy' }, { label: 'Terms of Use', to: '/terms' }, { label: 'Privacy Center', to: '/privacy-center' }],
      chips: ['Is my data private?', 'How accurate is it?'],
    },
  },
]

export const PASTE_REPLY: BotReply = {
  text:
    "It looks like you pasted a link or a long message. I can't analyze it here, and I'd rather you didn't share private details in chat.\n\nPlease use the **Analyze** page, where every warning shows its evidence.",
  links: [{ label: 'Open Analyze', to: '/analyze' }],
  chips: ['How do I check a message?', 'How do I check a link?'],
}

export const FALLBACK: BotReply = {
  text:
    "I'm not sure about that one. 🤔 I can only help with **CyberRakshak AI** and staying safe from online scams. Here are some things you can ask me:",
  chips: ['What can you do?', 'Quick tour', 'Scam safety tips', 'I think I was scammed', 'Is my data private?'],
}

const URL_RE = /(https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(com|in|net|org|xyz|top|click|tk|co|io|me|info|biz|site|online|live)\/\S*/i

export function getReply(input: string): BotReply {
  const text = input.toLowerCase().replace(/\s+/g, ' ').trim()

  const distress = INTENTS[0]
  if (distress.patterns.some((p) => p.test(text))) return distress.reply

  if (URL_RE.test(input) || input.length > 300) return PASTE_REPLY

  let best: Intent | null = null
  let bestScore = 0
  for (const intent of INTENTS) {
    const hits = intent.patterns.filter((p) => p.test(text)).length
    if (hits === 0) continue
    const score = hits * 10 + intent.priority
    if (score > bestScore) {
      bestScore = score
      best = intent
    }
  }
  return best ? best.reply : FALLBACK
}









