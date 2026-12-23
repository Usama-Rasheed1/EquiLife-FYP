import { Link } from 'react-router-dom';

/** The frame for signing in, signing up and codes: one short form, nothing else to do. */
export default function AuthPage({ title, intro, children, footer }) {
  return (
    <div className="min-h-dvh bg-sky-soft lg:grid lg:grid-cols-[1fr_1fr]">
      <title>{`${title} | EquiLife`}</title>
      <div className="flex items-end justify-between px-4 pt-6 sm:px-10 lg:flex-col lg:items-start lg:justify-between lg:pt-10">
        <Link to="/" className="flex items-center gap-2 rounded-control text-2xl font-bold">
          <img src="/img/logo.webp" alt="" className="h-11 w-auto lg:hidden" /> EquiLife
        </Link>
        <img src="/img/logo.webp" alt="" width="266" height="340" className="mx-auto hidden w-2/3 max-w-sm self-end lg:block" />
      </div>
      <main className="mt-6 bg-surface px-4 py-10 sm:px-10 lg:mt-0 lg:grid lg:min-h-dvh lg:items-center lg:px-16">
        <div className="mx-auto w-full max-w-md lg:mx-0">
          <h1 className="title">{title}</h1>
          {intro && <p className="mt-2 text-ink-soft">{intro}</p>}
          <div className="mt-6">{children}</div>
          {footer && <p className="mt-8 border-t border-line pt-5">{footer}</p>}
        </div>
      </main>
    </div>
  );
}
