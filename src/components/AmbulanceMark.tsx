import { Ambulance } from 'lucide-react';

export function AmbulanceMark({ size = 40 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-card bg-primary text-white"
      style={{ width: size, height: size }}
    >
      <Ambulance size={size * 0.62} />
    </span>
  );
}
