
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';

import {
  Compass,
  CalendarDays,
  HeartHandshake,
  MessageCircle,
  Sparkles,
  TrendingUp,
  LayoutDashboard,
  Award,
  User,
  Settings,
  X,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

import { badgeText } from '@/services/chatLogic';
import { educationLabel, universities } from '@/data/education';

import { Logo } from '@/components/Logo';
import { GlobalSearch } from '@/components/GlobalSearch';
import { NotificationBell } from '@/components/NotificationBell';
import { UserMenu } from '@/components/UserMenu';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Avatar } from '@/components/Avatar';

import { useApp } from '@/context/AppContext';
import { useAdmin } from '@/context/AdminContext';
import { useLanguage } from '@/context/LanguageContext';

import type { TranslationKey } from '@/i18n/translations';

interface NavItem {
  to: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
}

const mainNav: NavItem[] = [
  {
    to: '/dashboard',
    labelKey: 'nav.dashboard',
    icon: LayoutDashboard,
  },
  {
    to: '/discover',
    labelKey: 'nav.discover',
    icon: Compass,
  },
  {
    to: '/meetups',
    labelKey: 'nav.meetups',
    icon: CalendarDays,
  },
  {
    to: '/friends',
    labelKey: 'nav.friends',
    icon: HeartHandshake,
  },
  {
    to: '/messages',
    labelKey: 'nav.messages',
    icon: MessageCircle,
  },
];

const growthNav: NavItem[] = [
  {
    to: '/ai',
    labelKey: 'nav.ai',
    icon: Sparkles,
  },
  {
    to: '/progress',
    labelKey: 'nav.progress',
    icon: TrendingUp,
  },
  {
    to: '/achievements',
    labelKey: 'nav.achievements',
    icon: Award,
  },
];

const accountNav: NavItem[] = [
  {
    to: '/profile',
    labelKey: 'nav.profile',
    icon: User,
  },
  {
    to: '/settings',
    labelKey: 'nav.settings',
    icon: Settings,
  },
];

const adminNav: NavItem[] = [
  {
    to: '/admin',
    labelKey: 'admin.title',
    icon: ShieldCheck,
  },
];

const mobileNav = mainNav;

function Section({
  items,
  title,
}: {
  items: NavItem[];
  title?: TranslationKey;
}) {
  const { messaging } = useApp();
  const { t } = useLanguage();

  return (
    <div className="mt-5 first:mt-0">

      {title && (
        <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
          {t(title)}
        </p>
      )}

      <nav className="space-y-0.5">

        {items.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? 'bg-primary-600 text-white shadow-soft'
                  : 'text-ink-muted hover:bg-primary-50 hover:text-primary-700'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" />

            {t(labelKey)}

            {to === '/messages' && messaging.unread > 0 && (
              <span
                aria-label={t('messages.unreadCount').replace(
                  '{count}',
                  String(messaging.unread)
                )}
                className="ml-auto rounded-full bg-error px-2 py-0.5 text-xs font-bold text-white"
              >
                {badgeText(messaging.unread)}
              </span>
            )}

          </NavLink>
        ))}

      </nav>
    </div>
  );
}

function SidebarContent({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const { user } = useApp();
  const { language } = useLanguage();
  const { isAdmin } = useAdmin();

  return (
    <div
      className="flex h-full flex-col"
      onClick={onNavigate}
    >

      <div className="flex h-16 items-center px-5">
        <Logo size="md" />
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">

        <Section
          items={mainNav}
          title="nav.mainMenu"
        />

        <Section
          items={growthNav}
          title="nav.growth"
        />

        <Section
          items={accountNav}
          title="nav.account"
        />

        {/* Only administrators can see this item */}
        {isAdmin && (
          <Section items={adminNav} />
        )}

      </div>

      <div className="border-t border-gray-100 p-4">

        <NavLink
          to="/profile"
          className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-primary-50"
        >

          <Avatar student={user} size="md" />

          <span className="min-w-0">

            <span className="block truncate text-sm font-bold text-ink">
              {user.name}
            </span>

            <span className="block truncate text-xs text-ink-muted">
              {educationLabel(
                universities,
                user.university,
                language
              )}
            </span>

          </span>

        </NavLink>

      </div>
    </div>
  );
}

export function AppLayout() {
  const { messaging } = useApp();
  const { t, l } = useLanguage();

  const [drawerOpen, setDrawerOpen] = useState(false);

  const location = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-surface">

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-gray-200/70 bg-white lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">

          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />

          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-lift">

            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-4 cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-gray-100"
              aria-label={l('Close menu')}
            >
              <X className="h-5 w-5" />
            </button>

            <SidebarContent
              onNavigate={() => setDrawerOpen(false)}
            />

          </aside>
        </div>
      )}

      <div className="lg:pl-64">

        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-gray-200/70 bg-white/90 px-4 backdrop-blur sm:px-6">

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl text-ink-muted transition hover:bg-gray-100 lg:hidden"
            aria-label={l('Open menu')}
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

          <div className="lg:hidden">
            <Logo size="sm" showText={false} />
          </div>

          {/* Global search: desktop and mobile */}
          <div className="mx-auto min-w-0 md:block">
            <GlobalSearch />
          </div>

          <div className="ml-auto flex items-center gap-2 md:ml-0">

            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>

            <NotificationBell />

            <UserMenu />

          </div>

        </header>

        {/* Page content */}
        <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:pb-10">
          <Outlet />
        </main>

      </div>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200/70 bg-white/95 backdrop-blur lg:hidden">

        <div className="grid grid-cols-5">

          {mobileNav.map(({ to, labelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition ${
                  isActive
                    ? 'text-primary-600'
                    : 'text-ink-muted'
                }`
              }
            >

              <span className="relative">

                <Icon className="h-5 w-5" />

                {to === '/messages' && messaging.unread > 0 && (
                  <span
                    aria-label={t('messages.unreadCount').replace(
                      '{count}',
                      String(messaging.unread)
                    )}
                    className="absolute -right-3 -top-1 rounded-full bg-error px-1 text-[10px] font-bold text-white"
                  >
                    {badgeText(messaging.unread)}
                  </span>
                )}

              </span>

              {t(labelKey)}

            </NavLink>
          ))}

        </div>
      </nav>

    </div>
  );
}
