import type { Metadata } from 'next';
import s from '@/app/legal.module.css';
import { FACTS } from '@/lib/facts';
import { Foot, Top } from '@/components/PageChrome';

export const metadata: Metadata = {
  title: 'Privacy Notice — Tooling Solution',
  description: 'How Tooling Solution collects, uses, shares and transfers contact details submitted with quote requests, retention periods and your rights.',
  alternates: { canonical: '/privacy' },
};

// Company details filled 2026-11-29 (operator-confirmed). Legal review of the text is still recommended.
// English is the contractual language of this export site (decision 2026-10-28). The Korean working draft is kept
// for internal reference in docs/법적문서_초안_한국어.md.
export default function PrivacyNotice() {
  return (
    <>
    <Top lang="en" />
    <main className={s.wrap} lang="en" dir="ltr">


      <h1 className={s.title}>Privacy Notice</h1>
      <p className={s.updated}>Effective 2026-11-29 · Version 1.0</p>

      <p className={s.p}>
        Grit Corporation Co., Ltd. (주식회사 그릿코퍼레이션), operating as {FACTS.parent} / Tooling Solution (the &ldquo;Company&rdquo;), complies with the
        Personal Information Protection Act of the Republic of Korea and other applicable data-protection law, and processes personal data as described below.
      </p>

      <h2 className={s.h2}>1. Data we collect</h2>
      <p className={s.p}>When you submit a quote request or ask for an engineer&rsquo;s review, we collect:</p>
      <ul className={s.ul}>
        <li className={s.li}><b>Required</b>: name, work email address (phone number is optional)</li>
        <li className={s.li}><b>Optional</b>: company name, preferred reply channel</li>
        <li className={s.li}><b>Generated during the inquiry</b>: the text of your inquiry and any information contained in files you attach (drawings, spreadsheets, photos)</li>
      </ul>

      <h2 className={s.h2}>2. Why we use it</h2>
      <ul className={s.ul}>
        <li className={s.li}>To review and reply to quotation and technical requests</li>
        <li className={s.li}>To contact you about orders and transactions</li>
        <li className={s.li}>To improve the Service (inquiry content is used only after email addresses, phone numbers and links are removed)</li>
        <li className={s.li}>To protect the Service against automated abuse (request limits per network address and an invisible browser check; no cookies are used for this)</li>
      </ul>

      <h2 className={s.h2}>3. Retention</h2>
      <p className={s.p}>
        We delete personal data without undue delay once the purpose is fulfilled, except where law requires longer retention.
      </p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Category</th><th>Retention</th><th>Basis</th></tr></thead>
          <tbody>
            <tr><td>Inquiry and consultation records</td><td>1 year after the last reply (deleted automatically)</td><td>Internal policy</td></tr>
            <tr><td>Records of contracts and cancellations</td><td>5 years</td><td>Korean e-commerce law</td></tr>
            <tr><td>Records of payment and supply of goods</td><td>5 years</td><td>Korean e-commerce law</td></tr>
          </tbody>
        </table>
      </div>

      <h2 className={s.h2}>4. Processors</h2>
      <p className={s.p}>We use the following service providers to operate the Service:</p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Processor</th><th>Task</th></tr></thead>
          <tbody>
            <tr><td>Vercel Inc.</td><td>Website hosting and infrastructure; storage of files you attach to a quote request (deleted automatically after 180 days)</td></tr>
            <tr><td>Anthropic PBC</td><td>AI quoting engineer (analysis of inquiry content)</td></tr>
            <tr><td>Google LLC</td><td>Delivering quote requests and attachments to our engineers by email (Gmail)</td></tr>
          </tbody>
        </table>
      </div>

      <h2 className={s.h2}>5. International transfers</h2>
      <p className={s.p}>
        The Company is located in the Republic of Korea. To provide the Service, data is transferred as follows:
      </p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Recipient</th><th>Country</th><th>Data</th><th>Purpose</th></tr></thead>
          <tbody>
            <tr><td>Anthropic PBC</td><td>United States</td><td>Inquiry text and attachments</td><td>AI analysis and response generation</td></tr>
            <tr><td>Vercel Inc.</td><td>United States</td><td>Connection and inquiry data; attached files</td><td>Hosting, transmission, file storage (180 days) and cookie-free visit statistics</td></tr>
            <tr><td>Google LLC</td><td>United States</td><td>Contact details, quote requests and attached files</td><td>Email delivery to our engineers</td></tr>
            <tr><td>The Company</td><td>Republic of Korea</td><td>Contact details and inquiry</td><td>Review and reply by our engineers</td></tr>
          </tbody>
        </table>
      </div>
      <p className={s.p}>
        You may object to these transfers; in that case you can contact us instead by email using the details below.
      </p>

      <h2 className={s.h2}>6. Your rights</h2>
      <p className={s.p}>
        You may at any time request access to, correction or deletion of your personal data, or restriction of its processing, by contacting
        the address below. We act on requests without undue delay. Depending on where you are located, you may also have the right to lodge a
        complaint with your local data-protection authority.
      </p>

      <h2 className={s.h2}>7. Security</h2>
      <ul className={s.ul}>
        <li className={s.li}>Encryption in transit (HTTPS)</li>
        <li className={s.li}>Access control and permission management</li>
        <li className={s.li}>Data minimisation</li>
        <li className={s.li}>Uploaded files are never used to train AI models</li>
        <li className={s.li}>Visit statistics are collected without cookies and without identifying individual visitors</li>
      </ul>

      <h2 className={s.h2}>8. Data protection officer</h2>
      <ul className={s.ul}>
        <li className={s.li}>Name / title: Sihyung Song, CEO</li>
        <li className={s.li}>Contact: {FACTS.email || 'e-mail address to be announced'}</li>
      </ul>

      <h2 className={s.h2}>9. Changes and language</h2>
      <p className={s.p}>
        This notice may be updated when law or the Service changes; updates are published on this page with the effective date.
        This notice is written in English; translations are provided for convenience and the English text prevails.
      </p>
    </main>
    <Foot lang="en" />
    </>
  );
}
