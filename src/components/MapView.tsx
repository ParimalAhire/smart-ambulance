import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Ambulance, Hospital, MapPin } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { LatLng } from '../domain/types';
import { useT } from '../i18n';

export type Marker = {
  id: string;
  kind: 'ambulance' | 'pickup' | 'hospital';
  position: LatLng;
  label: string;
  /** Shown instead of the icon, to match a queue row. */
  number?: number;
  muted?: boolean;
  draggable?: boolean;
};

const ICONS = { ambulance: Ambulance, pickup: MapPin, hospital: Hospital };

function icon({ kind, number, muted }: Marker) {
  const Icon = ICONS[kind];
  return L.divIcon({
    className: `map-marker map-marker-${kind}${muted ? ' map-marker-muted' : ''}`,
    html: number !== undefined ? String(number) : renderToStaticMarkup(<Icon size={20} />),
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
}

type Props = {
  markers: Marker[];
  /** Straight line between two points; the prototype has no road routing. */
  route?: [LatLng, LatLng];
  onPick?: (position: LatLng) => void;
  zoom?: number;
  /** Extra room kept clear at the top, for a notice laid over the map. */
  topInset?: number;
  className?: string;
};

export function MapView({ markers, route, onPick, zoom = 15, topInset = 36, className = '' }: Props) {
  const t = useT();
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layers = useRef(new Map<string, L.Marker>());
  const line = useRef<L.Polyline | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const fitted = useRef('');

  useEffect(() => {
    const instance = L.map(element.current!, { zoomControl: false, attributionControl: false });
    instance.setView([18.677, 73.897], zoom);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(instance);
    instance.on('click', (e) => pick.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    const resize = new ResizeObserver(() => instance.invalidateSize());
    resize.observe(element.current!);
    map.current = instance;
    const current = layers.current;
    return () => {
      resize.disconnect();
      instance.remove();
      current.clear();
      line.current = null;
      fitted.current = '';
      map.current = null;
    };
  }, [zoom]);

  useEffect(() => {
    const instance = map.current!;
    const seen = new Set<string>();
    for (const marker of markers) {
      seen.add(marker.id);
      let layer = layers.current.get(marker.id);
      if (!layer) {
        layer = L.marker([marker.position.lat, marker.position.lng], {
          icon: icon(marker),
          draggable: marker.draggable,
          keyboard: marker.draggable ?? false,
        }).addTo(instance);
        layer.on('dragend', () => {
          const { lat, lng } = layer!.getLatLng();
          pick.current?.({ lat, lng });
        });
        layers.current.set(marker.id, layer);
      } else {
        layer.setLatLng([marker.position.lat, marker.position.lng]);
        layer.setIcon(icon(marker));
      }
      layer.getElement()?.setAttribute('aria-label', marker.label);
      layer.getElement()?.setAttribute('title', marker.label);
    }
    for (const [id, layer] of layers.current) {
      if (seen.has(id)) continue;
      layer.remove();
      layers.current.delete(id);
    }

    line.current?.remove();
    line.current = route
      ? L.polyline(
          route.map((p) => [p.lat, p.lng]),
          { color: '#1d4ed8', weight: 4.5, opacity: 0.78, dashArray: '4 8' },
        ).addTo(instance)
      : null;

    // Re-frame only when what is shown changes, so the map does not jump on each location update.
    const points = [...markers.map((m) => m.position), ...(route ?? [])];
    const key = markers.map((m) => m.id).join() + (route ? `>${route[1].lat},${route[1].lng}` : '');
    if (!points.length) return;
    if (key !== fitted.current) {
      fitted.current = key;
      if (points.length === 1) instance.setView([points[0].lat, points[0].lng], zoom, { animate: false });
      else
        instance.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), {
          paddingTopLeft: [36, topInset],
          paddingBottomRight: [36, 36],
          maxZoom: 16,
          animate: false,
        });
    } else if (points.length === 1 && !instance.getBounds().pad(-0.2).contains([points[0].lat, points[0].lng])) {
      instance.panTo([points[0].lat, points[0].lng]);
    }
  });

  return (
    <div className={`relative isolate ${className}`}>
      <div ref={element} role="region" aria-label={t('map.label')} className="absolute inset-0" />
      <p className="pointer-events-none absolute right-0 bottom-0 z-[500] bg-white/85 px-1.5 text-[11px] leading-5 text-muted">
        {t('map.attribution')}
      </p>
    </div>
  );
}
