function isWeekend(dateStr) {
  var d = new Date(dateStr + 'T00:00:00');
  var day = d.getDay();
  return day === 5 || day === 6;
}

function calculatePriceBreakdown(roomId, checkIn, checkOut, numberOfRooms, adults, children, wantsBreakfast) {
  var room = getRoomById(roomId);
  if (!room) room = getRooms()[0];

  var numRooms = parseInt(numberOfRooms, 10) || 1;
  var numAdults = parseInt(adults, 10) || 1;
  var numChildren = parseInt(children, 10) || 0;
  var totalGuests = numAdults + numChildren;

  var current = new Date(checkIn + 'T00:00:00');
  var end = new Date(checkOut + 'T00:00:00');
  var nights = 0;
  var oneRoomTotal = 0;

  while (current < end) {
    var dateStr = formatDateString(current);
    if (isWeekend(dateStr)) {
      oneRoomTotal += room.weekendPrice;
    } else {
      oneRoomTotal += room.price;
    }
    nights++;
    current.setDate(current.getDate() + 1);
  }

  if (nights < 1) {
    nights = 1;
    oneRoomTotal = room.price;
  }

  var roomSubtotal = oneRoomTotal * numRooms;
  var discountPercentage = room.discountPercentage || 0;
  var discountAmount = (roomSubtotal * discountPercentage) / 100;

  var includedAdults = room.occupancy.adults * numRooms;
  var extraGuestsCount = totalGuests - includedAdults;
  if (extraGuestsCount < 0) extraGuestsCount = 0;
  var extraGuestRate = 35;
  var extraGuestCharges = extraGuestsCount * extraGuestRate * nights;

  var breakfastPerPerson = 25;
  var breakfastCharges = 0;
  if (!room.breakfastIncluded && wantsBreakfast) {
    breakfastCharges = totalGuests * breakfastPerPerson * nights;
  }

  var taxRate = 12;
  var taxableAmount = roomSubtotal - discountAmount + extraGuestCharges + breakfastCharges;
  var taxAmount = (taxableAmount * taxRate) / 100;
  var finalTotal = taxableAmount + taxAmount;

  return {
    nights: nights,
    numberOfRooms: numRooms,
    totalGuests: totalGuests,
    roomSubtotal: roomSubtotal,
    discountPercentage: discountPercentage,
    discountAmount: discountAmount,
    extraGuestsCount: extraGuestsCount,
    extraGuestRate: extraGuestRate,
    extraGuestCharges: extraGuestCharges,
    breakfastPerPerson: breakfastPerPerson,
    breakfastCharges: breakfastCharges,
    taxRate: taxRate,
    taxAmount: taxAmount,
    finalTotal: finalTotal
  };
}
