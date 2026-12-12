import { Link } from 'react-router-dom'
import LegalPage, { ContactLink, type LegalSection } from '../legal/LegalPage'

// Keep this page true. When the code changes what is stored or shared, update this page too.

const ul = 'list-disc space-y-1.5 pl-5'
const strong = 'text-white'

const SECTIONS: LegalSection[] = [
  {
    id: 'summary',
    title: 'The short version',
    body: (
      <ul className={ul}>
        <li>Every check runs <strong className={strong}>on your device</strong>. Your messages, links, job offers and images are not sent to us.</li>
        <li>Your account, history and watchlist are stored <strong className={strong}>in your browser</strong>. We cannot see them.</li>
        <li>We <strong className={strong}>never open</strong> the links you check.</li>
        <li><strong className={strong}>No cookies, tracking, advertising or analytics.</strong></li>
        <li>You can download or delete your data at any time in the <Link to="/privacy-center" className="text-cyan-glow underline">Privacy Center</Link>.</li>
      </ul>
    ),
  },
  {
    id: 'who',
    title: 'Who we are',
    body: (
      <p>
        CyberRakshak AI is a scam-awareness tool, built as an independent student project. It is not a government service, a bank or a police service.
        For questions, write on <ContactLink />. It is public, so please do not post personal details there.
      </p>
    ),
  },
  {
    id: 'checks',
    title: 'What happens when you run a check',
    body: (
      <>
        <p>
          The <strong className={strong}>rule-based</strong> engine is part of this website and runs inside your browser. There is no machine-learning model yet.
        </p>
        <ul className={ul}>
          <li><strong className={strong}>Links:</strong> we never visit them. We only look at the text of the address.</li>
          <li><strong className={strong}>QR codes:</strong> the picture or camera view is read on your device. Nothing is recorded. The camera is used only after you press "Use camera" and allow it.</li>
          <li><strong className={strong}>Screenshots:</strong> the text is read on your device. Card, Aadhaar and PAN numbers, one-time codes and most of each phone number are hidden before the check.</li>
        </ul>
        <p>Even so, please do not paste passwords, OTPs, PINs or card numbers into any check.</p>
      </>
    ),
  },
  {
    id: 'stored',
    title: 'What your browser stores',
    body: (
      <>
        <ul className={ul}>
          <li><strong className={strong}>Result summaries:</strong> the kind of check, the result, the categories, the date, and for each warning its title, advice and up to a few short pieces of evidence. Evidence is the phrase or link part that triggered the warning. In messages, numbers with 4 or more digits are replaced with ****. The full message or image is never stored.</li>
          <li><strong className={strong}>Your ratings</strong> of results, with your optional note.</li>
          <li><strong className={strong}>Scam Watch:</strong> the numbers, UPI IDs, emails and websites you add, with your notes.</li>
          <li><strong className={strong}>Your settings</strong> and the safety habits you ticked.</li>
          <li><strong className={strong}>If you create an account:</strong> your name, email address, the date, and your password and recovery code as one-way hashes (PBKDF2). The number of recent wrong passwords is kept too: 8 in a row lock the account for 15 minutes.</li>
          <li><strong className={strong}>The text reader</strong> for screenshots keeps its English language file, so it loads faster next time.</li>
        </ul>
        <p>
          Result summaries are deleted automatically after 7, 30 or 90 days (your choice, 30 by default). Everything else stays until you delete it, delete your account, or clear your browser data.
        </p>
      </>
    ),
  },
  {
    id: 'shared-devices',
    title: 'Shared computers',
    body: (
      <p>
        An account keeps your history apart from other people who use this website in the same browser. It does not encrypt it: someone with access to your browser profile
        and some technical knowledge could read the stored data. On a shared computer, use a private window, or delete your data in the Privacy Center when you finish.
      </p>
    ),
  },
  {
    id: 'third-parties',
    title: 'Other companies',
    body: (
      <ul className={ul}>
        <li><strong className={strong}>Vercel</strong> hosts this website. Like any web host, it receives your IP address and browser details when you load a page. It does not receive what you check. See <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noreferrer" className="text-cyan-glow underline">Vercel's Privacy Policy</a>.</li>
        <li><strong className={strong}>Google Safe Browsing:</strong> only if you click "Look it up on Google Safe Browsing" in a link report. That opens Google's website with the name of the site you checked.</li>
        <li><strong className={strong}>WhatsApp:</strong> only if you click "Share on WhatsApp". That opens WhatsApp with a short warning you can edit before sending.</li>
        <li>Fonts, pictures and the text reader are served from this website, not from other companies.</li>
      </ul>
    ),
  },
  {
    id: 'rights',
    title: 'Your choices',
    body: (
      <>
        <p>In the <Link to="/privacy-center" className="text-cyan-glow underline">Privacy Center</Link> you can:</p>
        <ul className={ul}>
          <li>Turn saving of results on or off, and choose how long new results are kept.</li>
          <li>Download your data as a file, and restore it on another device.</li>
          <li>Delete all your saved results.</li>
          <li>Delete your account and everything saved with it.</li>
        </ul>
        <p>Because your data is only on your device, we cannot look it up, correct it, restore it or delete it for you.</p>
      </>
    ),
  },
  {
    id: 'children',
    title: 'Young users',
    body: <p>CyberRakshak AI is made for students and young people. You can use every tool without an account. If you are under 18 and something worries you, please talk to a parent, guardian or teacher.</p>,
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: <p>If we change what is collected, stored or shared, we will update this page and the "Last updated" date before the change takes effect.</p>,
  },
]

export default function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={<p>This page explains, in plain language, what CyberRakshak AI stores, where, for how long, and what you can do about it.</p>}
      sections={SECTIONS}
    />
  )
}
