import { useState } from 'react';
import { Search, MapPin, Calendar, Users } from 'lucide-react';
import { addDays, todayISO } from '../../utils/dates';

/** Where, dates and guests. Remount (via key) when the URL changes. */
const StaySearchBar = ({ params, onSearch, showWhere = true }) => {
  const [where, setWhere] = useState(params.get('city') || '');
  const [checkIn, setCheckIn] = useState(params.get('check_in') || '');
  const [checkOut, setCheckOut] = useState(params.get('check_out') || '');
  const [guests, setGuests] = useState(Math.max(1, Number(params.get('guests')) || 1));

  const changeCheckIn = (value) => {
    setCheckIn(value);
    // Dates only filter as a pair, so keep the pair valid.
    if (value && (!checkOut || checkOut <= value)) setCheckOut(addDays(value, 1));
  };

  const submit = (e) => {
    e.preventDefault();
    const start = checkIn || (checkOut ? addDays(checkOut, -1) : '');
    onSearch({ city: where.trim(), check_in: start, check_out: checkOut, guests: guests > 1 ? guests : '' });
  };

  const field = 'flex items-center gap-2 px-4 py-3 border-b md:border-b-0 md:border-r border-gray-100';
  const label = 'block text-[10px] font-bold text-dark-500 uppercase tracking-wider';
  const step = 'w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center text-dark-600 hover:border-dark-400 text-sm font-bold';

  return (
    <form onSubmit={submit} className={`${showWhere ? '' : 'md:w-fit '}flex flex-col md:flex-row md:items-center bg-white rounded-2xl border border-gray-200 shadow-soft overflow-hidden`}>
      {showWhere && (
        <div className={`flex-1 ${field}`}>
          <MapPin size={16} className="text-primary flex-shrink-0" />
          <div className="flex-1">
            <label htmlFor="stay-where" className={label}>Where</label>
            <input id="stay-where" type="text" placeholder="City, area or hotel name" value={where} onChange={(e) => setWhere(e.target.value)}
              className="w-full outline-none text-dark-800 text-sm bg-transparent placeholder-dark-400" />
          </div>
        </div>
      )}
      <div className={field}>
        <Calendar size={16} className="text-dark-400 flex-shrink-0" />
        <div>
          <label htmlFor="stay-in" className={label}>Check in</label>
          <input id="stay-in" type="date" value={checkIn} min={todayISO()} onChange={(e) => changeCheckIn(e.target.value)}
            className="outline-none text-dark-800 text-sm bg-transparent cursor-pointer" />
        </div>
      </div>
      <div className={field}>
        <Calendar size={16} className="text-dark-400 flex-shrink-0" />
        <div>
          <label htmlFor="stay-out" className={label}>Check out</label>
          <input id="stay-out" type="date" value={checkOut} min={addDays(checkIn || todayISO(), 1)} onChange={(e) => setCheckOut(e.target.value)}
            className="outline-none text-dark-800 text-sm bg-transparent cursor-pointer" />
        </div>
      </div>
      <div className={field}>
        <Users size={16} className="text-dark-400 flex-shrink-0" />
        <div>
          <span className={label}>Guests</span>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Fewer guests" onClick={() => setGuests((g) => Math.max(1, g - 1))} className={step}>−</button>
            <span className="text-sm font-medium text-dark-800 w-4 text-center">{guests}</span>
            <button type="button" aria-label="More guests" onClick={() => setGuests((g) => Math.min(30, g + 1))} className={step}>+</button>
          </div>
        </div>
      </div>
      <div className="px-3 py-2">
        <button type="submit" className="bg-primary hover:bg-primary-600 text-white rounded-xl px-5 py-3 flex items-center gap-2 font-semibold text-sm transition-all hover:shadow-md w-full md:w-auto justify-center">
          <Search size={16} /> Search
        </button>
      </div>
    </form>
  );
};

export default StaySearchBar;
