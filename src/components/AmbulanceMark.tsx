import { Ambulance } from 'lucide-react';

export function AmbulanceMark({ size = 40 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-xl bg-primary text-white shadow-xs"
      style={{ width: size, height: size }}
    >
      <Ambulance size={Math.round(size * 0.58)} />
    </span>
  );
}
