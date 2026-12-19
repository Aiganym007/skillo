import { Check, UserMinus, UserPlus, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from './Button';
import type { FriendshipAction } from '@/types';

export function FriendshipFeedback() {
  const { friendships } = useApp();
  const { t } = useLanguage();
  if (friendships.status === 'loading') {
    return <p role="status" className="mb-3 text-sm text-ink-muted">{t('friends.loading')}</p>;
  }
  if (friendships.status === 'error') {
    return <div role="alert" className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-error-light p-3 text-sm text-error">
      {t('friends.loadFailed')}
      <Button size="sm" variant="outline" disabled={!!friendships.busyPeer} onClick={() => void friendships.refresh()}>{t('common.retry')}</Button>
    </div>;
  }
  if (friendships.actionFailed) {
    return <p role="alert" className="mb-3 rounded-xl bg-error-light p-3 text-sm text-error">{t('friends.actionFailed')}</p>;
  }
  return null;
}

export function FriendshipActions({ peerId }: { peerId: string }) {
  const { user, friendships, profileFailed } = useApp();
  const { t } = useLanguage();
  const relationship = friendships.byPeer.get(peerId);
  const disabled = friendships.status !== 'ready' || !!friendships.busyPeer;
  const act = (action: FriendshipAction) => void friendships.act(action, peerId, relationship?.id);

  if (user.id === peerId) return null;
  if (friendships.status !== 'ready') {
    return <span className="text-xs text-ink-muted">{t(friendships.status === 'loading' ? 'common.loading' : 'friends.unavailable')}</span>;
  }
  if (friendships.busyPeer === peerId) {
    return <p role="status" className="text-xs text-ink-muted">{t('common.loading')}</p>;
  }
  if (relationship?.status === 'accepted') {
    return <div className="flex flex-wrap items-center gap-2">
      <span className="chip bg-success-light text-success"><Check className="h-3.5 w-3.5" /> {t('friends.title')}</span>
      <Button size="sm" variant="outline" disabled={disabled} onClick={() => act('remove')}>
        <UserMinus className="h-4 w-4" /> {t('friends.remove')}
      </Button>
    </div>;
  }
  if (relationship?.direction === 'incoming') {
    return <div className="flex flex-wrap gap-2">
      <Button size="sm" disabled={disabled} onClick={() => act('accept')}><Check className="h-4 w-4" /> {t('friends.accept')}</Button>
      <Button size="sm" variant="outline" disabled={disabled} onClick={() => act('decline')}><X className="h-4 w-4" /> {t('friends.decline')}</Button>
    </div>;
  }
  if (relationship?.direction === 'outgoing') {
    return <div className="flex flex-wrap items-center gap-2">
      <span className="chip bg-primary-50 text-primary-700">{t('friends.sent')}</span>
      <Button size="sm" variant="outline" disabled={disabled} onClick={() => act('cancel')}>{t('friends.cancel')}</Button>
    </div>;
  }
  return <div>
    <Button size="sm" className="w-full" disabled={disabled || profileFailed || !user.setupComplete} onClick={() => act('send')}>
      <UserPlus className="h-4 w-4" /> {t('friends.add')}
    </Button>
    {!user.setupComplete && <p className="mt-1 text-xs text-ink-muted">{t('friends.completeProfile')}</p>}
  </div>;
}
