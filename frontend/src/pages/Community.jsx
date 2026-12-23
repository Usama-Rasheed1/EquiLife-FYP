import { useSearchParams } from 'react-router-dom';
import useSocket from '../hooks/useSocket';
import ChatWindow from '../components/ChatWindow';
import { EmptyState } from '../components/ui';
import { GROUPS } from '../lib/groups';

export default function Community() {
  const [params, setParams] = useSearchParams();
  const group = GROUPS.find((g) => g.id === params.get('group'));
  const chat = useSocket(group?.id);

  return (
    <>
      <title>{`${group ? group.id : 'Community'} | EquiLife`}</title>
      <div className="grid h-[calc(100dvh-10.5rem)] min-h-96 overflow-hidden rounded-panel border border-line bg-surface lg:h-[calc(100dvh-5rem)] lg:grid-cols-[18rem_1fr]">
        <section aria-labelledby="groups" className={`overflow-y-auto border-line lg:block lg:border-r ${group ? 'hidden' : ''}`}>
          <h1 id="groups" className="px-5 pb-3 pt-5 text-2xl font-bold">Community</h1>
          <ul>
            {GROUPS.map((g) => (
              <li key={g.id}>
                <button type="button" aria-current={g === group || undefined} onClick={() => setParams({ group: g.id })} className={`flex w-full items-center gap-3 px-5 py-3 text-left -outline-offset-3 ${g === group ? 'bg-sky-soft' : 'hover:bg-page'}`}>
                  <img src={g.image} alt="" className="size-11 rounded-full object-cover" />
                  <span><span className="block font-bold">{g.id}</span><span className="block text-sm text-ink-soft">{g.about}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        {group ? <ChatWindow key={group.id} group={group} chat={chat} onBack={() => setParams({})} /> : (
          <div className="hidden place-items-center p-8 lg:grid"><EmptyState title="Choose a group to read and write">Everyone with an account can join. Be kind, and report messages that are not.</EmptyState></div>
        )}
      </div>
    </>
  );
}
