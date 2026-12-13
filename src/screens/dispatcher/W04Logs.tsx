import { useState } from 'react';
import type { Role } from '../../domain/types';
import { useT } from '../../i18n';
import { useApp } from '../../store/store';
import { useUi } from '../../store/ui';

const LOCALES = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' };
const ROLES: Role[] = ['caller', 'driver', 'dispatcher', 'hospital', 'system'];

/** Local calendar day, in the form a date input uses. */
const day = (at: number) => new Date(at - new Date(at).getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

/** Read only: there is no way to edit or delete an entry (REQ-AUD-03). */
export default function W04Logs() {
  const t = useT();
  const lang = useUi((s) => s.lang);
  const audit = useApp((s) => s.data.audit);
  const [filter, setFilter] = useState({ request: '', actor: '', action: '', date: '' });

  const rows = audit
    .filter(
      (e) =>
        (!filter.request || String(e.requestId) === filter.request) &&
        (!filter.actor || e.actor.role === filter.actor) &&
        (!filter.action || e.action === filter.action) &&
        (!filter.date || day(e.at) === filter.date),
    )
    .sort((a, b) => b.at - a.at || b.id - a.id);

  const requests = [...new Set(audit.flatMap((e) => (e.requestId ? [e.requestId] : [])))].sort((a, b) => a - b);
  const actions = [...new Set(audit.map((e) => e.action))];
  const time = new Intl.DateTimeFormat(LOCALES[lang], {
    dateStyle: 'medium',
    timeStyle: 'medium',
    hourCycle: 'h23',
    numberingSystem: 'latn',
  });
  const control = 'min-h-11 rounded-[10px] border border-line bg-white px-3 text-sm text-ink focus:border-primary';

  const select = (key: 'request' | 'actor' | 'action', label: string, options: [string, string][]) => (
    <label className="flex flex-col gap-1 text-xs font-semibold text-muted sm:text-sm">
      {label}
      <select value={filter[key]} onChange={(e) => setFilter({ ...filter, [key]: e.target.value })} className={`${control} font-normal`}>
        <option value="">{t('logs.all')}</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="flex h-full flex-col gap-3 p-4 lg:p-6">
      <h1 className="text-xl font-bold text-ink sm:text-2xl">{t('logs.title')}</h1>
      <div className="grid grid-cols-1 gap-3 rounded-[12px] border border-line bg-white p-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {select('request', t('col.request'), requests.map((r) => [String(r), t('detail.request', { n: r })]))}
        {select('actor', t('col.actor'), ROLES.map((r) => [r, t(`role.${r}`)]))}
        {select('action', t('col.action'), actions.map((a) => [a, t(`log.${a}`)]))}
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted sm:text-sm">
          {t('logs.date')}
          <input
            type="date"
            value={filter.date}
            onChange={(e) => setFilter({ ...filter, date: e.target.value })}
            className={`${control} font-normal`}
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-auto rounded-[12px] border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-line bg-surface text-xs text-muted">
            <tr>
              {(['col.time', 'col.actor', 'col.request', 'col.action', 'col.reason'] as const).map((c) => (
                <th key={c} scope="col" className="px-4 py-3 font-semibold">
                  {t(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((entry) => (
              <tr key={entry.id} className="hover:bg-surface/60">
                <td className="px-4 py-2.5 whitespace-nowrap tabular-nums text-muted">{time.format(entry.at)}</td>
                <td className="px-4 py-2.5 text-ink">
                  {entry.actor.nameKey && <span className="font-semibold">{t(entry.actor.nameKey)} · </span>}
                  {t(`role.${entry.actor.role}`)}
                </td>
                <td className="px-4 py-2.5 tabular-nums text-ink">{entry.requestId ?? '—'}</td>
                <td className="px-4 py-2.5 font-medium text-ink">{t(`log.${entry.action}`)}</td>
                <td className="px-4 py-2.5 text-muted">{entry.reason ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-4 text-sm text-muted">{t('logs.empty')}</p>}
      </div>
    </div>
  );
}
