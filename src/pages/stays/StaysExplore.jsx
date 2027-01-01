import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, Zap, Loader2, X } from 'lucide-react';
import { staysAPI } from '../../services/api';
import StayCard from '../../components/stays/StayCard';
import StaySearchBar from '../../components/stays/StaySearchBar';
import { AMENITY_OPTIONS } from '../../utils/stayOptions';
import { getErrorMessage } from '../../utils/errors';

const SPACE_TYPES = [
  ['', 'Any'], ['entire', 'Entire place'], ['private_room', 'Private room'], ['shared_room', 'Shared room'],
];

// Every filter lives in the URL, so a filtered page can be shared, bookmarked
// and stepped through with the back button.
const FILTERS = [
  'state', 'place_type', 'type', 'city', 'check_in', 'check_out', 'guests',
  'min_rate', 'max_rate', 'beds', 'instant', 'amenities',
];
const PANEL_FILTERS = ['type', 'min_rate', 'max_rate', 'beds', 'amenities'];

const Pill = ({ active, onClick, children }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${active ? 'bg-dark-900 text-white border-dark-900' : 'bg-white text-dark-700 border-gray-200 hover:border-dark-400'}`}
  >
    {children}
  </button>
);

const Count = ({ children }) => <span className="text-xs opacity-60">{children}</span>;

const FilterPanel = ({ params, onApply }) => {
  const [form, setForm] = useState(() =>
    Object.fromEntries(PANEL_FILTERS.map((k) => [k, params.get(k) || ''])));
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const chosen = form.amenities ? form.amenities.split(',') : [];
  const toggle = (a) =>
    set('amenities', (chosen.includes(a) ? chosen.filter((x) => x !== a) : [...chosen, a]).join(','));

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onApply(form); }}
      className="mt-3 bg-gray-50 rounded-xl border border-gray-200 p-4 space-y-4"
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label htmlFor="f-min" className="label">Min price (₦)</label>
          <input id="f-min" type="number" min="0" placeholder="Any" value={form.min_rate} onChange={(e) => set('min_rate', e.target.value)} className="input w-full" />
        </div>
        <div>
          <label htmlFor="f-max" className="label">Max price (₦)</label>
          <input id="f-max" type="number" min="0" placeholder="Any" value={form.max_rate} onChange={(e) => set('max_rate', e.target.value)} className="input w-full" />
        </div>
        <div>
          <label htmlFor="f-type" className="label">Space</label>
          <select id="f-type" value={form.type} onChange={(e) => set('type', e.target.value)} className="input w-full">
            {SPACE_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-beds" className="label">Beds</label>
          <select id="f-beds" value={form.beds} onChange={(e) => set('beds', e.target.value)} className="input w-full">
            <option value="">Any</option>
            {[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} or more</option>)}
          </select>
        </div>
      </div>
      <div>
        <p className="label">Must have</p>
        <div className="flex flex-wrap gap-2">
          {AMENITY_OPTIONS.map((a) => (
            <Pill key={a} active={chosen.includes(a)} onClick={() => toggle(a)}>{a}</Pill>
          ))}
        </div>
      </div>
      <button type="submit" className="btn btn-primary">Show stays</button>
    </form>
  );
};

const StaysExplore = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);

  const filters = Object.fromEntries(
    FILTERS.map((k) => [k, searchParams.get(k)]).filter(([, v]) => v));
  const sort = searchParams.get('sort') || 'mixed';

  const update = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setSearchParams(next);
  };

  const stays = useInfiniteQuery({
    queryKey: ['stays-explore', filters, sort],
    queryFn: ({ pageParam }) => staysAPI
      .listListings({ ...filters, sort, page: pageParam, page_size: 24, public: 1 })
      .then((r) => r.data),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
  });
  const { data: facets } = useQuery({
    queryKey: ['stays-facets', filters],
    queryFn: () => staysAPI.facets(filters).then((r) => r.data),
    placeholderData: keepPreviousData,
  });

  const items = stays.data?.pages.flatMap((p) => p.results) || [];
  const total = stays.data?.pages[0]?.count || 0;
  const activeCount = Object.keys(filters).length;
  const panelCount = PANEL_FILTERS.filter((k) => filters[k]).length;

  // A chosen filter stays visible even when it now matches nothing, or there
  // would be no way to see why the page is empty.
  const states = facets?.states || [];
  const chosenState = filters.state;
  const stateShown = states.some((s) => s.name.toLowerCase() === chosenState?.toLowerCase());
  const placeTypes = facets?.place_types || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="container-custom py-4">
          {/* Remounted when the URL changes, so Back and Clear update the boxes. */}
          <StaySearchBar key={['city', 'check_in', 'check_out', 'guests'].map((k) => filters[k] || '').join('|')} params={searchParams} onSearch={update} />

          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="State">
              <Pill active={!chosenState} onClick={() => update({ state: '' })}>
                All states <Count>{facets?.states_total}</Count>
              </Pill>
              {chosenState && facets && !stateShown && (
                <Pill active onClick={() => update({ state: '' })}>{chosenState} <Count>0</Count></Pill>
              )}
              {states.map((s) => (
                <Pill key={s.name} active={s.name.toLowerCase() === chosenState?.toLowerCase()} onClick={() => update({ state: s.name })}>
                  {s.name} <Count>{s.count}</Count>
                </Pill>
              ))}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Type of place">
              <Pill active={!filters.place_type} onClick={() => update({ place_type: '' })}>
                All types <Count>{facets?.types_total}</Count>
              </Pill>
              {placeTypes.map((t) => (
                <Pill key={t.value} active={filters.place_type === t.value} onClick={() => update({ place_type: t.value })}>
                  {t.label} <Count>{t.count}</Count>
                </Pill>
              ))}
              <span className="h-5 w-px bg-gray-200 flex-shrink-0" />
              <Pill active={Boolean(filters.instant)} onClick={() => update({ instant: filters.instant ? '' : '1' })}>
                <Zap size={13} /> Instant book
              </Pill>
              <Pill active={showFilters || panelCount > 0} onClick={() => setShowFilters((v) => !v)}>
                <SlidersHorizontal size={13} /> Filters{panelCount > 0 && ` (${panelCount})`}
              </Pill>
              {activeCount > 0 && (
                <button type="button" onClick={() => setSearchParams({})} className="flex-shrink-0 flex items-center gap-1 text-sm text-dark-500 hover:text-dark-800 underline ml-1">
                  <X size={13} /> Clear all
                </button>
              )}
            </div>
          </div>

          {showFilters && (
            <FilterPanel
              key={PANEL_FILTERS.map((k) => filters[k] || '').join('|')}
              params={searchParams}
              onApply={(f) => { update(f); setShowFilters(false); }}
            />
          )}
        </div>
      </div>

      <div className="container-custom py-8">
        {stays.isPending ? (
          <div className="flex items-center justify-center py-20 text-dark-500">
            <Loader2 className="animate-spin mr-2" size={20} /> Loading stays…
          </div>
        ) : stays.isError && !items.length ? (
          <div className="text-center py-20">
            <p className="text-xl font-semibold text-dark-900 mb-2">We could not load the stays</p>
            <p className="text-dark-500">{getErrorMessage(stays.error, 'Please try again.')}</p>
            <button type="button" onClick={() => stays.refetch()} className="btn btn-primary mt-4">Try again</button>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-xl font-semibold text-dark-900 mb-2">No stays match</p>
            <p className="text-dark-500">Try different dates or remove a filter.</p>
            {activeCount > 0 && <button type="button" onClick={() => setSearchParams({})} className="btn btn-primary mt-4">See all stays</button>}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-4 mb-6">
              <h1 className="text-lg font-semibold text-dark-900">
                {total} place{total !== 1 ? 's' : ''} to stay{chosenState ? ` in ${chosenState}` : ''}
              </h1>
              <select aria-label="Sort stays" value={sort} onChange={(e) => update({ sort: e.target.value === 'mixed' ? '' : e.target.value })} className="input w-auto text-sm">
                <option value="mixed">A mix of everything</option>
                <option value="newest">Newest first</option>
                <option value="price_low">Price: low to high</option>
                <option value="price_high">Price: high to low</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {items.map((listing) => (
                <StayCard key={listing.id} listing={listing} checkIn={filters.check_in} checkOut={filters.check_out} guests={filters.guests || 1} />
              ))}
            </div>
            {stays.hasNextPage && (
              <div className="text-center mt-10">
                <button type="button" onClick={() => stays.fetchNextPage()} disabled={stays.isFetchingNextPage} className="btn btn-primary">
                  {stays.isFetchingNextPage ? 'Loading…' : `Show more (${total - items.length} left)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default StaysExplore;
