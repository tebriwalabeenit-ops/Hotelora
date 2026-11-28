/**
 * HOTELORA - Room Availability and Calendar Functions
 * Checks date overlaps and builds the monthly availability calendar.
 */

// Check if two date ranges overlap: requestedCheckIn < existingCheckOut && requestedCheckOut > existingCheckIn
function isDateOverlapping(reqCheckIn, reqCheckOut, existCheckIn, existCheckOut) {
  let rIn = new Date(reqCheckIn + 'T00:00:00');
  let rOut = new Date(reqCheckOut + 'T00:00:00');
  let eIn = new Date(existCheckIn + 'T00:00:00');
  let eOut = new Date(existCheckOut + 'T00:00:00');

  return rIn < eOut && rOut > eIn;
}

// Count how many rooms of a category are booked on a single night
function getBookedRoomsCountOnDate(roomId, dateStr) {
  let nextDay = new Date(dateStr + 'T00:00:00');
  nextDay.setDate(nextDay.getDate() + 1);
  let nextDayStr = formatDateString(nextDay);

  let bookings = getBookings();
  let bookedCount = 0;

  for (let i = 0; i < bookings.length; i++) {
    let b = bookings[i];
    if (b.status !== 'Confirmed' && b.status !== 'Pending') {
      continue;
    }
    if (roomId && b.roomId !== roomId) {
      continue;
    }
    if (isDateOverlapping(dateStr, nextDayStr, b.checkIn, b.checkOut)) {
      bookedCount += (parseInt(b.numberOfRooms, 10) || 1);
    }
  }

  return bookedCount;
}

// Check if requested number of rooms is available across all nights of a stay
function checkRangeAvailability(roomId, checkIn, checkOut, requestedRooms) {
  let room = getRoomById(roomId);
  if (!room) {
    return { available: false, message: 'Room not found' };
  }

  let totalInventory = parseInt(room.inventory, 10) || 1;
  let reqRooms = parseInt(requestedRooms, 10) || 1;

  let current = new Date(checkIn + 'T00:00:00');
  let end = new Date(checkOut + 'T00:00:00');
  let maxBookedOnAnyNight = 0;

  while (current < end) {
    let dateStr = formatDateString(current);
    let booked = getBookedRoomsCountOnDate(roomId, dateStr);

    if (booked > maxBookedOnAnyNight) {
      maxBookedOnAnyNight = booked;
    }

    let availableOnNight = totalInventory - booked;
    if (availableOnNight < reqRooms) {
      let left = Math.max(0, availableOnNight);
      return {
        available: false,
        maxBooked: maxBookedOnAnyNight,
        remainingRooms: Math.max(0, totalInventory - maxBookedOnAnyNight),
        totalInventory: totalInventory,
        conflictDate: dateStr,
        message: 'Only ' + left + ' room(s) available on ' + formatDisplayDate(dateStr) + '.'
      };
    }

    current.setDate(current.getDate() + 1);
  }

  let minRemaining = totalInventory - maxBookedOnAnyNight;
  return {
    available: true,
    maxBooked: maxBookedOnAnyNight,
    remainingRooms: minRemaining,
    totalInventory: totalInventory,
    availabilityPercentage: Math.round((minRemaining / totalInventory) * 100),
    message: minRemaining + ' of ' + totalInventory + ' rooms available for the selected dates.'
  };
}

// Get availability stats for one day (either for one room or all rooms)
function getDayAvailability(roomId, dateStr) {
  let room = getRoomById(roomId);

  if (!room) {
    let allRooms = getRooms();
    let totalInv = 0;
    let totalBooked = 0;

    for (let i = 0; i < allRooms.length; i++) {
      totalInv += (parseInt(allRooms[i].inventory, 10) || 1);
      totalBooked += getBookedRoomsCountOnDate(allRooms[i].id, dateStr);
    }

    let available = Math.max(0, totalInv - totalBooked);
    let ratio = totalInv > 0 ? (available / totalInv) : 0;
    let status = 'available';
    if (available === 0) {
      status = 'full';
    } else if (ratio <= 0.5) {
      status = 'limited';
    }

    return {
      totalRooms: totalInv,
      bookedRooms: totalBooked,
      availableRooms: available,
      percentage: Math.round(ratio * 100),
      status: status
    };
  }

  let totalInventory = parseInt(room.inventory, 10) || 1;
  let booked = getBookedRoomsCountOnDate(roomId, dateStr);
  let available = Math.max(0, totalInventory - booked);
  let ratio = totalInventory > 0 ? (available / totalInventory) : 0;

  let status = 'available';
  if (available === 0) {
    status = 'full';
  } else if (ratio <= 0.5) {
    status = 'limited';
  }

  return {
    totalRooms: totalInventory,
    bookedRooms: booked,
    availableRooms: available,
    percentage: Math.round(ratio * 100),
    status: status
  };
}

// Render the monthly availability calendar inside targetElement
function renderAvailabilityCalendar(targetElement, roomId, selectedCheckIn, selectedCheckOut, interactive, onDateSelect) {
  if (!targetElement) {
    return;
  }

  let currentYear = new Date().getFullYear();
  let currentMonth = new Date().getMonth();
  let currentRoomId = roomId || '';
  let tempCheckIn = selectedCheckIn || null;
  let tempCheckOut = selectedCheckOut || null;

  let monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  let today = new Date();
  today.setHours(0, 0, 0, 0);

  function updateCalendarView() {
    let firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
    let daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    let rooms = getRooms();

    // Build room dropdown options
    let roomOptions = '<option value="">All Room Categories</option>';
    for (let i = 0; i < rooms.length; i++) {
      let r = rooms[i];
      let selectedAttr = (r.id === currentRoomId) ? ' selected' : '';
      roomOptions += '<option value="' + r.id + '"' + selectedAttr + '>' + escapeHtml(r.name) + ' (' + r.inventory + ' rooms)</option>';
    }

    let html = '<div class="calendar-wrapper">';
    html += '<div class="calendar-top-bar">';
    html += '  <div class="calendar-title-group">';
    html += '    <h3 class="calendar-month-title">' + monthNames[currentMonth] + ' ' + currentYear + '</h3>';
    html += '    <div class="calendar-room-filter">';
    html += '      <label for="cal-room-select" class="sr-only">Filter Room:</label>';
    html += '      <select id="cal-room-select" class="form-select calendar-select">' + roomOptions + '</select>';
    html += '    </div>';
    html += '  </div>';
    html += '  <div class="calendar-nav-buttons">';
    html += '    <button type="button" class="btn-cal-nav prev-month" aria-label="Previous Month">&#10094;</button>';
    html += '    <button type="button" class="btn-cal-nav today-btn">Today</button>';
    html += '    <button type="button" class="btn-cal-nav next-month" aria-label="Next Month">&#10095;</button>';
    html += '  </div>';
    html += '</div>';

    html += '<div class="calendar-legend">';
    html += '  <span class="legend-item"><span class="legend-dot dot-available"></span> Available (&gt;50%)</span>';
    html += '  <span class="legend-item"><span class="legend-dot dot-limited"></span> Limited (1-50%)</span>';
    html += '  <span class="legend-item"><span class="legend-dot dot-full"></span> Fully Booked</span>';
    html += '</div>';

    html += '<div class="calendar-grid">';
    html += '  <div class="cal-day-header">Sun</div>';
    html += '  <div class="cal-day-header">Mon</div>';
    html += '  <div class="cal-day-header">Tue</div>';
    html += '  <div class="cal-day-header">Wed</div>';
    html += '  <div class="cal-day-header">Thu</div>';
    html += '  <div class="cal-day-header">Fri</div>';
    html += '  <div class="cal-day-header">Sat</div>';

    for (let i = 0; i < firstDayOfMonth; i++) {
      html += '<div class="cal-day-cell cal-empty"></div>';
    }

    for (let day = 1; day <= daysInMonth; day++) {
      let cellDate = new Date(currentYear, currentMonth, day);
      cellDate.setHours(0, 0, 0, 0);
      let dateStr = formatDateString(cellDate);

      let isPast = cellDate < today;
      let isToday = cellDate.getTime() === today.getTime();
      let availability = getDayAvailability(currentRoomId, dateStr);

      let classes = 'cal-day-cell status-' + availability.status;
      if (isPast) classes += ' cal-past';
      if (isToday) classes += ' cal-today';
      if (tempCheckIn === dateStr) classes += ' cal-selected-checkin';
      if (tempCheckOut === dateStr) classes += ' cal-selected-checkout';
      if (tempCheckIn && tempCheckOut && dateStr > tempCheckIn && dateStr < tempCheckOut) {
        classes += ' cal-in-range';
      }

      let badgeText = availability.availableRooms + ' left';
      if (availability.status === 'full') {
        badgeText = 'Full';
      }

      html += '<div class="' + classes + '" data-date="' + dateStr + '">';
      html += '  <span class="cal-day-number">' + day + '</span>';
      html += '  <span class="cal-status-pill status-' + availability.status + '">' + badgeText + '</span>';
      html += '  <div class="cal-tooltip">';
      html += '    <strong>' + formatDisplayDate(dateStr) + '</strong><br/>';
      html += '    Available: ' + availability.availableRooms + ' / ' + availability.totalRooms + ' rooms<br/>';
      html += '    Booked: ' + availability.bookedRooms + ' (' + (100 - availability.percentage) + '%)';
      html += '  </div>';
      html += '</div>';
    }

    html += '</div>'; // close calendar-grid

    html += '<div class="calendar-selected-summary" id="cal-selected-summary">';
    if (tempCheckIn) {
      html += '<span>Check-in: <strong>' + formatDisplayDate(tempCheckIn) + '</strong></span>';
    } else {
      html += '<span>Click a date to choose check-in</span>';
    }
    if (tempCheckOut) {
      html += '<span> &rarr; Check-out: <strong>' + formatDisplayDate(tempCheckOut) + '</strong></span>';
    }
    if (tempCheckIn && tempCheckOut) {
      html += '<button type="button" class="btn-clear-selection" id="cal-clear-btn">Clear</button>';
    }
    html += '</div>';
    html += '</div>'; // close calendar-wrapper

    targetElement.innerHTML = html;

    // Dropdown change
    let selectElem = targetElement.querySelector('#cal-room-select');
    if (selectElem) {
      selectElem.addEventListener('change', function () {
        currentRoomId = this.value;
        updateCalendarView();
      });
    }

    // Navigation buttons
    targetElement.querySelector('.prev-month').addEventListener('click', function () {
      currentMonth--;
      if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
      }
      updateCalendarView();
    });

    targetElement.querySelector('.next-month').addEventListener('click', function () {
      currentMonth++;
      if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
      }
      updateCalendarView();
    });

    targetElement.querySelector('.today-btn').addEventListener('click', function () {
      currentYear = new Date().getFullYear();
      currentMonth = new Date().getMonth();
      updateCalendarView();
    });

    let clearBtn = targetElement.querySelector('#cal-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        tempCheckIn = null;
        tempCheckOut = null;
        updateCalendarView();
        if (onDateSelect) {
          onDateSelect(null, null);
        }
      });
    }

    // Clickable date cells
    if (interactive) {
      let cells = targetElement.querySelectorAll('.cal-day-cell:not(.cal-past):not(.cal-empty)');
      for (let i = 0; i < cells.length; i++) {
        cells[i].addEventListener('click', function () {
          let dateStr = this.getAttribute('data-date');
          if (!dateStr) return;

          if (!tempCheckIn || (tempCheckIn && tempCheckOut)) {
            tempCheckIn = dateStr;
            tempCheckOut = null;
            updateCalendarView();
            if (onDateSelect) onDateSelect(tempCheckIn, null);
          } else if (dateStr <= tempCheckIn) {
            tempCheckIn = dateStr;
            tempCheckOut = null;
            updateCalendarView();
            if (onDateSelect) onDateSelect(tempCheckIn, null);
          } else {
            tempCheckOut = dateStr;
            updateCalendarView();
            if (onDateSelect) onDateSelect(tempCheckIn, tempCheckOut);
          }
        });
      }
    }
  }

  updateCalendarView();
}
