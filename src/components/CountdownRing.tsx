type Props = { remaining: number; total: number; tone?: 'emergency' | 'primary' };

/** Seconds left, as a ring and a number. */
export function CountdownRing({ remaining, total, tone = 'emergency' }: Props) {
  const radius = 90;
  const length = 2 * Math.PI * radius;
  const fraction = Math.max(0, Math.min(1, remaining / total));
  return (
    <div className="relative grid size-60 place-items-center">
      <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="100" cy="100" r={radius} fill="none" strokeWidth="14" className="stroke-line" />
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - fraction)}
          className={`transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none ${
            tone === 'emergency' ? 'stroke-emergency' : 'stroke-primary'
          }`}
        />
      </svg>
      <span className="text-8xl font-bold tabular-nums">{Math.ceil(remaining)}</span>
    </div>
  );
}
