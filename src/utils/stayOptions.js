/** Choices shared by the host forms and the browse page. */

// Values must match Listing.PLACE_TYPES in backend/stays/models.py.
export const PLACE_TYPES = [
  { value: 'hotel', label: 'Hotel' },
  { value: 'guest_house', label: 'Guest house' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'house', label: 'House / villa' },
  { value: 'hostel', label: 'Hostel' },
];

export const placeTypeLabel = (value) =>
  PLACE_TYPES.find((t) => t.value === value)?.label || '';

export const AMENITY_OPTIONS = [
  'WiFi', 'Air conditioning', 'Kitchen', 'Hot water', 'TV',
  'Generator/backup power', 'Parking', 'Security', 'Washing machine',
  'Swimming pool', 'Gym', 'Breakfast included', 'Pet friendly', 'Elevator',
];
