import { ReactNode } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import type { Lang, ZReport } from '../domain/types';
import type { State } from '../services/orders';
import { receipt, Ticket } from '../services/output';
import { Attribution } from './Branding';
import { money } from './i18n';

type T = (k: string) => string;
const Line = ({ a, b }: { a: ReactNode; b: ReactNode }) => <div className="flex justify-between gap-2"><span>{a}</span><span>{b}</span></div>;

export function Preview({ children, t, onClose, wide }: { children: ReactNode; t: T; onClose: () => void; wide?: boolean }) {
  return createPortal(<div className="print-root fixed inset-0 z-50 overflow-auto bg-black/70 p-4">
    <div className="no-print mx-auto mb-2 flex w-[80mm] gap-2 text-white">
      <button className="btn flex-1" onClick={() => window.print()}>{t('print')}</button><button className="btn" onClick={onClose}><X strokeWidth={1.5} /></button></div>
    <div className={`paper mx-auto ${wide ? 'a4 w-[190mm]' : 'w-[80mm]'} bg-white p-[4mm] text-[12px] leading-5 text-black`}>{children}</div>
  </div>, document.body);
}

export function Receipt({ state, orderId, paymentId, staff, lang, t }: { state: State; orderId: string; paymentId?: string; staff: string; lang: Lang; t: T }) {
  const r = receipt(state, orderId, paymentId), m = (n: number) => money(n, lang), s = state.settings;
  return <>
    <h1 className="text-center text-lg font-bold">{s?.name || 'Café'}</h1>
    <Line a={`${t('table')} ${r.table ?? '-'}`} b={staff} />
    <p dir="ltr">{new Date(r.payment?.at ?? Date.now()).toLocaleString('en-GB')} #{r.order.id.slice(-6)}</p><hr />
    {r.items.map(i => { const unit = i.unitPrice + i.modifiers.reduce((a, x) => a + x.price, 0);
      return <div key={i.id}><Line a={`${i.qty}× ${i.name[lang]}`} b={m(unit * i.qty)} />
        {i.modifiers.length > 0 && <small>{i.modifiers.map(x => x.name[lang]).join(' + ')}</small>}</div>; })}<hr />
    <Line a={t('subtotal')} b={m(r.subtotal)} />
    {r.discount > 0 && <Line a={t('discount')} b={m(r.discount)} />}{r.tax > 0 && <Line a={t('tax')} b={m(r.tax)} />}
    <div className="text-base font-bold"><Line a={t('total')} b={m(r.total)} /></div>
    {r.payment ? <><Line a={`${t(r.isShare ? 'share' : 'paid')} (${t(r.payment.method)})`} b={m(r.payment.amount)} />
      {r.left > 0 && <Line a={t('due')} b={m(r.left)} />}</> : <p className="text-center">{t('unpaidBill')}</p>}
    {s?.qr && <img src={s.qr} alt="" className="mx-auto my-2 w-32" />}
    <p className="text-center">{s?.note}</p><Attribution />
  </>;
}

export const KitchenTicket = ({ k, t }: { k: Ticket; t: T }) => <div className="text-base">
  <h1 className="text-2xl font-bold">{t('table')} {k.table}</h1><p>{k.zone} ({t(k.station)}) {new Date(k.sentAt).toLocaleTimeString('en-GB')}</p><hr />
  {k.lines.map(l => <div key={l.id} className={l.voided ? 'line-through' : ''}><b>{l.qty}× {l.name}</b>{l.extra && <p>{l.extra}</p>}</div>)}
</div>;

export const ZSlip = ({ z, counted, lang, t }: { z: ZReport; counted?: number; lang: Lang; t: T }) => <>
  <h1 className="text-center text-lg font-bold">{t('zreport')}</h1><p dir="ltr">{new Date().toLocaleString('en-GB')}</p><hr />
  {(['openingCash', 'cash', 'card', 'expenses', 'drawerExpenses', 'expected'] as const).map(k => <Line key={k} a={t(k)} b={money(z[k], lang)} />)}
  <Line a={t('tickets')} b={z.tickets} /><Line a={t('openCount')} b={z.openTables} />
  {counted !== undefined && <><Line a={t('counted')} b={money(counted, lang)} /><Line a={t('difference')} b={<span dir="ltr">{money(counted - z.expected, lang)}</span>} /></>}
</>;
