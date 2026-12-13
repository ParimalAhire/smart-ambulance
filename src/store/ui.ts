// State that belongs to one tab only: language and the request being prepared.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { DriverStep } from '../domain/driver';
import type { EmergencyType, LatLng } from '../domain/types';

export type Lang = 'en' | 'hi' | 'mr';

export type Draft = {
  type: EmergencyType;
  forSelf: boolean;
  familyPhone: string;
  location: LatLng | null;
};

type Ui = {
  lang: Lang;
  draft: Draft | null;
  seenNotice: number;
  /** Driver updates made without a network, waiting to be sent. */
  outbox: DriverStep[];
  sound: boolean;
  seenOffer: number;
  epoch: number;
  setSeenOffer: (id: number) => void;
  forget: (epoch: number) => void;
  setOutbox: (outbox: DriverStep[]) => void;
  setSound: (sound: boolean) => void;
  setLang: (lang: Lang) => void;
  setDraft: (draft: Draft | null) => void;
  setSeenNotice: (id: number) => void;
};

const LANG_KEY = 'smart-ambulance/lang';
const savedLang = () => (localStorage.getItem(LANG_KEY) as Lang | null) ?? 'en';

export const useUi = create<Ui>()(
  persist(
    (set) => ({
      lang: savedLang(),
      draft: null,
      seenNotice: 0,
      outbox: [],
      sound: true,
      seenOffer: 0,
      epoch: 0,
      setSeenOffer: (seenOffer) => set({ seenOffer }),
      forget: (epoch) => set({ epoch, draft: null, outbox: [], seenNotice: 0, seenOffer: 0 }),
      setOutbox: (outbox) => set({ outbox }),
      setSound: (sound) => set({ sound }),
      setLang: (lang) => {
        localStorage.setItem(LANG_KEY, lang);
        set({ lang });
      },
      setDraft: (draft) => set({ draft }),
      setSeenNotice: (seenNotice) => set({ seenNotice }),
    }),
    { name: 'smart-ambulance/ui', storage: createJSONStorage(() => sessionStorage) },
  ),
);
