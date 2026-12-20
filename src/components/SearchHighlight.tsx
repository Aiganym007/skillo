import { highlightParts } from '@/services/globalSearch';

export function SearchHighlight({ value, query }: { value: string; query: string }) {
  return <>{highlightParts(value, query).map((part, index) => part.match
    ? <mark key={index} className="rounded-sm bg-primary-100 text-primary-800">{part.text}</mark>
    : <span key={index}>{part.text}</span>)}</>;
}
