import { supabase } from './supabase';
import type { AccountProfile, ProfileFields } from '@/types';

const formats = { online: 'Online', in_person: 'In person', both: 'Both' } as const;
const extensions = new Map([['image/png', 'png'], ['image/jpeg', 'jpg'], ['image/webp', 'webp']]);
const avatars = supabase.storage.from('avatars');

export async function loadProfile(id: string, signal: AbortSignal) {
  const { data, error } = await supabase.from('profiles')
    .select(`full_name, avatar_url, university, bio, degree, degree_level, academic_major, study_year, meeting_format,
      available_days, setup_complete, profile_revision, profile_tags(kind,label,position)`)
    .eq('id', id).abortSignal(signal).single();
  if (error) throw error;
  const tags = (kind: string) => data.profile_tags
    .filter(tag => tag.kind === kind)
    .sort((a, b) => a.position - b.position)
    .map(tag => String(tag.label));
  return {
    name: data.full_name?.trim(), university: data.university ?? '', degree: data.degree ?? '',
    degreeLevel: data.degree_level ?? '', major: data.academic_major ?? '',
    year: data.study_year ?? 0, bio: data.bio ?? '', avatarPath: data.avatar_url ?? '',
    format: formats[data.meeting_format as keyof typeof formats] ?? '',
    availability: data.available_days ?? [], interests: tags('interest'),
    skillsToTeach: tags('teach'), skillsToLearn: tags('learn'),
    setupComplete: data.setup_complete, revision: data.profile_revision,
  };
}

export async function avatarSource(id: string, path: string) {
  if (/^https:\/\//i.test(path)) return path; // Existing externally hosted profile photos.
  if (!path.startsWith(id + '/')) throw new Error('Invalid avatar path');
  const { data, error } = await avatars.download(path);
  if (error) throw error;
  return URL.createObjectURL(data);
}

export async function validPhoto(file: File) {
  if (!extensions.has(file.type) || !file.size || file.size > 5242880) return false;
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const header = String.fromCharCode(...bytes);
  if (file.type === 'image/png' && !header.startsWith('\x89PNG\r\n\x1a\n')) return false;
  if (file.type === 'image/jpeg' && !header.startsWith('\xff\xd8\xff')) return false;
  if (file.type === 'image/webp' && !(header.startsWith('RIFF') && header.slice(8) === 'WEBP')) return false;
  const image = await createImageBitmap(file);
  image.close();
  return true;
}

async function removePhoto(path: string) {
  try {
    const { error } = await avatars.remove([path]);
    return !error;
  } catch {
    return false;
  }
}

// undefined retains the current file, null deletes it, a File stages a replacement.
export async function saveProfile(user: AccountProfile, fields: ProfileFields, photo?: File | null) {
  let path = photo === null ? '' : user.avatarPath;
  if (photo) {
    if (!(await validPhoto(photo).catch(() => false))) throw new Error('profile.invalidPhoto');
    path = user.id + '/' + crypto.randomUUID() + '.' + extensions.get(photo.type);
    const upload = await avatars.upload(path, photo, { contentType: photo.type, upsert: false })
      .catch(() => ({ error: true }));
    if (upload.error) throw new Error('profile.uploadFailed');
  }

  const { data, error } = await supabase.rpc('save_skillo_profile_v2', {
    p_id: user.id, p_revision: user.revision, p_name: fields.name,
    p_university: fields.university, p_degree_level: fields.degreeLevel || null,
    p_major: fields.major || null, p_year: fields.year || null,
    p_bio: fields.bio, p_days: fields.availability, p_avatar: path || null,
    p_format: Object.entries(formats).find(([, label]) => label === fields.format)?.[0] ?? null,
    p_interests: fields.interests, p_teach: fields.skillsToTeach, p_learn: fields.skillsToLearn,
  });
  if (error || typeof data !== 'number') {
    // Only remove a staged file on a definite database rejection. A lost response can follow a commit.
    if (photo && error?.code && !(await removePhoto(path))) throw new Error('profile.cleanupFailed');
    throw new Error(error?.code === 'P0002' ? 'profile.conflict' : 'profile.saveFailed');
  }
  const old = user.avatarPath;
  const cleanupFailed = old !== path && old.startsWith(user.id + '/') && !(await removePhoto(old));
  return { revision: data, avatarPath: path, cleanupFailed };
}
