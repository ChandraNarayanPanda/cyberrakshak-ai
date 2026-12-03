import { Link } from 'react-router-dom'
import LegalPage, { CONTACT_EMAIL, OPERATOR_NAME, Placeholder, type LegalSection } from '../legal/LegalPage'

const ul = 'list-disc space-y-1.5 pl-5'
const strong = 'text-white'

const SECTIONS: LegalSection[] = [
  {
    id: 'about',
    title: 'What CyberRakshak AI is',
    body: (
      <>
        <p>
          CyberRakshak AI is a free scam-awareness tool run by <Placeholder>{OPERATOR_NAME}</Placeholder>. It looks for common warning signs in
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
        <li>If a check fails or the service is down, no result is produced. Never treat an error as "safe".</li>
        <li>We do not say whether a company, person or website is real or fake. Always verify through official contact details you find yourself.</li>
        <li>"Flagged by Google Safe Browsing" is Google's advisory. Google's lists are not perfect either.</li>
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
          <li>Try to break, overload, scan or get around the security of the site, or call our analysis service directly.</li>
          <li>Use automated tools to send large numbers of checks.</li>
          <li>Submit other people's private information (passwords, OTPs, ID numbers, bank details) when it is not needed for the check.</li>
          <li>Use the site to plan, test or improve a scam.</li>
          <li>Create accounts with someone else's email address.</li>
        </ul>
        <p>We may limit, suspend or delete accounts that break these rules.</p>
      </>
    ),
  },
  {
    id: 'community',
    title: 'Community Watch reports',
    body: (
      <ul className={ul}>
        <li>Only report something you honestly believe was used in a scam. Do not report someone to harass or punish them.</li>
        <li>Do not put names, accusations or personal details in your note.</li>
        <li>Moderators review every report and may reject or remove it. A report, even an approved one, is <strong className={strong}>not proof</strong> that anyone did anything wrong.</li>
        <li>Anyone can ask for a correction or removal using the dispute option, or by writing to <Placeholder>{CONTACT_EMAIL}</Placeholder>.</li>
      </ul>
    ),
  },
  {
    id: 'account',
    title: 'Your account',
    body: (
      <p>
        Keep your password private and use one you do not use anywhere else. You are responsible for what is done with your account.
        If you think someone else has used it, change your password and use "Sign out everywhere" on the <Link to="/security" className="text-cyan-glow underline">Security</Link> page.
        You can delete your account at any time in the <Link to="/privacy-center" className="text-cyan-glow underline">Privacy Center</Link>.
      </p>
    ),
  },
  {
    id: 'third-party',
    title: 'Third-party services and links',
    body: (
      <p>
        The optional reputation check uses Google Safe Browsing. It is used for non-commercial purposes under Google's terms. Links to other
        websites (such as cybercrime.gov.in) are for your convenience, and we are not responsible for their content.
      </p>
    ),
  },
  {
    id: 'availability',
    title: 'Availability and changes',
    body: (
      <p>
        The site is provided free and "as is". It may be slow, offline, or changed at any time, especially while it runs on free hosting.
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
        <p><Placeholder>Reviewer: confirm this wording, the governing law and the place of jurisdiction.</Placeholder></p>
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
    body: <p>Questions about these terms: <Placeholder>{CONTACT_EMAIL}</Placeholder></p>,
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
