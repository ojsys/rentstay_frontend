import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, Loader2, MapPin } from 'lucide-react';
import { staysAPI } from '../../services/api';
import StayCard from '../../components/stays/StayCard';
import StaySearchBar from '../../components/stays/StaySearchBar';
import { usePageTitle } from '../../hooks/usePageTitle';
import { getErrorMessage } from '../../utils/errors';
import NotFound from '../NotFound';

const HotelDetail = () => {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const dates = Object.fromEntries(
    ['check_in', 'check_out', 'guests'].map((k) => [k, searchParams.get(k)]).filter(([, v]) => v));
  const filtered = Object.keys(dates).length > 0;

  const hotel = useQuery({
    queryKey: ['stay-hotel', slug],
    queryFn: () => staysAPI.getHotel(slug).then((r) => r.data),
    retry: (count, error) => error?.response?.status !== 404 && count < 1,
  });
  const rooms = useQuery({
    queryKey: ['stay-hotel-rooms', slug, dates],
    queryFn: () => staysAPI
      .listListings({ hotel: slug, public: 1, sort: 'price_low', page_size: 100, ...dates })
      .then((r) => r.data.results),
  });
  usePageTitle(hotel.data?.page_title);

  if (hotel.isPending) {
    return <div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;
  }
  if (hotel.isError) {
    return hotel.error?.response?.status === 404 ? <NotFound /> : (
      <div className="container-custom py-20 text-center text-dark-600">
        {getErrorMessage(hotel.error, 'We could not load this hotel.')}
      </div>
    );
  }

  const { name, location, description, room_count: total, from_price: from, photos } = hotel.data;
  const search = (values) => {
    const next = {};
    ['check_in', 'check_out', 'guests'].forEach((k) => { if (values[k]) next[k] = values[k]; });
    setSearchParams(next);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="container-custom py-6">
          <Link to="/stays" className="inline-flex items-center gap-1 text-sm text-dark-500 hover:text-dark-800 mb-4">
            <ChevronLeft size={16} /> All stays
          </Link>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-dark-900">{name}</h1>
          {location && (
            <p className="mt-1 flex items-center gap-1.5 text-dark-600"><MapPin size={15} className="text-primary" /> {location}</p>
          )}
          <p className="mt-1 text-dark-600">
            {total} room{total !== 1 ? 's' : ''}, from <span className="font-semibold text-dark-900">₦{Number(from).toLocaleString()}</span> a night
          </p>

          {photos.length > 0 && (
            <div className="mt-5 flex gap-3 overflow-x-auto pb-1">
              {photos.map((src) => (
                <img key={src} src={src} alt="" className="h-44 md:h-56 w-64 md:w-80 flex-shrink-0 object-cover rounded-2xl bg-gray-100" />
              ))}
            </div>
          )}
          {description && <p className="mt-5 max-w-3xl text-dark-700 whitespace-pre-line">{description}</p>}

          <div className="mt-6">
            <StaySearchBar key={Object.values(dates).join('|')} params={searchParams} onSearch={search} showWhere={false} />
          </div>
        </div>
      </div>

      <div className="container-custom py-8">
        {rooms.isPending ? (
          <div className="flex justify-center py-16"><Loader2 className="animate-spin text-primary" /></div>
        ) : rooms.isError ? (
          <div className="text-center py-16 text-dark-600">
            <p>{getErrorMessage(rooms.error, 'We could not load the rooms.')}</p>
            <button type="button" onClick={() => rooms.refetch()} className="btn btn-primary mt-4">Try again</button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4 mb-6">
              <h2 className="text-lg font-semibold text-dark-900">
                {filtered ? `${rooms.data.length} of ${total} rooms available` : 'Choose a room'}
              </h2>
              {filtered && (
                <button type="button" onClick={() => setSearchParams({})} className="text-sm text-dark-500 underline hover:text-dark-800">Show all rooms</button>
              )}
            </div>
            {rooms.data.length === 0 ? (
              <p className="text-center py-12 text-dark-600">No rooms fit those dates and guests. Try different dates.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {rooms.data.map((room) => (
                  <StayCard key={room.id} listing={room} showHotel={false} checkIn={dates.check_in} checkOut={dates.check_out} guests={dates.guests || 1} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default HotelDetail;
