var ROOMS_KEY = 'hotelora_rooms_v1';
var BOOKINGS_KEY = 'hotelora_bookings_v1';

var DEFAULT_ROOMS = [
  {
    id: 'std-01',
    name: 'Standard Room',
    category: 'Standard Room',
    description: 'Comfortable room with modern furnishings, a plush queen bed, and essential amenities.',
    price: 120,
    weekendPrice: 145,
    discountPercentage: 0,
    inventory: 10,
    occupancy: { adults: 2, children: 1, maxGuests: 3 },
    bedType: '1 Queen Bed',
    size: '28 m² / 300 sq ft',
    amenities: ['Free Wi-Fi', 'Air Conditioning', 'Smart TV', 'Rain Shower', 'Coffee Station'],
    balcony: false,
    breakfastIncluded: false,
    cancellationPolicy: 'Free cancellation up to 48 hours before check-in',
    image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'dlx-02',
    name: 'Deluxe Room',
    category: 'Deluxe Room',
    description: 'Spacious Deluxe Room with city skyline views, marble bath, and private balcony.',
    price: 180,
    weekendPrice: 215,
    discountPercentage: 10,
    inventory: 8,
    occupancy: { adults: 2, children: 2, maxGuests: 4 },
    bedType: '1 King Bed or 2 Twin Beds',
    size: '38 m² / 410 sq ft',
    amenities: ['Free Wi-Fi', 'Air Conditioning', 'Private Balcony', 'Ultra HD TV', 'Mini Bar'],
    balcony: true,
    breakfastIncluded: true,
    cancellationPolicy: 'Free cancellation up to 24 hours before check-in',
    image: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'exe-03',
    name: 'Executive Room',
    category: 'Executive Room',
    description: 'Tailored for travelers with Executive Lounge access, terrace, and concierge service.',
    price: 260,
    weekendPrice: 295,
    discountPercentage: 15,
    inventory: 6,
    occupancy: { adults: 3, children: 1, maxGuests: 4 },
    bedType: '1 King Bed + Lounge Sofa',
    size: '48 m² / 515 sq ft',
    amenities: ['Lounge Access', 'Private Balcony', 'Soaking Tub', 'Workstation', 'Free Wi-Fi'],
    balcony: true,
    breakfastIncluded: true,
    cancellationPolicy: 'Free cancellation up to 24 hours before check-in',
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'ps-04',
    name: 'Premium Suite',
    category: 'Premium Suite',
    description: 'Luxury suite with private living parlor, ocean-view windows, and jacuzzi bath.',
    price: 390,
    weekendPrice: 450,
    discountPercentage: 10,
    inventory: 4,
    occupancy: { adults: 4, children: 2, maxGuests: 6 },
    bedType: '1 King Master Suite + Queen Sofa Bed',
    size: '68 m² / 730 sq ft',
    amenities: ['Living Salon', 'Wrap-around Balcony', 'Jacuzzi Bath', 'Gourmet Minibar', 'Butler Service'],
    balcony: true,
    breakfastIncluded: true,
    cancellationPolicy: 'Free cancellation up to 72 hours before check-in',
    image: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'fam-05',
    name: 'Family Suite',
    category: 'Family Suite',
    description: 'Two interconnecting bedrooms, two full bathrooms, and plenty of room for families.',
    price: 330,
    weekendPrice: 380,
    discountPercentage: 5,
    inventory: 5,
    occupancy: { adults: 5, children: 3, maxGuests: 8 },
    bedType: '1 King Bed + 2 Twin Beds + 1 Daybed',
    size: '64 m² / 690 sq ft',
    amenities: ['Two Bedrooms', 'Two Bathrooms', 'Private Balcony', 'Kitchenette', 'Family Wi-Fi'],
    balcony: true,
    breakfastIncluded: true,
    cancellationPolicy: 'Free cancellation up to 48 hours before check-in',
    image: 'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80'
  }
];

function formatDateString(d) {
  var year = d.getFullYear();
  var month = d.getMonth() + 1;
  var day = d.getDate();
  if (month < 10) month = '0' + month;
  if (day < 10) day = '0' + day;
  return year + '-' + month + '-' + day;
}

function getDateStringOffset(days) {
  var d = new Date();
  d.setDate(d.getDate() + days);
  return formatDateString(d);
}

function getDefaultBookings() {
  return [
    {
      bookingId: 'HTL-109482',
      guestName: 'Eleanor Vance',
      email: 'eleanor.vance@example.com',
      phone: '+1 555-0192',
      country: 'United States',
      roomId: 'dlx-02',
      roomName: 'Deluxe Room',
      checkIn: getDateStringOffset(1),
      checkOut: getDateStringOffset(4),
      adults: 2,
      children: 1,
      numberOfRooms: 1,
      specialRequests: ['Late check-out', 'Airport pickup'],
      instructions: 'Please arrange airport pickup around 2 PM.',
      nights: 3,
      subtotal: 540,
      discount: 54,
      extraGuestCharges: 0,
      breakfastCharges: 0,
      taxes: 58.32,
      total: 544.32,
      status: 'Confirmed',
      createdAt: getDateStringOffset(-3)
    },
    {
      bookingId: 'HTL-109483',
      guestName: 'Julian Sterling',
      email: 'j.sterling@financehub.co.uk',
      phone: '+44 20 7946 0912',
      country: 'United Kingdom',
      roomId: 'exe-03',
      roomName: 'Executive Room',
      checkIn: getDateStringOffset(2),
      checkOut: getDateStringOffset(6),
      adults: 2,
      children: 0,
      numberOfRooms: 1,
      specialRequests: ['Early check-in'],
      instructions: 'High floor preferred.',
      nights: 4,
      subtotal: 1040,
      discount: 156,
      extraGuestCharges: 0,
      breakfastCharges: 0,
      taxes: 106.08,
      total: 990.08,
      status: 'Confirmed',
      createdAt: getDateStringOffset(-2)
    },
    {
      bookingId: 'HTL-109480',
      guestName: 'David Zhang',
      email: 'dzhang@techventures.sg',
      phone: '+65 6789 0123',
      country: 'Singapore',
      roomId: 'std-01',
      roomName: 'Standard Room',
      checkIn: getDateStringOffset(-5),
      checkOut: getDateStringOffset(-1),
      adults: 1,
      children: 0,
      numberOfRooms: 1,
      specialRequests: ['Quiet room'],
      instructions: '',
      nights: 4,
      subtotal: 480,
      discount: 0,
      extraGuestCharges: 0,
      breakfastCharges: 100,
      taxes: 69.60,
      total: 649.60,
      status: 'Completed',
      createdAt: getDateStringOffset(-8)
    }
  ];
}

function initStorage() {
  if (!localStorage.getItem(ROOMS_KEY)) {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(DEFAULT_ROOMS));
  }
  if (!localStorage.getItem(BOOKINGS_KEY)) {
    localStorage.setItem(BOOKINGS_KEY, JSON.stringify(getDefaultBookings()));
  }
}

function getRooms() {
  var data = localStorage.getItem(ROOMS_KEY);
  if (data) {
    return JSON.parse(data);
  }
  return DEFAULT_ROOMS;
}

function getRoomById(id) {
  var rooms = getRooms();
  for (var i = 0; i < rooms.length; i++) {
    if (rooms[i].id === id) {
      return rooms[i];
    }
  }
  return null;
}

function getBookings() {
  var data = localStorage.getItem(BOOKINGS_KEY);
  if (data) {
    return JSON.parse(data);
  }
  return [];
}

function getBookingById(id) {
  var bookings = getBookings();
  var target = id.trim().toLowerCase();
  for (var i = 0; i < bookings.length; i++) {
    if (bookings[i].bookingId.toLowerCase() === target) {
      return bookings[i];
    }
  }
  return null;
}

function addBooking(booking) {
  var bookings = getBookings();
  bookings.unshift(booking);
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
  return true;
}

function updateBookingStatus(bookingId, newStatus, reason) {
  var bookings = getBookings();
  for (var i = 0; i < bookings.length; i++) {
    if (bookings[i].bookingId === bookingId) {
      bookings[i].status = newStatus;
      if (reason) {
        bookings[i].cancellationReason = reason;
      }
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
      return true;
    }
  }
  return false;
}

initStorage();
