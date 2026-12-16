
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
      <span
        className={`${s.box} grid shrink-0 place-items-center rounded-xl bg-[#7254D5] shadow-soft`}
      >
        <svg
          viewBox="0 0 70 70"
          fill="none"
          className="h-full w-full"
          aria-hidden="true"
        >
          <path
            d="M48 19 C20 2 10 33 34 35 C60 37 48 65 21 49"
            stroke="white"
            strokeWidth="8"
            strokeLinecap="round"
          />

          <circle
            cx="54"
            cy="12"
            r="4"
            fill="#D8CAFF"
          />
        </svg>
      </span>

      {showText && (
        <span className={`${s.text} font-extrabold tracking-tight text-ink`}>
          skillo<span className="text-primary-600">.</span>
        </span>
      )}
    </span>
  );
}
