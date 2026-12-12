import { Link } from 'react-router-dom'
import LegalPage, { ContactLink, type LegalSection } from '../legal/LegalPage'

const ul = 'list-disc space-y-1.5 pl-5'
const strong = 'text-white'

const SECTIONS: LegalSection[] = [
  {
    id: 'about',
    title: 'What CyberRakshak AI is',
    body: (
      <>
        <p>
          CyberRakshak AI is a free scam-awareness tool, built as an independent student project. It looks for common warning signs in
          messages, links, job offers, QR codes and screenshots, and shows you the evidence.
        </p>
        <p>
          The checks use <strong className={strong}>fixed rules</strong>. There is no trained machine-learning model yet. By using the site, you agree to
          these terms. If you do not agree, please do not use it.
        </p>
      </>
    ),
  },
  {
    id: 'limits',
    title: 'What the results mean, and their limits',
    body: (
      <ul className={ul}>
        <li>A result is a <strong className={strong}>second opinion, not proof</strong>. The checks can miss real scams and can warn about honest messages.</li>
        <li>"No significant indicators found" <strong className={strong}>does not mean safe</strong>. It means our rules found nothing. They cannot know everything.</li>
        <li>If a check fails, no result is produced. Never treat an error as "safe".</li>
        <li>We do not say whether a company, person or website is real or fake. Always verify through official contact details you find yourself.</li>
        <li>
          We are not the police, a bank or a lawyer. If you lost money, call your bank and <a href="tel:1930" className="text-cyan-glow underline">1930</a>, and
          report at <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer" className="text-cyan-glow underline">cybercrime.gov.in</a>.
        </li>
      </ul>
    ),
  },
  {
    id: 'use',
    title: 'Using the site fairly',
    body: (
      <>
        <p>Please do not:</p>
        <ul className={ul}>
          <li>Try to break, overload or attack the site.</li>
          <li>Submit other people's private information (passwords, OTPs, ID numbers, bank details) when it is not needed for the check.</li>
          <li>Use the site to plan, test or improve a scam.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'scam-watch',
    title: 'Scam Watch and complaints',
    body: (
      <ul className={ul}>
        <li>Your watchlist is your own private note. Being on it is <strong className={strong}>not proof</strong> that anyone did anything wrong.</li>
        <li>The complaint text is a draft. Check every detail before you send it, and report only what you honestly believe to be true.</li>
        <li>We do not send complaints for you. Use the official portals linked on the page.</li>
      </ul>
    ),
  },
  {
    id: 'account',
    title: 'Your account',
    body: (
      <p>
        Your account exists only in the browser where you created it. Keep your password and recovery code safe: without them, nobody can restore the account,
        and clearing your browser data removes it. You can change both on the <Link to="/security" className="text-cyan-glow underline">Security</Link> page.
        You can delete your account at any time in the <Link to="/privacy-center" className="text-cyan-glow underline">Privacy Center</Link>.
      </p>
    ),
  },
  {
    id: 'third-party',
    title: 'Third-party services and links',
    body: (
      <p>
        Links to other websites (such as cybercrime.gov.in, Sanchar Saathi, Google or WhatsApp) are for your convenience. They have their own terms,
        and we are not responsible for their content.
      </p>
    ),
  },
  {
    id: 'availability',
    title: 'Availability and changes',
    body: (
      <p>
        The site is provided free and "as is". It may be slow, offline, or changed at any time.
        We may add, change or remove features. When these terms change, we will update this page and its date.
      </p>
    ),
  },
  {
    id: 'liability',
    title: 'Responsibility',
    body: (
      <>
        <p>
          You make your own decisions about messages, links, payments and job offers. To the extent the law allows, we are not responsible
          for losses that come from relying on a result, from a missed warning, or from the site being unavailable.
        </p>
      </>
    ),
  },
  {
    id: 'privacy',
    title: 'Privacy',
    body: <p>How we handle data is explained in the <Link to="/privacy" className="text-cyan-glow underline">Privacy Policy</Link>.</p>,
  },
  {
    id: 'contact',
    title: 'Contact',
    body: <p>Questions about these terms? Write on <ContactLink />. It is public, so please do not post personal details there.</p>,
  },
]

export default function Terms() {
  return (
    <LegalPage
      title="Terms of Use"
      intro={<p>These are the rules for using CyberRakshak AI, in plain language. Please also read the <Link to="/privacy" className="text-cyan-glow underline">Privacy Policy</Link>.</p>}
      sections={SECTIONS}
    />
  )
}
