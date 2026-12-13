// One shared store. It lives in localStorage so that screens in other tabs see every change.
import { create } from 'zustand';
import { config } from '../config';
import { seed } from '../data/seed';
import { autopilot } from '../domain/autopilot';
import { context, tick, type Ctx } from '../domain/engine';
import { expire } from '../domain/staff';
import type { AppData } from '../domain/types';

const KEY = 'smart-ambulance/data/v2';

let cache: { raw: string; data: AppData } | null = null;

function save(data: AppData): AppData {
  const raw = JSON.stringify(data);
  localStorage.setItem(KEY, raw);
  cache = { raw, data };
  return data;
}

function load(): AppData {
  const raw = localStorage.getItem(KEY);
  if (raw && cache?.raw === raw) return cache.data;
  if (raw) {
    try {
      cache = { raw, data: JSON.parse(raw) as AppData };
      return cache.data;
    } catch {
      // Unreadable saved data is replaced with the sample data.
    }
  }
  return save(seed(Date.now()));
}

export type Action = (data: AppData, ctx: Ctx) => AppData;

type Store = {
  data: AppData;
  /** Applies a domain action to the latest saved data. */
  run: (action: Action) => AppData;
  reset: () => void;
};

export const useApp = create<Store>((set, get) => ({
  data: load(),
  run: (action) => {
    const current = load();
    const result = action(current, context(Date.now(), config));
    const next = result === current ? current : save(result);
    if (next !== get().data) set({ data: next });
    return next;
  },
  reset: () => set({ data: save(seed(Date.now())) }),
}));

export const clockStep: Action = (data, ctx) => autopilot(expire(tick(data, ctx), ctx), ctx);

window.addEventListener('storage', (event) => {
  if (event.key === KEY) useApp.setState({ data: load() });
});
