import { Link } from 'react-router-dom';
import PolicyPage, { Section, List } from '../components/PolicyPage.jsx';
import { useSeo } from '../seo.js';

export default function ReturnPolicy() {
  useSeo({
    title: 'Return, Refund & Exchange Policy | FD Scents',
    description: 'FD Scents return policy: refunds are possible within 48 hours of delivery. After 48 hours orders can only be exchanged, not refunded.',
  });
  return (
    <PolicyPage
      eyebrow="Policies"
      title={<>Return, refund &amp; <em>exchange</em></>}
      updated="December 2026"
      intro={(
        <>
          <p><b>Within 48 hours of delivery:</b> you can ask for a refund or an exchange.</p>
          <p className="mt-2"><b>After 48 hours:</b> we cannot refund the order, but we will gladly <b>exchange</b> it.</p>
        </>
      )}
    >
      <Section title="The 48-hour rule">
        <p>The 48 hours start from the moment your parcel is delivered. To keep your refund option, tell us inside this time by raising a ticket (see &ldquo;How to ask&rdquo; below). A request made after 48 hours is treated as an exchange request, not a refund.</p>
      </Section>

      <Section title="When we accept a return">
        <List items={[
          'The bottle is sealed, unused and in its original packaging, or',
          'The parcel arrived damaged or leaking, or',
          'We sent you a different fragrance from the one you ordered.',
        ]} />
        <p>For hygiene reasons we cannot take back a perfume that has been opened or used, unless it arrived damaged or was the wrong item.</p>
      </Section>

      <Section title="Refunds (within 48 hours)">
        <p>When we approve a refund we will tell you how and when it will be paid back. Card and wallet payments go back to the way you paid; for cash on delivery orders we will agree a payback method with you.</p>
      </Section>

      <Section title="Exchanges (after 48 hours)">
        <p>After the 48 hours you can exchange the item for another fragrance. If the new fragrance costs a different amount we will tell you the difference before anything is sent.</p>
        <p>Exchanged items must be sealed, unused and in the original packaging, unless the bottle arrived damaged or was the wrong item.</p>
      </Section>

      <Section title="How to ask">
        <List items={[
          'Sign in and open Customer care.',
          'Choose the order, pick the closest category (Refund, Damaged item, Wrong item...) and describe the problem.',
          'For damaged or wrong items, add clear photos of the bottle and the packaging.',
          'We reply inside the ticket, and you can follow the conversation there.',
        ]} />
        <p><Link to="/support" className="underline underline-offset-4">Go to Customer care</Link></p>
      </Section>

      <Section title="Cancelling an order">
        <p>If your order has not been shipped yet, raise a ticket as soon as possible and we will try to cancel it. Once it is with the courier, the return rules above apply.</p>
      </Section>

      <Section title="Questions">
        <p>Anything unclear? Open a ticket in Customer care and we will help. See also our <Link to="/privacy" className="underline underline-offset-4">Privacy Policy</Link>.</p>
      </Section>
    </PolicyPage>
  );
}
