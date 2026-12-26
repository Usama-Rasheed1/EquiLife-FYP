import { useEffect, useState } from 'react';
import useLoad from '../hooks/useLoad';
import { EmptyState, Field, Loaded, Pagination } from './ui';

const SEARCH_DELAY_MS = 300;

/**
 * A searchable list in pages. `columns` is [heading, render(item)]. On phones each row becomes a block.
 * `actions(item, reload)` draws the buttons of a row.
 */
export default function AdminTable({ label, noun, load, columns, actions, searchable, empty, version = 0 }) {
  const [typed, setTyped] = useState('');
  const [query, setQuery] = useState({ page: 1, search: '' });
  const state = useLoad(() => load(query), JSON.stringify(query));

  useEffect(() => {
    const timer = setTimeout(() => setQuery((q) => (q.search === typed.trim() ? q : { page: 1, search: typed.trim() })), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typed]);
  const { reload } = state;
  useEffect(() => { if (version > 0) reload(); }, [version, reload]);

  // Deleting the last row of the last page goes back one page
  const pages = state.data?.pagination.pages;
  useEffect(() => { if (pages && query.page > pages) setQuery((q) => ({ ...q, page: pages })); }, [pages, query.page]);

  return (
    <>
      {searchable && <Field label="Search by name or email" type="search" className="mb-5 max-w-sm" value={typed} onChange={(e) => setTyped(e.target.value)} />}
      <Loaded state={state} label={`Loading ${noun}`} lines={6}>
        {({ items, pagination }) => (items.length === 0 ? (
          <EmptyState title={query.search ? `Nothing matches “${query.search}”` : empty} />
        ) : (
          <>
            <table aria-label={label} className="block w-full text-left md:table">
              <thead className="sr-only md:not-sr-only md:table-header-group">
                <tr className="border-b-2 border-line">
                  {columns.map(([heading]) => <th key={heading} scope="col" className="py-2 pr-4">{heading}</th>)}
                  <th scope="col" className="py-2"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="block md:table-row-group">
                {items.map((item) => (
                  <tr key={item._id} className="block border-b border-line py-3 md:table-row">
                    {columns.map(([heading, render]) => <td key={heading} className="block py-0.5 pr-4 align-top wrap-anywhere md:table-cell md:py-3">{render(item)}</td>)}
                    <td className="block pt-2 align-top md:table-cell md:py-1.5 md:text-right">{actions(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination {...pagination} noun={noun} onPage={(page) => setQuery({ ...query, page })} />
          </>
        ))}
      </Loaded>
    </>
  );
}
