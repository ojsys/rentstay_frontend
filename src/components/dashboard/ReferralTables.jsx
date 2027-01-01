import { BadgeCheck } from 'lucide-react';
import { naira, percent } from '../../utils/money';

/**
 * Hosts an intern brought in, and what each booking earned. Shared by the
 * intern's own dashboard and the staff screen so both read the same.
 */

const day = (value) => new Date(value).toLocaleDateString('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric',
});

const Empty = ({ children }) => (
  <p className="text-sm text-dark-500 border border-dashed border-gray-200 rounded-2xl p-6 text-center">{children}</p>
);

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const listingNote = (r) => {
  if (r.listings === 0) return 'Nothing listed yet';
  if (r.live_listings === 0) return `${plural(r.listings, 'listing')}, none live yet`;
  return `${plural(r.live_listings, 'live listing')}`;
};

const periodNote = (r) => {
  if (!r.earns_until) return 'No end date';
  return r.is_earning ? `Earning until ${day(r.earns_until)}` : `Ended ${day(r.earns_until)}`;
};

export const ReferralList = ({ referrals, empty, onRemove }) => {
  if (!referrals.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="divide-y divide-gray-100">
      {referrals.map((r) => (
        <li key={r.id} className="py-3 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-semibold text-dark-900 text-sm flex items-center gap-1.5">
              <span className="truncate">{r.host_name}</span>
              {r.is_verified && <BadgeCheck size={14} className="text-emerald-600 flex-shrink-0" aria-label="Verified" />}
            </p>
            <p className="text-xs text-dark-500 mt-0.5">{r.account_type} · joined {day(r.referred_at)}</p>
            <p className="text-xs text-dark-500">{listingNote(r)} · {periodNote(r)}</p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-sm font-bold text-dark-900 tabular-nums">{naira(r.earned)}</p>
            <p className="text-xs text-dark-500">{plural(r.bookings, 'booking')}</p>
            {onRemove && (
              <button type="button" onClick={() => onRemove(r)} className="text-xs font-semibold text-red-600 hover:underline mt-1">
                Remove
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};

const STATES = {
  released: { label: () => 'Available', cls: 'bg-emerald-100 text-emerald-700' },
  held: { label: (e) => `Available ${day(e.release_date)}`, cls: 'bg-amber-100 text-amber-700' },
  cancelled: { label: () => 'Booking cancelled', cls: 'bg-gray-100 text-gray-600' },
  void: { label: () => 'Not counted', cls: 'bg-gray-100 text-gray-600' },
};

export const EarningList = ({ earnings, empty }) => {
  if (!earnings.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="divide-y divide-gray-100">
      {earnings.map((e) => {
        const state = STATES[e.state];
        const counts = ['released', 'held'].includes(e.state);
        return (
          <li key={e.id} className="py-3 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-semibold text-dark-900 text-sm truncate">{e.title}</p>
              <p className="text-xs text-dark-500 mt-0.5">
                {percent(e.share_rate)} of {naira(e.commission_base)} commission · booked {day(e.created_at)}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className={`text-sm font-bold tabular-nums ${counts ? 'text-dark-900' : 'text-dark-400 line-through'}`}>{naira(e.amount)}</p>
              <span className={`inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${state.cls}`}>{state.label(e)}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
};
