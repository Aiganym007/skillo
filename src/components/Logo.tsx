interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

const sizes = {
  sm: { box: 'h-8 w-8', text: 'text-lg' },
  md: { box: 'h-9 w-9', text: 'text-xl' },
  lg: { box: 'h-11 w-11', text: 'text-2xl' },
};

export function Logo({ size = 'md', showText = true }: LogoProps) {
  const s = sizes[size];
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`${s.box} grid place-items-center rounded-xl bg-primary-600 shadow-soft`}>
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
          <path
            d="M12 3.5c-2.1-1.2-4.8-1.7-7.5-1v17c2.7-.7 5.4-.2 7.5 1 2.1-1.2 4.8-1.7 7.5-1v-17c-2.7-.7-5.4-.2-7.5 1z"
            className="fill-white/25"
          />
          <path
            d="M12 3.5v17"
            className="stroke-white"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M6.8 8.2c1.3-.3 2.6-.1 3.7.5M6.8 11.2c1.3-.3 2.6-.1 3.7.5M13.5 8.7c1.1-.6 2.4-.8 3.7-.5M13.5 11.7c1.1-.6 2.4-.8 3.7-.5"
            className="stroke-white"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showText && (
        <span className={`${s.text} font-extrabold tracking-tight text-ink`}>
          Skillo
        </span>
      )}
    </span>
  );
}
