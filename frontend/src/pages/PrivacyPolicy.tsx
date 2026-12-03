import { Link } from 'react-router-dom'
import LegalPage, { CONTACT_EMAIL, GRIEVANCE_CONTACT, OPERATOR_NAME, Placeholder, type LegalSection } from '../legal/LegalPage'

// Keep this page true. When the code changes what is stored or shared, update this page too.

const ul = 'list-disc space-y-1.5 pl-5'
const strong = 'text-white'

const SECTIONS: LegalSection[] = [
  {
    id: 'summary',
    title: 'The short version',
    body: (
      <ul className={ul}>
        <li>We do <strong className={strong}>not</strong> store the full message, link page, image or screenshot you check.</li>
        <li>We save a <strong className={strong}>short result summary</strong>, which includes a few short matched phrases. You can turn saving off.</li>
        <li>We <strong className={strong}>never open</strong> the links you check. Only if you tick the box is the link address sent to Google Safe Browsing.</li>
        <li>One cookie keeps you logged in. <strong className={strong}>No tracking, advertising or analytics</strong> cookies or tools.</li>
        <li>We do not sell your data, show ads, or train any model on your checks.</li>
        <li>You can download or delete your data at any time in the <Link to="/privacy-center" className="text-cyan-glow underline">Privacy Center</Link>.</li>
      </ul>
    ),
  },
  {
    id: 'who',
    title: 'Who we are',
    body: (
      <>
        <p>
          CyberRakshak AI is a scam-awareness tool built as a student project and run by <Placeholder>{OPERATOR_NAME}</Placeholder>.
          It is not a government service, a bank or a police service.
        </p>
        <p>Contact for privacy questions: <Placeholder>{CONTACT_EMAIL}</Placeholder></p>
      </>
    ),
  },
  {
    id: 'checks',
    title: 'What happens when you run a check',
    body: (
      <>
        <p>
          Your message, link, job offer, QR image or screenshot is sent over the internet to our server, checked by our
          <strong className={strong}> rule-based</strong> engine in the computer's memory, and then discarded.
          There is no machine-learning model yet.
        </p>
        <ul className={ul}>
          <li><strong className={strong}>Links:</strong> we never visit or open them. We only look at the text of the address.</li>
          <li><strong className={strong}>Images (QR codes and screenshots):</strong> the image is read in memory and is not saved. For screenshots, card, Aadhaar and PAN numbers, one-time codes and most of each phone number are hidden in the text before it is checked.</li>
          <li><strong className={strong}>Optional Google Safe Browsing:</strong> only if you tick the box on the link checker, the link address (nothing else) is sent to Google to see if it is on Google's lists of unsafe sites.</li>
        </ul>
        <p className="font-medium text-white">What we save (the result summary)</p>
        <ul className={ul}>
          <li>The kind of check, the result label, the scam categories and the date.</li>
          <li>For each warning: its title, rule name and level, and up to three short pieces of evidence (each up to 120 characters). These are the exact phrases or link parts that triggered the warning. Numbers with 4 or more digits are replaced with ****.</li>
          <li>For link checks: the website name and the parts of the address that raised a warning.</li>
          <li>For UPI QR codes: the payee in masked form and any pre-filled amount.</li>
          <li>The engine version.</li>
        </ul>
        <p className="font-medium text-white">How long it is kept</p>
        <ul className={ul}>
          <li><strong className={strong}>Logged in:</strong> linked to your account and deleted automatically after 7, 30 or 90 days (your choice, default 30). You can turn saving off in the Privacy Center. Then nothing is saved.</li>
          <li><strong className={strong}>Not logged in:</strong> saved without any link to a person and deleted automatically after 30 days. Because it is not linked to you, we cannot find it to delete it earlier.</li>
        </ul>
        <p>Even so, please do not paste passwords, OTPs, PINs or card numbers into any check.</p>
      </>
    ),
  },
  {
    id: 'account',
    title: 'Your account',
    body: (
      <>
        <p>An account is optional. If you create one, we keep:</p>
        <ul className={ul}>
          <li>Your name and email address.</li>
          <li>Your password as a one-way <strong className={strong}>bcrypt hash</strong>. We cannot see your password.</li>
          <li>Whether your email is verified, your role (user or administrator) and whether the account is active.</li>
          <li>Security data: the number of recent failed log-ins, a temporary lock time (15 minutes after 8 failures) and a session number used for "sign out everywhere".</li>
          <li>Your privacy settings and the date you joined.</li>
        </ul>
        <p>We keep this until you delete your account.</p>
        <p>
          Email verification links last 24 hours and password reset links last 1 hour. We store only a hash of each link's code,
          and it is deleted automatically after it expires, or when you delete your account.
        </p>
      </>
    ),
  },
  {
    id: 'feedback',
    title: 'Feedback on results',
    body: (
      <p>
        If you rate a result, we store your rating, your optional note (up to 500 characters, with numbers of 6 or more digits hidden),
        the kind of check, its label and the engine version. Feedback is deleted automatically after 180 days. It is also deleted when you
        delete your reports or your account.
      </p>
    ),
  },
  {
    id: 'community',
    title: 'Community Watch reports',
    body: (
      <>
        <p>If you report something to Community Watch (you must be logged in), we store:</p>
        <ul className={ul}>
          <li>The category, and the reported website address. Phone numbers, UPI IDs and email addresses are stored <strong className={strong}>only as a keyed hash</strong> plus a masked form (for example 98******10).</li>
          <li>Your short note (up to 500 characters; long numbers and email addresses are hidden).</li>
          <li>Your account ID as a reporter, and any correction or removal requests ("disputes") with the reason given.</li>
          <li>The moderator's decision.</li>
        </ul>
        <p>
          Moderators review every report. Only approved <strong className={strong}>website</strong> reports are listed publicly, written like example[.]com.
          Phone numbers, UPI IDs and email addresses are never listed, and we never call a person a criminal. However, anyone who types an exact
          phone number, UPI ID or email address into the lookup box can see whether approved reports exist for it.
        </p>
        <p>
          Reports have no automatic deletion yet. They stay until a moderator removes them. If you delete your account, your account ID is
          removed from every report and dispute, and the report itself remains without your name.
        </p>
        <p>
          Moderator actions (approve, reject, remove) are recorded in an internal audit log with the moderator's account ID and the time.
          It holds no report content. It has no automatic deletion yet.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies and storage in your browser',
    body: (
      <ul className={ul}>
        <li><strong className={strong}>One cookie, <code>cr_token</code></strong>: keeps you logged in for up to 7 days. It is HttpOnly (page scripts cannot read it) and is only set when you sign up or log in.</li>
        <li><strong className={strong}>Session storage, <code>cr_chat_teaser</code></strong>: remembers that the chat greeting was shown, so it appears once per visit. It is cleared when you close the tab.</li>
        <li>No advertising, tracking or analytics cookies or scripts. Our font is served from our own website, not from a third party.</li>
        <li>PDF reports are made inside your browser. The Rakshak chat guide and the quiz run in your browser and send nothing.</li>
      </ul>
    ),
  },
  {
    id: 'logs',
    title: 'Server logs',
    body: (
      <>
        <p>
          For each request, our server writes: the time, the type of request, the page path (without anything after a "?"), the result code,
          how long it took and a random request ID. It does <strong className={strong}>not</strong> write message content, passwords, cookies or IP addresses.
          Errors are logged the same way.
        </p>
        <p>
          The companies that host our website and servers may keep their own logs, which usually include IP addresses and browser details.
          Hosting is not set up yet. Before launch, this section will name them and say how long they keep logs: <Placeholder>hosting providers and log retention: to be added</Placeholder>.
        </p>
      </>
    ),
  },
  {
    id: 'third-parties',
    title: 'Other companies that handle data for us',
    body: (
      <ul className={ul}>
        <li><strong className={strong}>MongoDB Atlas</strong> (MongoDB, Inc.): stores the database described above. Region: <Placeholder>database region: to be added</Placeholder>.</li>
        <li><strong className={strong}>Google Safe Browsing</strong> (Google): <em>only if you tick the box</em>, receives the link address you are checking. See <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="text-cyan-glow underline">Google's Privacy Policy</a>.</li>
        <li><strong className={strong}>Email delivery provider</strong>: receives your email address and the content of verification and password-reset emails, in order to send them. Provider: <Placeholder>email provider: to be added</Placeholder>.</li>
        <li><strong className={strong}>Hosting providers</strong>: run our website and servers. <Placeholder>to be added</Placeholder>.</li>
      </ul>
    ),
  },
  {
    id: 'security',
    title: 'How we protect data',
    body: (
      <p>
        Passwords are hashed with bcrypt. The login cookie is HttpOnly. Logged-in requests that change data must come from our own website.
        There are rate limits and a temporary lock after repeated failed log-ins. Phone numbers, UPI IDs and email addresses in community
        reports are stored as keyed hashes. Our analysis service only accepts requests from our own server. When the site goes live, all traffic will use HTTPS.
        No system is perfectly secure. If we learn of a breach that affects you, we will tell you.
      </p>
    ),
  },
  {
    id: 'rights',
    title: 'Your choices and rights',
    body: (
      <>
        <p>In the <Link to="/privacy-center" className="text-cyan-glow underline">Privacy Center</Link> (when logged in) you can:</p>
        <ul className={ul}>
          <li>Turn saving of results on or off, and choose how long new results are kept.</li>
          <li>Download all your data as a file.</li>
          <li>Delete all your saved results and feedback.</li>
          <li>Delete your account (your password is needed).</li>
        </ul>
        <p>
          To correct your data, ask a question or make a complaint, write to <Placeholder>{CONTACT_EMAIL}</Placeholder>.
          Grievance contact: <Placeholder>{GRIEVANCE_CONTACT}</Placeholder>. You may also have rights under India's Digital Personal Data
          Protection Act, 2023. <Placeholder>Reviewer: confirm the exact rights, response times and consent wording.</Placeholder>
        </p>
      </>
    ),
  },
  {
    id: 'children',
    title: 'Young users',
    body: (
      <p>
        CyberRakshak AI is made for students and young people. You can run checks without an account. If you are under 18,
        please create an account only with a parent's or guardian's permission. <Placeholder>Reviewer: confirm what is required for users under 18.</Placeholder>
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: <p>If we change what we collect or share, we will update this page and the "Last updated" date before the change takes effect.</p>,
  },
]

export default function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={<p>This page explains, in plain language, what CyberRakshak AI stores, for how long, who else handles it, and what you can do about it.</p>}
      sections={SECTIONS}
    />
  )
}
