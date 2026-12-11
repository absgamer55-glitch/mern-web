import { Link } from 'react-router-dom';
import PolicyPage, { Section, List } from '../components/PolicyPage.jsx';
import { useSeo } from '../seo.js';

export default function PrivacyPolicy() {
  useSeo({
    title: 'Privacy Policy | FD Scents',
    description: 'How FD Scents collects, uses and protects your personal information when you shop with us.',
  });
  return (
    <PolicyPage
      eyebrow="Policies"
      title={<>Privacy <em>policy</em></>}
      updated="December 2026"
      intro={<p>We only collect what we need to take your order, deliver it and look after you. We do not sell your personal information.</p>}
    >
      <Section title="What we collect">
        <List items={[
          'Account details: your name, email address and password. Your password is stored in scrambled (hashed) form, so nobody at FD Scents can read it.',
          'Delivery details for each order: name, phone number, address and city.',
          'Order and payment details: what you bought, the total, how you paid and, for Easypaisa or JazzCash, the transaction ID and number you enter. We do not see or store your card number.',
          'Messages you send us: support tickets and product reviews.',
          'Your email choice: whether you ticked the box to receive offers, and when.',
        ]} />
      </Section>

      <Section title="How we use it">
        <List items={[
          'To process, deliver and track your orders, and to give refunds or exchanges.',
          'To reply to your support tickets.',
          'To keep your account and cart, so they follow you on any phone or computer.',
          'To send you news and offers by email, only if you ticked the box.',
          'To keep the website secure and prevent abuse and fraud.',
        ]} />
      </Section>

      <Section title="Who we share it with">
        <p>Only the people who need it to complete your order:</p>
        <List items={[
          'Our delivery partner (Insta World and the courier it hands your parcel to) receives your name, phone number, address, city and the amount to collect.',
          'Our card payment provider handles your card payment on its own secure page.',
          'Our email service sends the offer emails you asked for.',
        ]} />
        <p>We may also share information if the law requires it.</p>
      </Section>

      <Section title="Email offers">
        <p>The email box on the sign-up page is never ticked for you. If you tick it, we may email you about new fragrances, offers and sales. You can stop at any time with the Unsubscribe link in every email, or by switching it off in your <Link to="/profile" className="underline underline-offset-4">profile</Link>. Order updates stay on the website.</p>
      </Section>

      <Section title="Cookies and storage">
        <p>We keep a sign-in key in your browser so you stay signed in. We do not use it to track you across other websites.</p>
      </Section>

      <Section title="Keeping it safe">
        <p>We limit who can see customer information, scramble passwords, check what is sent to our servers and slow down repeated sign-in attempts. No website can promise perfect security, so please use a strong password you do not use anywhere else.</p>
      </Section>

      <Section title="Your choices">
        <List items={[
          'See and change your name, email and email preference in your profile.',
          'Unsubscribe from offer emails at any time.',
          'Ask us to correct or delete your account information by opening a ticket in Customer care. We may need to keep order records where we have to by law.',
        ]} />
      </Section>

      <Section title="Changes to this policy">
        <p>If we change how we handle your information we will update this page and the date at the top.</p>
      </Section>

      <Section title="Contact us">
        <p>Questions about your privacy? Open a ticket in <Link to="/support" className="underline underline-offset-4">Customer care</Link>. Our <Link to="/returns" className="underline underline-offset-4">Return Policy</Link> explains refunds and exchanges.</p>
      </Section>
    </PolicyPage>
  );
}
