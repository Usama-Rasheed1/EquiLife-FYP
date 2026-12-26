import PublicLayout from '../components/public/PublicLayout';
import { ButtonLink } from '../components/ui';

const BELIEFS = [
  ['Our mission', 'To help people find balance in both mental and physical health. We do that with simple tools, clear numbers and a community that listens, so that looking after yourself takes less effort.'],
  ['Our vision', 'A world where wellness includes everyone and carries no stigma, and where mental and physical health get the same attention.'],
  ['Our values', 'Compassion, simplicity and personal growth. We use established questionnaires, we keep your entries private, and we want wellness to feel encouraging, never overwhelming.'],
];

export default function Aboutus() {
  return (
    <PublicLayout title="About | EquiLife">
      <section className="bg-sky-soft">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 lg:pt-14">
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">Mental and physical health belong together</h1>
          <p className="mt-4 max-w-prose text-lg">Sleep, stress, food and movement affect each other every day, but most apps look at one of them. EquiLife puts them on the same page, so you can see your week as a whole.</p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl divide-y divide-line px-4 py-8 sm:px-6">
        {BELIEFS.map(([title, text]) => (
          <section key={title} className="grid gap-2 py-8 lg:grid-cols-[1fr_2fr]">
            <h2 className="text-2xl font-bold">{title}</h2>
            <p className="max-w-prose text-lg text-ink-soft">{text}</p>
          </section>
        ))}
      </div>
      <section className="bg-page">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-12 sm:px-6">
          <h2 className="text-2xl font-bold">See what a week looks like for you</h2>
          <ButtonLink to="/signup">Create an account</ButtonLink>
        </div>
      </section>
    </PublicLayout>
  );
}
