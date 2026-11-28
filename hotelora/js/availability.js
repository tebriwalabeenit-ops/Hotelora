function isDateOverlapping(reqIn, reqOut, existIn, existOut) {
  return reqIn < existOut && reqOut > existIn;
}

function getBookedRoomsCountOnDate(roomId, dateStr) {
  var nextDay = new Date(dateStr + 'T00:00:00');
  nextDay.setDate(nextDay.getDate() + 1);
  var nextDayStr = formatDateString(nextDay);

  var bookings = getBookings();
  var count = 0;

  for (var i = 0; i < bookings.length; i++) {
    var b = bookings[i];
    if (b.status !== 'Confirmed' && b.status !== 'Pending') {
      continue;
    }
    if (roomId && b.roomId !== roomId) {
      continue;
    }
    if (isDateOverlapping(dateStr, nextDayStr, b.checkIn, b.checkOut)) {
      count += (parseInt(b.numberOfRooms, 10) || 1);
    }
  }
  return count;
}

function checkRangeAvailability(roomId, checkIn, checkOut, requestedRooms) {
  var room = getRoomById(roomId);
  if (!room) {
    return { available: false, remainingRooms: 0, message: 'Room not found.' };
  }

  var totalRooms = room.inventory;
  var reqRooms = parseInt(requestedRooms, 10) || 1;
  var current = new Date(checkIn + 'T00:00:00');
  var end = new Date(checkOut + 'T00:00:00');
  var minRemaining = totalRooms;

  while (current < end) {
    var dateStr = formatDateString(current);
    var booked = getBookedRoomsCountOnDate(roomId, dateStr);
    var left = totalRooms - booked;

    if (left < minRemaining) {
      minRemaining = left;
    }
    if (left < reqRooms) {
      return {
        available: false,
        remainingRooms: Math.max(0, left),
        message: 'Not enough rooms available on ' + formatDisplayDate(dateStr) + '.'
      };
    }
    current.setDate(current.getDate() + 1);
  }

  return {
    available: true,
    remainingRooms: minRemaining,
    message: minRemaining + ' room(s) available.'
  };
}

function getDayAvailability(roomId, dateStr) {
  var total = 0;
  var booked = 0;

  if (roomId) {
    var room = getRoomById(roomId);
    total = room ? room.inventory : 0;
    booked = getBookedRoomsCountOnDate(roomId, dateStr);
  } else {
    var rooms = getRooms();
    for (var i = 0; i < rooms.length; i++) {
      total += rooms[i].inventory;
      booked += getBookedRoomsCountOnDate(rooms[i].id, dateStr);
    }
  }

  var available = Math.max(0, total - booked);
  var status = 'available';
  if (available === 0) {
    status = 'full';
  } else if (total > 0 && available <= total / 2) {
    status = 'limited';
  }

  return {
    totalRooms: total,
    bookedRooms: booked,
    availableRooms: available,
    status: status
  };
}

function renderAvailabilityCalendar(target, roomId, selectedIn, selectedOut, interactive, onDateSelect) {
  if (!target) return;

  var year = new Date().getFullYear();
  var month = new Date().getMonth();
  var currentRoomId = roomId || '';
  var checkIn = selectedIn || null;
  var checkOut = selectedOut || null;
  var monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var today = new Date();
  today.setHours(0, 0, 0, 0);

  function drawCalendar() {
    var firstDay = new Date(year, month, 1).getDay();
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var rooms = getRooms();

    var optionsHtml = '<option value="">All Room Categories</option>';
    for (var i = 0; i < rooms.length; i++) {
      var sel = (rooms[i].id === currentRoomId) ? ' selected' : '';
      optionsHtml += '<option value="' + rooms[i].id + '"' + sel + '>' + escapeHtml(rooms[i].name) + '</option>';
    }

    var html = '<div class="calendar-wrapper">';
    html += '<div class="calendar-top-bar">';
    html += '  <div class="calendar-title-group">';
    html += '    <h3 class="calendar-month-title">' + monthNames[month] + ' ' + year + '</h3>';
    html += '    <select id="cal-room-select" class="form-select calendar-select">' + optionsHtml + '</select>';
    html += '  </div>';
    html += '  <div class="calendar-nav-buttons">';
    html += '    <button type="button" class="btn-cal-nav prev-month">&#10094;</button>';
    html += '    <button type="button" class="btn-cal-nav today-btn">Today</button>';
    html += '    <button type="button" class="btn-cal-nav next-month">&#10095;</button>';
    html += '  </div>';
    html += '</div>';

    html += '<div class="calendar-legend">';
    html += '  <span class="legend-item"><span class="legend-dot dot-available"></span> Available</span>';
    html += '  <span class="legend-item"><span class="legend-dot dot-limited"></span> Limited</span>';
    html += '  <span class="legend-item"><span class="legend-dot dot-full"></span> Full</span>';
    html += '</div>';

    html += '<div class="calendar-grid">';
    html += '<div class="cal-day-header">Sun</div><div class="cal-day-header">Mon</div><div class="cal-day-header">Tue</div><div class="cal-day-header">Wed</div><div class="cal-day-header">Thu</div><div class="cal-day-header">Fri</div><div class="cal-day-header">Sat</div>';

    for (var i = 0; i < firstDay; i++) {
      html += '<div class="cal-day-cell cal-empty"></div>';
    }

    for (var day = 1; day <= daysInMonth; day++) {
      var cellDate = new Date(year, month, day);
      cellDate.setHours(0, 0, 0, 0);
      var dateStr = formatDateString(cellDate);
      var avail = getDayAvailability(currentRoomId, dateStr);

      var cls = 'cal-day-cell status-' + avail.status;
      if (cellDate < today) cls += ' cal-past';
      if (cellDate.getTime() === today.getTime()) cls += ' cal-today';
      if (checkIn === dateStr) cls += ' cal-selected-checkin';
      if (checkOut === dateStr) cls += ' cal-selected-checkout';
      if (checkIn && checkOut && dateStr > checkIn && dateStr < checkOut) cls += ' cal-in-range';

      var label = avail.status === 'full' ? 'Full' : avail.availableRooms + ' left';
      html += '<div class="' + cls + '" data-date="' + dateStr + '">';
      html += '  <span class="cal-day-number">' + day + '</span>';
      html += '  <span class="cal-status-pill status-' + avail.status + '">' + label + '</span>';
      html += '</div>';
    }

    html += '</div>';
    html += '<div class="calendar-selected-summary">';
    if (checkIn) {
      html += '<span>Check-in: <strong>' + formatDisplayDate(checkIn) + '</strong></span>';
    } else {
      html += '<span>Click a date to choose check-in</span>';
    }
    if (checkOut) {
      html += '<span> &rarr; Check-out: <strong>' + formatDisplayDate(checkOut) + '</strong></span>';
      html += '<button type="button" class="btn-clear-selection" id="cal-clear-btn">Clear</button>';
    }
    html += '</div></div>';

    target.innerHTML = html;

    target.querySelector('#cal-room-select').addEventListener('change', function () {
      currentRoomId = this.value;
      drawCalendar();
    });

    target.querySelector('.prev-month').addEventListener('click', function () {
      month--;
      if (month < 0) { month = 11; year--; }
      drawCalendar();
    });

    target.querySelector('.next-month').addEventListener('click', function () {
      month++;
      if (month > 11) { month = 0; year++; }
      drawCalendar();
    });

    target.querySelector('.today-btn').addEventListener('click', function () {
      year = new Date().getFullYear();
      month = new Date().getMonth();
      drawCalendar();
    });

    var clearBtn = target.querySelector('#cal-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        checkIn = null;
        checkOut = null;
        drawCalendar();
        if (onDateSelect) onDateSelect(null, null);
      });
    }

    if (interactive) {
      var cells = target.querySelectorAll('.cal-day-cell:not(.cal-past):not(.cal-empty)');
      for (var i = 0; i < cells.length; i++) {
        cells[i].addEventListener('click', function () {
          var clickedDate = this.getAttribute('data-date');
          if (!checkIn || (checkIn && checkOut) || clickedDate <= checkIn) {
            checkIn = clickedDate;
            checkOut = null;
          } else {
            checkOut = clickedDate;
          }
          drawCalendar();
          if (onDateSelect) onDateSelect(checkIn, checkOut);
        });
      }
    }
  }

  drawCalendar();
}
