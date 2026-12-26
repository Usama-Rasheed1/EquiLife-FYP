import { useState } from 'react';
import PublicLayout from '../components/public/PublicLayout';
import Faq from '../components/public/Faq';
import { CONTACT } from '../components/public/content';
import { Button, Field, Notice } from '../components/ui';

export default function Contactus() {
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [opened, setOpened] = useState(false);
  const set = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

  // The server has no contact form, so the message goes through the person's own email app
  const write = (e) => {
    e.preventDefault();
    const body = `${form.message}\n\n${form.name}${form.phone ? `\n${form.phone}` : ''}`;
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`Message from ${form.name}`)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };

  return (
    <PublicLayout title="Contact | EquiLife">
      <section className="bg-sky-soft">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 lg:pt-14">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Contact us</h1>
          <p className="mt-4 max-w-prose text-lg">Questions, problems and ideas are all welcome.</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[2fr_1fr]">
        <section aria-labelledby="write">
          <h2 id="write" className="heading mb-4">Write to us</h2>
          <form onSubmit={write} className="max-w-xl space-y-4">
            <Field label="Your name" autoComplete="name" required {...set('name')} />
            <Field label="Phone number (optional)" type="tel" autoComplete="tel" {...set('phone')} />
            <Field label="Message" as="textarea" rows={5} required maxLength={1500} {...set('message')} />
            <Button type="submit">Open in my email app</Button>
            {opened && <Notice>Your email app should now show your message, ready to send. If nothing opened, write to {CONTACT.email}.</Notice>}
          </form>
        </section>
        <section aria-labelledby="details">
          <h2 id="details" className="heading mb-4">Other ways to reach us</h2>
          <address className="space-y-3 not-italic">
            <p><a className="link break-all" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
            <p>{CONTACT.phone}</p>
            <p className="text-ink-soft">{CONTACT.address}</p>
          </address>
          <Notice kind="warn" className="mt-8">We cannot help in an emergency. If you or someone else is in danger, call your local emergency number.</Notice>
        </section>
      </div>
      <Faq />
    </PublicLayout>
  );
}
