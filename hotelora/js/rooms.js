document.addEventListener('DOMContentLoaded', function () {
  var menuBtn = document.getElementById('mobile-menu-btn');
  var mainNav = document.getElementById('main-nav');
  if (menuBtn && mainNav) {
    menuBtn.addEventListener('click', function () {
      mainNav.classList.toggle('show');
    });
  }

  var activeCheckIn = getQueryParam('checkIn');
  var activeCheckOut = getQueryParam('checkOut');
  var activeAdults = parseInt(getQueryParam('adults'), 10) || 2;
  var activeChildren = parseInt(getQueryParam('children'), 10) || 0;
  var activeRooms = parseInt(getQueryParam('rooms'), 10) || 1;

  var compareIds = [];
  var currentCategory = 'all';
  var bedFilter = 'all';
  var sortBy = 'default';

  var roomsContainer = document.getElementById('rooms-list-container');
  var categoryFilter = document.getElementById('filter-category');
  var bedTypeFilter = document.getElementById('filter-bed');
  var sortSelect = document.getElementById('sort-rooms');
  var calendarContainer = document.getElementById('rooms-calendar-mount');
  var toggleCalBtn = document.getElementById('btn-toggle-calendar');
  var calendarSection = document.getElementById('rooms-calendar-section');

  var comparisonDock = document.getElementById('comparison-dock');
  var dockCounter = document.getElementById('dock-counter');
  var dockCompareBtn = document.getElementById('dock-compare-btn');
  var dockClearBtn = document.getElementById('dock-clear-btn');
  var comparisonModal = document.getElementById('room-comparison-modal');
  var comparisonTableBody = document.getElementById('comparison-table-mount');

  function hasCompareId(id) {
    for (var i = 0; i < compareIds.length; i++) {
      if (compareIds[i] === id) return true;
    }
    return false;
  }

  function removeCompareId(id) {
    var next = [];
    for (var i = 0; i < compareIds.length; i++) {
      if (compareIds[i] !== id) next.push(compareIds[i]);
    }
    compareIds = next;
  }

  if (calendarContainer) {
    renderAvailabilityCalendar(calendarContainer, '', activeCheckIn, activeCheckOut, true, function (cIn, cOut) {
      activeCheckIn = cIn || '';
      activeCheckOut = cOut || '';
      renderRooms();
    });
  }

  if (toggleCalBtn && calendarSection) {
    toggleCalBtn.addEventListener('click', function () {
      if (calendarSection.style.display === 'none') {
        calendarSection.style.display = 'block';
        toggleCalBtn.textContent = 'Hide Availability Calendar';
      } else {
        calendarSection.style.display = 'none';
        toggleCalBtn.textContent = 'View Availability Calendar';
      }
    });
  }

  function renderRooms() {
    var allRooms = getRooms();
    var list = [];

    for (var i = 0; i < allRooms.length; i++) {
      var r = allRooms[i];
      if (currentCategory !== 'all' && r.category !== currentCategory) continue;
      if (bedFilter !== 'all' && r.bedType.toLowerCase().indexOf(bedFilter.toLowerCase()) === -1) continue;
      list.push(r);
    }

    if (sortBy === 'price-low') {
      list.sort(function (a, b) { return a.price - b.price; });
    } else if (sortBy === 'price-high') {
      list.sort(function (a, b) { return b.price - a.price; });
    } else if (sortBy === 'capacity') {
      list.sort(function (a, b) { return b.occupancy.maxGuests - a.occupancy.maxGuests; });
    }

    if (list.length === 0) {
      roomsContainer.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 50px; background: #fff; border-radius: 8px;"><h3>No rooms match your filter</h3><button type="button" class="btn btn-outline" id="btn-reset-filters" style="margin-top: 12px;">Reset Filters</button></div>';
      document.getElementById('btn-reset-filters').addEventListener('click', function () {
        categoryFilter.value = 'all';
        bedTypeFilter.value = 'all';
        sortSelect.value = 'default';
        currentCategory = 'all';
        bedFilter = 'all';
        sortBy = 'default';
        renderRooms();
      });
      return;
    }

    var html = '';
    for (var i = 0; i < list.length; i++) {
      var room = list[i];
      var badgeClass = 'badge-available';
      var badgeText = room.inventory + ' Available';
      var canBook = true;

      if (activeCheckIn && activeCheckOut) {
        var avail = checkRangeAvailability(room.id, activeCheckIn, activeCheckOut, activeRooms);
        if (!avail.available) {
          badgeClass = 'badge-full';
          badgeText = 'Sold Out';
          canBook = false;
        } else {
          badgeText = avail.remainingRooms + ' Available';
        }
      }

      var checked = hasCompareId(room.id);
      var bookUrl = 'booking.html?roomId=' + room.id + '&adults=' + activeAdults + '&children=' + activeChildren + '&rooms=' + activeRooms;
      if (activeCheckIn && activeCheckOut) {
        bookUrl += '&checkIn=' + activeCheckIn + '&checkOut=' + activeCheckOut;
      }

      var amenitiesHtml = '';
      for (var j = 0; j < room.amenities.length && j < 4; j++) {
        amenitiesHtml += '<span class="amenity-chip">' + escapeHtml(room.amenities[j]) + '</span>';
      }

      html += '<article class="room-card ' + (checked ? 'is-selected-for-compare' : '') + '">';
      html += '  <div class="room-card-image-wrap">';
      html += '    <img src="' + room.image + '" alt="' + escapeHtml(room.name) + '" class="room-card-image" />';
      html += '    <div class="room-card-badges"><span class="badge ' + badgeClass + '">' + badgeText + '</span></div>';
      html += '    <div class="room-price-tag">From <strong>$' + room.price + '</strong> / night</div>';
      html += '  </div>';
      html += '  <div class="room-card-body">';
      html += '    <span class="room-card-category">' + escapeHtml(room.category) + '</span>';
      html += '    <h3 class="room-card-title">' + escapeHtml(room.name) + '</h3>';
      html += '    <p class="room-card-desc">' + escapeHtml(room.description) + '</p>';
      html += '    <div class="room-amenities-tags">' + amenitiesHtml + '</div>';
      html += '    <div class="room-card-specs">';
      html += '      <span class="room-spec-item">' + escapeHtml(room.size) + '</span>';
      html += '      <span class="room-spec-item">Max ' + room.occupancy.maxGuests + ' Guests</span>';
      html += '      <span class="room-spec-item">' + escapeHtml(room.bedType) + '</span>';
      html += '    </div>';
      html += '    <label class="room-compare-checkbox-label">';
      html += '      <input type="checkbox" class="compare-checkbox" data-room-id="' + room.id + '"' + (checked ? ' checked' : '') + ' />';
      html += '      <span>Add to Compare (up to 3)</span>';
      html += '    </label>';
      html += '    <div class="room-card-actions" style="margin-top: 16px;">';
      html += '      <a href="' + bookUrl + '" class="btn btn-primary">' + (canBook ? 'Book Now' : 'Check Dates') + '</a>';
      html += '    </div>';
      html += '  </div>';
      html += '</article>';
    }

    roomsContainer.innerHTML = html;

    var boxes = roomsContainer.querySelectorAll('.compare-checkbox');
    for (var i = 0; i < boxes.length; i++) {
      boxes[i].addEventListener('change', function () {
        var id = this.getAttribute('data-room-id');
        if (this.checked) {
          if (compareIds.length >= 3) {
            this.checked = false;
            showToast('Maximum 3 rooms can be compared.', 'error');
            return;
          }
          compareIds.push(id);
        } else {
          removeCompareId(id);
        }
        updateDock();
        renderRooms();
      });
    }
  }

  function updateDock() {
    dockCounter.textContent = compareIds.length + '/3';
    if (compareIds.length > 0) {
      comparisonDock.classList.add('active');
    } else {
      comparisonDock.classList.remove('active');
    }

    if (compareIds.length >= 2) {
      dockCompareBtn.disabled = false;
      dockCompareBtn.textContent = 'Compare ' + compareIds.length + ' Rooms';
    } else {
      dockCompareBtn.disabled = true;
      dockCompareBtn.textContent = 'Select at least 2 rooms';
    }
  }

  if (dockClearBtn) {
    dockClearBtn.addEventListener('click', function () {
      compareIds = [];
      updateDock();
      renderRooms();
    });
  }

  if (dockCompareBtn) {
    dockCompareBtn.addEventListener('click', function () {
      if (compareIds.length < 2) return;

      var rooms = [];
      for (var i = 0; i < compareIds.length; i++) {
        var r = getRoomById(compareIds[i]);
        if (r) rooms.push(r);
      }

      var html = '<table class="comparison-table"><thead><tr><th>Feature</th>';
      for (var i = 0; i < rooms.length; i++) {
        html += '<th>' + escapeHtml(rooms[i].name) + ' ($' + rooms[i].price + ')</th>';
      }
      html += '</tr></thead><tbody>';

      html += '<tr><th>Size</th>';
      for (var i = 0; i < rooms.length; i++) html += '<td>' + escapeHtml(rooms[i].size) + '</td>';
      html += '</tr>';

      html += '<tr><th>Max Guests</th>';
      for (var i = 0; i < rooms.length; i++) html += '<td>' + rooms[i].occupancy.maxGuests + ' Guests</td>';
      html += '</tr>';

      html += '<tr><th>Bed Type</th>';
      for (var i = 0; i < rooms.length; i++) html += '<td>' + escapeHtml(rooms[i].bedType) + '</td>';
      html += '</tr>';

      html += '<tr><th>Weekend Rate</th>';
      for (var i = 0; i < rooms.length; i++) html += '<td>$' + rooms[i].weekendPrice + '</td>';
      html += '</tr>';

      html += '<tr><th>Breakfast</th>';
      for (var i = 0; i < rooms.length; i++) html += '<td>' + (rooms[i].breakfastIncluded ? 'Included' : 'Optional') + '</td>';
      html += '</tr>';

      html += '<tr><th>Balcony</th>';
      for (var i = 0; i < rooms.length; i++) html += '<td>' + (rooms[i].balcony ? 'Yes' : 'No') + '</td>';
      html += '</tr>';

      html += '</tbody></table>';
      comparisonTableBody.innerHTML = html;
      comparisonModal.classList.add('active');
    });
  }

  if (comparisonModal) {
    var closeBtns = comparisonModal.querySelectorAll('.modal-close');
    for (var i = 0; i < closeBtns.length; i++) {
      closeBtns[i].addEventListener('click', function () {
        comparisonModal.classList.remove('active');
      });
    }
  }

  if (categoryFilter) {
    categoryFilter.addEventListener('change', function () {
      currentCategory = this.value;
      renderRooms();
    });
  }
  if (bedTypeFilter) {
    bedTypeFilter.addEventListener('change', function () {
      bedFilter = this.value;
      renderRooms();
    });
  }
  if (sortSelect) {
    sortSelect.addEventListener('change', function () {
      sortBy = this.value;
      renderRooms();
    });
  }

  renderRooms();
});
