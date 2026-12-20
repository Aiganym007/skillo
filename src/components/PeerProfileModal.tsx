
import { useEffect, useState } from 'react';

import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';

import { educationDescription } from '@/services/educationDisplay';
import {
  educationLabel,
  universities,
} from '@/data/education';

import { Avatar } from './Avatar';
import { Modal } from './Modal';
import {
  LoadingState,
  ErrorState,
} from './LoadingState';

import {
  FriendshipActions,
  FriendshipFeedback,
} from './FriendshipActions';

import { MessageButton } from './MessageButton';
import { PeerReviewsPanel } from './PeerReviewsPanel';

export function PeerProfileModal({
  peerId,
  onClose,
}: {
  peerId: string;
  onClose: () => void;
}) {

  const {
    user,
    messaging,
    friendships,
  } = useApp();

  const { t, l, language } = useLanguage();

  const [profile, setProfile] =
    useState<
      Awaited<
        ReturnType<typeof messaging.peerProfile>
      >
    >();

  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  const { peerProfile } = messaging;

  const isFriend =
    friendships.status === 'ready' &&
    friendships.accepted.some(
      (row) => row.peer.id === peerId
    );

  useEffect(() => {

    const request = new AbortController();

    setProfile(undefined);
    setFailed(false);

    void peerProfile(
      peerId,
      request.signal
    )
      .then((value) => {
        if (!request.signal.aborted) {
          setProfile(value);
        }
      })
      .catch(() => {
        if (!request.signal.aborted) {
          setFailed(true);
        }
      });

    return () => request.abort();

  }, [peerId, peerProfile, retry]);

  return (
    <Modal
      open
      title={t('discover.viewProfile')}
      onClose={onClose}
    >

      {failed ? (

        <ErrorState
          message={t('messages.profileUnavailable')}
          onRetry={() => setRetry((prev) => prev + 1)}
        />

      ) : !profile || profile.id !== peerId ? (

        <LoadingState />

      ) : (

        <div className="space-y-4">

          {/* Student information */}

          <div className="flex items-center gap-3">

            <Avatar
              student={profile}
              size="xl"
            />

            <div className="min-w-0">

              <h3 className="break-words text-xl font-bold text-ink">
                {profile.name}
              </h3>

              <p className="break-words text-sm text-ink-muted">
                {educationDescription(
                  profile,
                  language
                )}
              </p>

              <p className="break-words text-sm text-ink-muted">
                {educationLabel(
                  universities,
                  profile.university,
                  language
                )}
              </p>

            </div>
          </div>

          {/* Friendship actions */}

          <FriendshipFeedback />

          <FriendshipActions
            peerId={profile.id}
          />

          <MessageButton
            peerId={profile.id}
            onNavigate={onClose}
          />

          {/* About */}

          <div>

            <h4 className="label">
              {t('profile.about')}
            </h4>

            <p className="whitespace-pre-wrap break-words text-sm text-ink-muted">
              {profile.bio || t('profile.empty')}
            </p>

          </div>

          {/* Interests and skills */}

          {([
            ['profile.interests', profile.interests],
            ['profile.teaches', profile.skillsToTeach],
            ['profile.learns', profile.skillsToLearn],
          ] as const).map(([label, values]) => (

            <div key={label}>

              <h4 className="label">
                {t(label)}
              </h4>

              <div className="flex flex-wrap gap-1.5">

                {values.length ? (

                  values.map((value) => (
                    <span
                      key={value}
                      className="chip max-w-full break-all bg-primary-50 text-primary-700"
                    >
                      {l(value)}
                    </span>
                  ))

                ) : (

                  <p className="text-sm text-ink-muted">
                    {t('profile.empty')}
                  </p>

                )}

              </div>

            </div>

          ))}

          {/* Reviews and reputation */}

          {user.id !== profile.id && (
            <PeerReviewsPanel
              key={`${user.id}:${profile.id}`}
              viewerId={user.id}
              peerId={profile.id}
              isFriend={isFriend}
            />
          )}

        </div>
      )}

    </Modal>
  );
}
