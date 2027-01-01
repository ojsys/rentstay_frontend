import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Loader2, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { staffInternsAPI } from '../../services/api';
import { getErrorMessage } from '../../utils/errors';
import { naira, percent } from '../../utils/money';
import { EarningList, ReferralList } from '../../components/dashboard/ReferralTables';

const EMPTY = { first_name: '', last_name: '', email: '', phone_number: '', share_rate: '' };

const AddIntern = ({ defaultRate, onDone, onCancel }) => {
  const [form, setForm] = useState(EMPTY);
  const add = useMutation({
    mutationFn: () => staffInternsAPI.add(form),
    onSuccess: (r) => { toast.success(r.data.detail); onDone(r.data.intern); },
    onError: (e) => toast.error(getErrorMessage(e, 'Could not add the intern')),
  });
  const field = (name, label, props = {}) => (
    <div>
      <label className="label" htmlFor={`intern-${name}`}>{label}</label>
      <input id={`intern-${name}`} className="input" value={form[name]}
        onChange={(e) => setForm((f) => ({ ...f, [name]: e.target.value }))} {...props} />
    </div>
  );
  return (
    <form className="card space-y-4" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
      <div>
        <h3 className="font-semibold text-dark-900">Add an intern</h3>
        <p className="text-sm text-dark-600 mt-1">
          They get an email with their code and a link to set a password. If the email already has a RentStay
          account, that account becomes an intern and keeps its details.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {field('first_name', 'First name', { required: true })}
        {field('last_name', 'Last name', { required: true })}
        {field('email', 'Email', { type: 'email', required: true })}
        {field('phone_number', 'Phone (optional)', { type: 'tel', maxLength: 15 })}
        {field('share_rate', 'Share of commission % (optional)', {
          type: 'number', min: 0, max: 100, step: '0.01', placeholder: `Standard: ${Number(defaultRate)}`,
        })}
      </div>
      <p className="text-xs text-dark-500">Use their legal name. Withdrawals are checked against the name on their bank account.</p>
      <div className="flex gap-2">
        <button className="btn btn-primary" disabled={add.isPending}>{add.isPending ? 'Adding…' : 'Add intern'}</button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};

const InternDetail = ({ id, canManage, onBack }) => {
  const queryClient = useQueryClient();
  const [rate, setRate] = useState(null);
  const [email, setEmail] = useState('');
  const [removing, setRemoving] = useState(null);
  const { data: intern, error } = useQuery({
    queryKey: ['staff-intern', id],
    queryFn: () => staffInternsAPI.get(id).then((r) => r.data),
  });
  const act = useMutation({
    mutationFn: (payload) => staffInternsAPI.act(id, payload),
    onSuccess: (r) => {
      toast.success(r.data.detail);
      queryClient.setQueryData(['staff-intern', id], r.data.intern);
      queryClient.invalidateQueries({ queryKey: ['staff-interns'] });
      setEmail('');
      setRate(null);
      setRemoving(null);
    },
    onError: (e) => toast.error(getErrorMessage(e, 'Could not save that')),
  });

  const back = (
    <button type="button" onClick={onBack} className="text-sm font-medium text-dark-600 hover:text-dark-900 inline-flex items-center gap-1.5">
      <ArrowLeft size={15} /> All interns
    </button>
  );
  if (!intern) {
    return (
      <div className="space-y-4">
        {back}
        {error ? <p className="text-dark-600">{getErrorMessage(error, 'Could not load this intern')}</p>
          : <Loader2 className="animate-spin text-primary" aria-label="Loading" />}
      </div>
    );
  }

  const { balance } = intern;
  const shownRate = rate ?? (intern.has_own_rate ? String(Number(intern.share_rate)) : '');
  return (
    <div className="space-y-5">
      {back}
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-dark-900">{intern.name}</h2>
            <p className="text-sm text-dark-600">{intern.email}{intern.phone && ` · ${intern.phone}`}</p>
            <p className="text-sm text-dark-600 mt-1">Code <strong className="tracking-wider select-all">{intern.code}</strong> · {percent(intern.share_rate)} of commission</p>
            {!intern.has_signed_in && <p className="text-xs text-amber-700 mt-1">Has not signed in yet.</p>}
          </div>
          {canManage && (
            <button type="button" className="btn btn-secondary btn-sm" disabled={act.isPending}
              onClick={() => act.mutate({ action: 'set_active', is_active: !intern.is_active })}>
              {intern.is_active ? 'Pause earning' : 'Resume earning'}
            </button>
          )}
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-5 pt-5 border-t border-gray-100">
          {[['Earned', balance.total_earned], ['Available', balance.available], ['Waiting for check-in', balance.held],
            ['Requested', balance.requested], ['Withdrawn', balance.withdrawn]].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-dark-500">{label}</dt>
              <dd className="font-bold text-dark-900 tabular-nums">{naira(value)}</dd>
            </div>
          ))}
        </dl>
      </div>

      {canManage && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form className="card" onSubmit={(e) => { e.preventDefault(); act.mutate({ action: 'assign_host', email }); }}>
            <label className="label" htmlFor="assign-host">Credit an existing host</label>
            <div className="flex gap-2">
              <input id="assign-host" className="input" type="email" value={email} required placeholder="host@example.com"
                onChange={(e) => setEmail(e.target.value)} />
              <button className="btn btn-primary" disabled={act.isPending}>Credit</button>
            </div>
            <p className="text-xs text-dark-500 mt-2">For hosts this intern brought in without a code. Counts from today; earlier bookings do not pay.</p>
          </form>
          <form className="card" onSubmit={(e) => { e.preventDefault(); act.mutate({ action: 'set_rate', share_rate: shownRate }); }}>
            <label className="label" htmlFor="own-rate">Own share of commission (%)</label>
            <div className="flex gap-2">
              <input id="own-rate" className="input" type="number" min="0" max="100" step="0.01" value={shownRate}
                placeholder="Standard rate" onChange={(e) => setRate(e.target.value)} />
              <button className="btn btn-primary" disabled={act.isPending}>Save</button>
            </div>
            <p className="text-xs text-dark-500 mt-2">Leave empty for the standard rate. Applies to new bookings only.</p>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <section className="card">
          <h3 className="font-semibold text-dark-900 mb-2">Hosts</h3>
          {removing && (
            <div className="bg-red-50 rounded-xl p-3 text-sm text-red-900 mb-2">
              <p>Stop crediting {removing.host_name} to {intern.name}? New bookings will not earn. Money already earned is kept.</p>
              <div className="flex gap-2 mt-2">
                <button type="button" className="btn btn-sm bg-red-600 text-white hover:bg-red-700" disabled={act.isPending}
                  onClick={() => act.mutate({ action: 'remove_host', referral_id: removing.id })}>Remove host</button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRemoving(null)}>Cancel</button>
              </div>
            </div>
          )}
          <ReferralList referrals={intern.referral_list} empty="No hosts yet." onRemove={canManage ? setRemoving : undefined} />
        </section>
        <section className="card">
          <h3 className="font-semibold text-dark-900 mb-2">Bookings that earned</h3>
          <EarningList earnings={intern.earnings} empty="No bookings yet." />
        </section>
      </div>
    </div>
  );
};

const StaffInterns = () => {
  const queryClient = useQueryClient();
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const { data, error } = useQuery({
    queryKey: ['staff-interns'],
    queryFn: () => staffInternsAPI.list().then((r) => r.data),
  });

  if (error) return <p className="text-dark-600">{getErrorMessage(error, 'Could not load interns')}</p>;
  if (!data) return <Loader2 className="animate-spin text-primary" aria-label="Loading" />;
  if (openId) return <InternDetail key={openId} id={openId} canManage={data.can_manage} onBack={() => setOpenId(null)} />;

  const { summary } = data;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-dark-900">Interns</h2>
          <p className="text-sm text-dark-600 mt-1 max-w-2xl">
            Interns earn {percent(data.default_share_rate)} of our commission on bookings from hosts they bring in
            {data.earning_months ? `, for ${data.earning_months} months per host` : ''}. Change this in Site Settings.
          </p>
        </div>
        {data.can_manage && !adding && (
          <button type="button" className="btn btn-primary inline-flex items-center gap-2" onClick={() => setAdding(true)}>
            <UserPlus size={16} /> Add intern
          </button>
        )}
      </div>

      {adding && (
        <AddIntern defaultRate={data.default_share_rate} onCancel={() => setAdding(false)}
          onDone={(intern) => {
            setAdding(false);
            queryClient.invalidateQueries({ queryKey: ['staff-interns'] });
            queryClient.setQueryData(['staff-intern', intern.id], intern);
            setOpenId(intern.id);
          }} />
      )}

      <p className="text-sm text-dark-700">
        <strong>{summary.active}</strong> active · <strong>{summary.hosts}</strong> host{summary.hosts === 1 ? '' : 's'} brought in ·{' '}
        <strong>{naira(summary.earned)}</strong> earned, of which {naira(summary.on_free_bookings)} was on hosts' commission-free bookings
      </p>

      {data.interns.length === 0 ? (
        <p className="text-sm text-dark-500 bg-white rounded-2xl border border-dashed border-gray-200 p-8 text-center">
          No interns yet.{data.can_manage && ' Add one to give them a referral code.'}
        </p>
      ) : (
        <ul className="card divide-y divide-gray-100 !py-1">
          {data.interns.map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => setOpenId(i.id)} className="w-full text-left py-3.5 flex items-center justify-between gap-4 group">
                <span className="min-w-0">
                  <span className="block font-semibold text-dark-900 group-hover:underline truncate">{i.name}</span>
                  <span className="block text-xs text-dark-500 truncate">
                    {i.code} · {percent(i.share_rate)}{!i.is_active && ' · Paused'}{!i.has_signed_in && ' · Not signed in yet'}
                  </span>
                </span>
                <span className="text-right flex-shrink-0">
                  <span className="block font-bold text-dark-900 tabular-nums">{naira(i.earned)}</span>
                  <span className="block text-xs text-dark-500">{i.referrals} host{i.referrals === 1 ? '' : 's'}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default StaffInterns;
