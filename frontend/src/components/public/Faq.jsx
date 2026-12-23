import { Plus } from 'lucide-react';
import { FAQ } from './content';

export default function Faq() {
  return (
    <section aria-labelledby="faq" className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_2fr]">
      <h2 id="faq" className="text-3xl font-bold">Questions people ask</h2>
      <div className="divide-y divide-line border-y border-line">
        {FAQ.map(([question, answer]) => (
          <details key={question} className="group">
            <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 text-lg font-bold [&::-webkit-details-marker]:hidden">
              {question}
              <Plus size={20} aria-hidden="true" className="shrink-0 text-action transition-transform group-open:rotate-45" />
            </summary>
            <p className="max-w-prose pb-5 text-ink-soft">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
