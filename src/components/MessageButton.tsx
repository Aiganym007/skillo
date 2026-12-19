import { MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from './Button';

export function MessageButton({ peerId, onNavigate }: { peerId: string; onNavigate?: () => void }) {
  const { friendships, messaging, user } = useApp();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const relationship = friendships.status === 'ready' ? friendships.byPeer.get(peerId) : undefined;
  const existing = messaging.chats.find(chat => chat.peer.id === peerId);
  if (peerId === user.id || (!existing && relationship?.status !== 'accepted' && relationship?.direction !== 'outgoing')) return null;
  return <Button size="sm" variant="outline" onClick={() => {
    onNavigate?.();
    navigate(existing ? '/messages?chat=' + existing.id : '/messages?peer=' + peerId);
  }}><MessageCircle className="h-4 w-4" />{t('messages.message')}</Button>;
}
