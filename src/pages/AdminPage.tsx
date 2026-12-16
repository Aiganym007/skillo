import { useMemo, useState, type FormEvent } from 'react';
import {
  ShieldCheck, Users, CalendarDays, Wrench, Flag, Trash2, Plus, BarChart3,
} from 'lucide-react';
import type { AdminTab } from '@/types';
import { mockStudents } from '@/data/students';
import { meetupCategories, mockMeetups } from '@/data/meetups';
import { mockFriendRequests } from '@/data/social';
import { useLanguage } from '@/context/LanguageContext';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { Modal } from '@/components/Modal';

const tabs: { key: AdminTab; labelKey: 'admin.overview' | 'admin.users' | 'admin.meetups' | 'admin.categories' | 'admin.reports'; icon: typeof Users }[] = [
  { key: 'overview', labelKey: 'admin.overview', icon: BarChart3 },
  { key: 'users', labelKey: 'admin.users', icon: Users },
  { key: 'meetups', labelKey: 'admin.meetups', icon: CalendarDays },
  { key: 'categories', labelKey: 'admin.categories', icon: Wrench },
  { key: 'reports', labelKey: 'admin.reports', icon: Flag },
];

interface ManagedUser {
  id: string;
  name: string;
  university: string;
  degree: string;
}

interface ManagedMeetup {
  id: string;
  title: string;
  category: string;
  attendees: number;
}

export function AdminPage() {
  const { t, l } = useLanguage();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<ManagedUser[]>(
    mockStudents.map((s) => ({ id: s.id, name: s.name, university: s.university, degree: s.degree }))
  );
  const [meetups, setMeetups] = useState<ManagedMeetup[]>(
    mockMeetups.map((m) => ({ id: m.id, title: m.title, category: m.category, attendees: m.attendees.length }))
  );
  const [categories, setCategories] = useState<string[]>([...meetupCategories]);
  const [newCategory, setNewCategory] = useState('');
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddMeetup, setShowAddMeetup] = useState(false);
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [degree, setDegree] = useState('');
  const [meetupTitle, setMeetupTitle] = useState('');
  const [meetupCategory, setMeetupCategory] = useState(meetupCategories[0]);
  const [error, setError] = useState('');

  const totalSkills = useMemo(
    () => new Set(mockStudents.flatMap((s) => [...s.skillsToTeach, ...s.skillsToLearn])).size,
    []
  );

  const addUser = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !university.trim()) {
      setError('Please fill in the name and university.');
      return;
    }
    setUsers((prev) => [{ id: `u${Date.now()}`, name, university, degree }, ...prev]);
    setName('');
    setUniversity('');
    setDegree('');
    setError('');
    setShowAddUser(false);
  };

  const addMeetup = (e: FormEvent) => {
    e.preventDefault();
    if (!meetupTitle.trim()) {
      setError('Please give the meetup a name.');
      return;
    }
    setMeetups((prev) => [{ id: `m${Date.now()}`, title: meetupTitle, category: meetupCategory, attendees: 0 }, ...prev]);
    setMeetupTitle('');
    setError('');
    setShowAddMeetup(false);
  };

  return (
    <div>
      <PageHeader icon={ShieldCheck} title={t('admin.title')} />

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {tabs.map(({ key, labelKey, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === key ? 'bg-primary-600 text-white shadow-soft' : 'bg-white text-ink-muted hover:bg-primary-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            {t(labelKey)}
          </button>
        ))}
      </div>

      <div className="mb-6 flex items-start gap-2 rounded-xl bg-primary-50 p-3.5">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
        <p className="text-xs leading-relaxed text-primary-800">{t('admin.demoNote')}</p>
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: t('admin.totalUsers'), value: users.length, icon: Users },
            { label: t('admin.activeMeetups'), value: meetups.length, icon: CalendarDays },
            { label: t('admin.skillsTracked'), value: totalSkills, icon: Wrench },
            { label: t('admin.pendingReports'), value: 2, icon: Flag },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="card p-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-50 text-primary-600">
                <Icon className="h-4.5 w-4.5" />
              </span>
              <p className="mt-3 text-2xl font-extrabold text-ink">{value}</p>
              <p className="text-xs font-medium text-ink-muted">{label}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-ink">{t('admin.users')}</h2>
            <Button size="sm" onClick={() => setShowAddUser(true)}>
              <Plus className="h-4 w-4" /> {t('admin.addUser')}
            </Button>
          </div>
          <div className="card divide-y divide-gray-100 p-2">
            {users.map((u) => (
              <div key={u.id} className="flex items-center gap-3 px-3 py-3">
                <Avatar name={u.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink">{u.name}</p>
                  <p className="truncate text-xs text-ink-muted">
                    {l(u.degree)} · {l(u.university)}
                  </p>
                </div>
                <Button size="sm" variant="danger" aria-label={l("Delete user")} onClick={() => setUsers((prev) => prev.filter((x) => x.id !== u.id))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'meetups' && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-ink">{t('admin.meetups')}</h2>
            <Button size="sm" onClick={() => setShowAddMeetup(true)}>
              <Plus className="h-4 w-4" /> {t('admin.addMeetup')}
            </Button>
          </div>
          <div className="card divide-y divide-gray-100 p-2">
            {meetups.map((m) => (
              <div key={m.id} className="flex items-center gap-3 px-3 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink">{l(m.title)}</p>
                  <p className="truncate text-xs text-ink-muted">
                    {l(m.category)} · {l("Attendees")}: {m.attendees}
                  </p>
                </div>
                <Button size="sm" variant="danger" aria-label={l("Delete meetup")} onClick={() => setMeetups((prev) => prev.filter((x) => x.id !== m.id))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'categories' && (
        <section className="max-w-xl">
          <h2 className="mb-3 font-bold text-ink">{t('admin.categories')}</h2>
          <form
            className="mb-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const v = newCategory.trim();
              if (v && !categories.some((c) => c.toLowerCase() === v.toLowerCase())) {
                setCategories((prev) => [...prev, v]);
              }
              setNewCategory('');
            }}
          >
            <input
              className="input flex-1"
              placeholder={l("New category name")}
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              aria-label={l("New category name")}
            />
            <Button type="submit">
              <Plus className="h-4 w-4" /> {t('admin.addCategory')}
            </Button>
          </form>
          {categories.length === 0 ? (
            <EmptyState icon={<Wrench className="h-7 w-7" />} title={l("No categories yet.")} />
          ) : (
            <div className="card flex flex-wrap gap-2 p-4">
              {categories.map((c) => (
                <span key={c} className="chip bg-primary-50 text-primary-700">
                  {l(c)}
                  <button
                    onClick={() => setCategories((prev) => prev.filter((x) => x !== c))}
                    className="ml-0.5 cursor-pointer text-primary-400 hover:text-primary-700"
                    aria-label={`${l("Delete category")} ${l(c)}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'reports' && (
        <section>
          <h2 className="mb-3 font-bold text-ink">{t('admin.reports')}</h2>
          {mockFriendRequests.length === 0 ? (
            <EmptyState icon={<Flag className="h-7 w-7" />} title={l("No reports pending.")} />
          ) : (
            <div className="card divide-y divide-gray-100 p-2">
              {mockFriendRequests.map((r) => (
                <div key={r.id} className="flex items-center gap-3 px-3 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
                    <Flag className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{l("Sample report")} #{r.id}</p>
                    <p className="truncate text-xs text-ink-muted">{l("Awaiting moderation review")}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => void r}>
                    {l("Resolve")}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <Modal open={showAddUser} onClose={() => setShowAddUser(false)} title={t('admin.addUser')}>
        <form onSubmit={addUser} className="space-y-4">
          <div>
            <label className="label" htmlFor="adm-name">{l("Full name")}</label>
            <input id="adm-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="adm-uni">{l("University")}</label>
            <input id="adm-uni" className="input" value={university} onChange={(e) => setUniversity(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="adm-deg">{l("Degree")}</label>
            <input id="adm-deg" className="input" value={degree} onChange={(e) => setDegree(e.target.value)} />
          </div>
          {error && <p className="rounded-xl bg-error-light px-4 py-2.5 text-sm font-medium text-error">{l(error)}</p>}
          <div className="flex gap-2 pt-1">
            <Button type="submit" className="flex-1">{t('common.create')}</Button>
            <Button variant="outline" onClick={() => setShowAddUser(false)}>{t('common.cancel')}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={showAddMeetup} onClose={() => setShowAddMeetup(false)} title={t('admin.addMeetup')}>
        <form onSubmit={addMeetup} className="space-y-4">
          <div>
            <label className="label" htmlFor="adm-mu-title">{l("Meetup name")}</label>
            <input id="adm-mu-title" className="input" value={meetupTitle} onChange={(e) => setMeetupTitle(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="adm-mu-cat">{l("Category")}</label>
            <select id="adm-mu-cat" className="input" value={meetupCategory} onChange={(e) => setMeetupCategory(e.target.value as typeof meetupCategory)}>
              {categories.map((c) => (
                <option key={c} value={c}>{l(c)}</option>
              ))}
            </select>
          </div>
          {error && <p className="rounded-xl bg-error-light px-4 py-2.5 text-sm font-medium text-error">{l(error)}</p>}
          <div className="flex gap-2 pt-1">
            <Button type="submit" className="flex-1">{t('common.create')}</Button>
            <Button variant="outline" onClick={() => setShowAddMeetup(false)}>{t('common.cancel')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
