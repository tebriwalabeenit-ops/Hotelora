/**
 * HOTELORA - Pricing Calculation Functions
 * Computes nightly rates, discounts, extra guest charges, breakfast, and taxes.
 */

// Check if a date string falls on Friday (5) or Saturday (6)
function isWeekend(dateStr) {
  let d = new Date(dateStr + 'T00:00:00');
  let day = d.getDay();
  return day === 5 || day === 6;
}

// Get an array of YYYY-MM-DD strings for each night of a stay
function getNightsList(checkInStr, checkOutStr) {
  let dates = [];
  let current = new Date(checkInStr + 'T00:00:00');
  let end = new Date(checkOutStr + 'T00:00:00');

  while (current < end) {
    dates.push(formatDateString(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

// Calculate full price breakdown for a booking
function calculatePriceBreakdown(roomId, checkIn, checkOut, numberOfRooms, adults, children, wantsBreakfast) {
  let room = getRoomById(roomId);
  if (!room) {
    room = getRooms()[0];
  }
  let pricingConfig = getPricingConfig();

  let nightsList = getNightsList(checkIn, checkOut);
  let nights = nightsList.length;
  if (nights < 1) {
    nights = 1;
  }

  let numRooms = parseInt(numberOfRooms, 10) || 1;
  if (numRooms < 1) numRooms = 1;

  let numAdults = parseInt(adults, 10) || 1;
  if (numAdults < 1) numAdults = 1;

  let numChildren = parseInt(children, 10) || 0;
  if (numChildren < 0) numChildren = 0;

  let totalGuests = numAdults + numChildren;

  // Add up nightly rate for 1 room
  let totalRoomCostPerUnit = 0;
  let nightlyRates = [];

  for (let i = 0; i < nightsList.length; i++) {
    let dateStr = nightsList[i];
    let weekend = isWeekend(dateStr);
    let rate = room.price || 120;
    if (weekend) {
      rate = room.weekendPrice || room.price * 1.2;
    }
    totalRoomCostPerUnit += rate;
    nightlyRates.push({
      date: dateStr,
      isWeekend: weekend,
      rate: rate
    });
  }

  let roomSubtotal = totalRoomCostPerUnit * numRooms;

  // Promotional discount
  let discountPercentage = room.discountPercentage || 0;
  let discountAmount = (roomSubtotal * discountPercentage) / 100;

  // Extra guest charges
  let baseAdults = 2;
  if (room.occupancy && room.occupancy.adults) {
    baseAdults = room.occupancy.adults;
  }
  let baseIncludedGuests = baseAdults * numRooms;
  let extraGuestsCount = totalGuests - baseIncludedGuests;
  if (extraGuestsCount < 0) {
    extraGuestsCount = 0;
  }
  let extraGuestRate = pricingConfig.extraGuestCharge || 35;
  let extraGuestCharges = extraGuestsCount * extraGuestRate * nights;

  // Breakfast charges
  let breakfastCharges = 0;
  let breakfastIncluded = Boolean(room.breakfastIncluded);
  let breakfastPerPerson = pricingConfig.breakfastCharge || 25;

  if (!breakfastIncluded && wantsBreakfast) {
    breakfastCharges = totalGuests * breakfastPerPerson * nights;
  }

  // Taxes and final total
  let taxableAmount = roomSubtotal - discountAmount + extraGuestCharges + breakfastCharges;
  let taxRate = pricingConfig.taxRate || 12;
  let taxAmount = (taxableAmount * taxRate) / 100;
  let finalTotal = taxableAmount + taxAmount;

  return {
    roomId: room.id,
    roomName: room.name,
    category: room.category,
    nights: nights,
    numberOfRooms: numRooms,
    totalGuests: totalGuests,
    adults: numAdults,
    children: numChildren,
    nightlyRates: nightlyRates,
    avgNightlyRate: nights > 0 ? (totalRoomCostPerUnit / nights) : room.price,
    roomSubtotal: roomSubtotal,
    discountPercentage: discountPercentage,
    discountAmount: discountAmount,
    extraGuestsCount: extraGuestsCount,
    extraGuestRate: extraGuestRate,
    extraGuestCharges: extraGuestCharges,
    breakfastIncluded: breakfastIncluded,
    wantsBreakfast: Boolean(wantsBreakfast),
    breakfastPerPerson: breakfastPerPerson,
    breakfastCharges: breakfastCharges,
    taxRate: taxRate,
    taxAmount: taxAmount,
    finalTotal: finalTotal,
    currencySymbol: pricingConfig.currencySymbol || '$'
  };
}
