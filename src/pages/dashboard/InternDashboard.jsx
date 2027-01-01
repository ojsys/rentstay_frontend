import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Loader2, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';
import { dashboardAPI, internAPI } from '../../services/api';
import { getErrorMessage } from '../../utils/errors';
import { naira, percent } from '../../utils/money';
import { referralLink } from '../../utils/referral';
import DashboardShell from '../../components/dashboard/DashboardShell';
import BankAccountsManager from '../../components/dashboard/BankAccountsManager';
import { EarningList, ReferralList } from '../../components/dashboard/ReferralTables';

const LINKS = [
  { type: 'landlord', label: 'Hotels and short stays' },
  { type: 'provider', label: 'Tours and experiences' },
];

const ShareCard = ({ code }) => {
  const [type, setType] = useState('landlord');
  const [copied, setCopied] = useState(false);
  const link = referralLink(code, type);
  const message = `List your ${type === 'landlord' ? 'property' : 'experience'} on RentStay and get bookings. Sign up here: ${link}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy. Press and hold the link to copy it.');
    }
  };

  return (
    <section className="card">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-semibold text-dark-900">Your referral link</h2>
          <p className="text-sm text-dark-600 mt-1">Hosts who sign up with this link or code are credited to you.</p>
        </div>
        <div>
          <p className="text-xs text-dark-500">Your code</p>
          <p className="text-2xl font-bold tracking-wider text-dark-900 select-all">{code}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mt-4" role="group" aria-label="Who the link is for">
        {LINKS.map((l) => (
          <button key={l.type} type="button" onClick={() => setType(l.type)} aria-pressed={type === l.type}
            className={`px-3 py-1.5 rounded-full border text-sm font-medium ${type === l.type ? 'border-primary bg-primary-50 text-primary' : 'border-gray-200 text-dark-600 hover:bg-gray-50'}`}>
            {l.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-dark-700 bg-gray-50 rounded-xl px-3 py-2.5 break-all select-all">{link}</p>
      <div className="flex flex-col sm:flex-row gap-2 mt-3">
        <button type="button" onClick={copy} className="btn btn-primary inline-flex items-center justify-center gap-2">
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copied' : 'Copy link'}
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer"
          className="btn btn-secondary inline-flex items-center justify-center gap-2">
          <MessageCircle size={16} /> Share on WhatsApp
        </a>
      </div>
    </section>
  );
};

const Withdraw = ({ balance, payouts }) => {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [bank, setBank] = useState('');
  const { data: accounts = [] } = useQuery({
    queryKey: ['bank-accounts'],
    queryFn: () => dashboardAPI.getBankAccounts().then((r) => r.data?.results || r.data || []),
  });
  const request = useMutation({
    mutationFn: () => internAPI.requestPayout({ amount, bank_account_id: bank }),
    onSuccess: (r) => {
      toast.success(r.data.detail);
      setAmount('');
      queryClient.invalidateQueries({ queryKey: ['intern-dashboard'] });
    },
    onError: (e) => toast.error(getErrorMessage(e, 'Could not request the withdrawal')),
  });

  const usable = accounts.filter((a) => a.bank_code);
  const free = Number(balance.available);

  return (
    <section className="card">
      <h2 className="font-semibold text-dark-900">Withdraw</h2>
      {free <= 0 ? (
        <p className="text-sm text-dark-600 mt-1">Nothing to withdraw right now.</p>
      ) : usable.length === 0 ? (
        <p className="text-sm text-dark-600 mt-1">Add a bank account below to withdraw {naira(free)}.</p>
      ) : (
        <form className="flex flex-col sm:flex-row sm:items-end gap-3 mt-3"
          onSubmit={(e) => { e.preventDefault(); request.mutate(); }}>
          <div className="sm:w-72">
            <label className="label" htmlFor="intern-bank">Bank account</label>
            <select id="intern-bank" className="input" value={bank} onChange={(e) => setBank(e.target.value)} required>
              <option value="">Choose account</option>
              {usable.map((a) => <option key={a.id} value={a.id}>{a.bank_name} — {a.account_number}</option>)}
            </select>
          </div>
          <div className="sm:w-44">
            <label className="label" htmlFor="intern-amount">Amount (₦)</label>
            <input id="intern-amount" className="input" type="number" min="1" max={free} step="0.01"
              value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <button className="btn btn-primary" disabled={request.isPending}>
            {request.isPending ? 'Requesting…' : 'Request withdrawal'}
          </button>
        </form>
      )}
      {payouts.length > 0 && (
        <ul className="mt-4 divide-y divide-gray-100 text-sm">
          {payouts.map((p) => (
            <li key={p.id} className="py-2.5 flex justify-between gap-4">
              <span className="tabular-nums">{naira(p.amount)} <span className="text-dark-500">· {new Date(p.created_at).toLocaleDateString('en-GB')}</span></span>
              <span className="capitalize text-dark-600">{p.status}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

const Figure = ({ label, value, hint }) => (
  <div>
    <p className="text-xs text-dark-500">{label}</p>
    <p className="text-lg font-bold text-dark-900 tabular-nums">{value}</p>
    {hint && <p className="text-xs text-dark-500">{hint}</p>}
  </div>
);

const InternDashboard = () => {
  const { isAuthenticated, user } = useAuthStore();
  const { data, isLoading, error } = useQuery({
    queryKey: ['intern-dashboard'],
    queryFn: () => internAPI.dashboard().then((r) => r.data),
    enabled: isAuthenticated,
  });

  useEffect(() => { document.title = 'Referrals | RentStay'; }, []);

  if (!isAuthenticated) return <Navigate to="/login?redirect=/intern/dashboard" replace />;

  if (isLoading || error) {
    return (
      <DashboardShell>
        <div className="min-h-[50vh] flex items-center justify-center text-center">
          {isLoading
            ? <Loader2 className="animate-spin text-primary" aria-label="Loading" />
            : <p className="text-dark-600">{getErrorMessage(error, 'Could not load your referrals')}</p>}
        </div>
      </DashboardShell>
    );
  }

  const { balance } = data;
  const example = Number(data.stays_commission_rate) * 1000;
  const period = data.earning_months
    ? `for ${data.earning_months} months after they sign up`
    : 'for as long as they host on RentStay';

  return (
    <DashboardShell>
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-display font-bold text-dark-900">Hello, {user?.first_name || 'there'}</h1>
          <p className="text-sm text-dark-600 mt-1 max-w-2xl">
            You earn {percent(data.share_rate)} of RentStay's commission on every booking your hosts get, {period}.
            On a ₦100,000 stay that is {naira(example * Number(data.share_rate) / 100)}.
          </p>
          {!data.is_active && (
            <p className="text-sm text-amber-800 bg-amber-50 rounded-xl px-3 py-2 mt-3">
              Your intern account is paused, so new bookings do not earn. You can still withdraw your balance.
            </p>
          )}
        </header>

        <section className="card">
          <p className="text-sm text-dark-500">Available to withdraw</p>
          <p className="text-3xl font-bold text-dark-900 tabular-nums">{naira(balance.available)}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-gray-100">
            <Figure label="Waiting for check-in" value={naira(balance.held)} />
            <Figure label="Withdrawal requested" value={naira(balance.requested)} />
            <Figure label="Withdrawn" value={naira(balance.withdrawn)} />
            <Figure label="Earned in total" value={naira(balance.total_earned)} />
          </div>
          <p className="text-xs text-dark-500 mt-4">{data.hold_policy} A cancelled booking does not pay.</p>
        </section>

        {data.is_active && <ShareCard code={data.code} />}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section className="card">
            <h2 className="font-semibold text-dark-900 mb-2">Your hosts</h2>
            <ReferralList referrals={data.referrals} empty="No hosts yet. Share your link with a hotel or host to get started." />
          </section>
          <section className="card">
            <h2 className="font-semibold text-dark-900 mb-2">Bookings that earned</h2>
            <EarningList earnings={data.earnings} empty="When a guest pays for a booking with one of your hosts, it shows here." />
          </section>
        </div>

        <Withdraw balance={balance} payouts={data.payouts} />
        <BankAccountsManager title="Bank accounts" description="Must be in your own name. Withdrawals to any other name are not paid." />
      </div>
    </DashboardShell>
  );
};

export default InternDashboard;
