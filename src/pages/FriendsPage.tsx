import { MessageButton } from '@/components/MessageButton';
import { PeerProfileModal } from '@/components/PeerProfileModal';
import { useState } from 'react';
import { HeartHandshake, Clock, RefreshCw } from 'lucide-react';
import type { Friendship } from '@/types';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { educationLabel, universities } from '@/data/education';
import { educationDescription } from '@/services/educationDisplay';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { FriendshipActions, FriendshipFeedback } from '@/components/FriendshipActions';

function FriendRow({ relationship }: { relationship: Friendship }) {
  const { t, language } = useLanguage();
  const [profileOpen, setProfileOpen] = useState(false);
  const { peer, status, direction, createdAt } = relationship;
  return (
    <div className="card min-w-0 p-4">
      <div className="flex items-start gap-3">
        <button type="button" onClick={() => setProfileOpen(true)} aria-label={t('discover.viewProfile')}><Avatar student={peer} size="md" /></button>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => setProfileOpen(true)} className="break-words text-left text-sm font-bold text-ink hover:underline">{peer.name}</button>
          <p className="break-words text-xs text-ink-muted">{educationDescription(peer, language)}</p>
          <p className="break-words text-xs text-ink-subtle">{educationLabel(universities, peer.university, language)}</p>
          {status === 'pending' && (
            <p className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-ink-subtle">
              <Clock className="h-3 w-3" />
              {new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(new Date(createdAt))}
              {' · '}{t(direction === 'incoming' ? 'friends.incoming' : 'friends.outgoing')}
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><FriendshipActions peerId={peer.id} /><MessageButton peerId={peer.id} /></div>
      {profileOpen && <PeerProfileModal peerId={peer.id} onClose={() => setProfileOpen(false)} />}
    </div>
  );
}

export function FriendsPage() {
  const { friendships } = useApp();
  const { t } = useLanguage();
  const [tab, setTab] = useState<'all' | 'incoming' | 'outgoing'>('all');
  const requests = friendships.relationships.filter(row => row.status === 'pending');
  const visibleRequests = requests.filter(row => tab === 'all' || row.direction === tab);

  return (
    <div>
      <PageHeader icon={HeartHandshake} title={t('friends.title')} subtitle={t('friends.subtitle')}
        action={<Button size="sm" variant="outline" disabled={!!friendships.busyPeer} onClick={() => void friendships.refresh()}>
          <RefreshCw className="h-4 w-4" /> {t('discover.refresh')}
        </Button>} />
      <FriendshipFeedback />
      {friendships.status === 'ready' && <>
        <section className="mb-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-ink">{t('friends.requests')}</h2>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'incoming', 'outgoing'] as const).map(key => (
                <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${tab === key ? 'bg-primary-600 text-white' : 'bg-white text-ink-muted hover:bg-primary-50'}`}>
                  {t(key === 'all' ? 'friends.allRequests' : `friends.${key}`)}
                </button>
              ))}
            </div>
          </div>
          {visibleRequests.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-gray-200 bg-white/60 px-4 py-6 text-center text-sm text-ink-muted">{t('friends.noRequests')}</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {visibleRequests.map(row => <FriendRow key={row.id} relationship={row} />)}
            </div>
          )}
        </section>
        <section>
          <h2 className="mb-3 font-bold text-ink">{t('friends.all')} <span className="text-ink-muted">({friendships.accepted.length})</span></h2>
          {friendships.accepted.length === 0 ? <EmptyState icon={<HeartHandshake className="h-7 w-7" />} title={t('friends.empty')} />
            : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {friendships.accepted.map(row => <FriendRow key={row.id} relationship={row} />)}
            </div>}
        </section>
      </>}
    </div>
  );
}
