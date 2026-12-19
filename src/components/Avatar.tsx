import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Student } from '@/types';

const palette = [
  'bg-primary-600',
  'bg-emerald-500',
  'bg-sky-500',
  'bg-rose-500',
  'bg-amber-500',
  'bg-violet-500',
];

function colorFor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return palette[hash % palette.length];
}

const sizeClasses = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

interface AvatarProps {
  student?: Pick<Student, 'id' | 'name' | 'avatarUrl'>;
  name?: string;
  src?: string;
  size?: keyof typeof sizeClasses;
  to?: string;
}

export function Avatar({ student, name, src, size = 'md', to }: AvatarProps) {
  const displayName = name ?? student?.name ?? '?';
  const imageSrc = src ?? student?.avatarUrl;
  const [failedSource, setFailedSource] = useState<string>();
  const initial = displayName.charAt(0).toUpperCase() || '?';

  const inner = imageSrc && failedSource !== imageSrc ? (
    <img
      src={imageSrc}
      alt={displayName}
      loading="lazy"
      onError={() => setFailedSource(imageSrc)}
      className={`${sizeClasses[size]} shrink-0 rounded-full object-cover ring-2 ring-white`}
    />
  ) : (
    <span
      className={`${sizeClasses[size]} grid shrink-0 place-items-center rounded-full ${colorFor(student?.id ?? displayName)} font-bold text-white ring-2 ring-white`}
    >
      {initial}
    </span>
  );

  if (to) {
    return (
      <Link to={to} className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400">
        {inner}
      </Link>
    );
  }
  return inner;
}
