import { useCallback } from 'react';
import { useUi, type Lang } from '../store/ui';
import { en, type MessageKey, type Messages } from './en';
import { hi } from './hi';
import { mr } from './mr';

export type { MessageKey } from './en';

export const LANGS: Lang[] = ['en', 'hi', 'mr'];
export const MESSAGES: Record<Lang, Messages> = { en, hi, mr };

export type T = (key: MessageKey | string, vars?: Record<string, string | number>) => string;

export function translate(lang: Lang, key: MessageKey | string, vars: Record<string, string | number> = {}): string {
  const text = MESSAGES[lang][key as MessageKey] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}

export function useT(): T {
  const lang = useUi((s) => s.lang);
  return useCallback<T>((key, vars) => translate(lang, key, vars), [lang]);
}

export const formatPhone = (phone: string) => phone.replace(/^(\d{5})(\d{5})$/, '$1 $2');
