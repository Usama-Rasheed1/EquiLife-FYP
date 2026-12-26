import PublicLayout from '../components/public/PublicLayout';
import { ButtonLink } from '../components/ui';

export default function NotFound() {
  return (
    <PublicLayout title="Page not found | EquiLife">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h1 className="text-4xl font-bold">There is no page here</h1>
        <p className="mb-6 mt-3 max-w-prose text-ink-soft">The link may be old, or the address may have a typing mistake.</p>
        <ButtonLink to="/">Go to the home page</ButtonLink>
      </div>
    </PublicLayout>
  );
}
