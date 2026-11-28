/**
 * HOTELORA - Rooms Catalog, Filters & Comparison Script
 * Handles room filtering, sorting, calendar toggle, and side-by-side comparison.
 */

document.addEventListener('DOMContentLoaded', function () {
  // Mobile Nav
  let mobileMenuBtn = document.getElementById('mobile-menu-btn');
  let mainNav = document.getElementById('main-nav');
  if (mobileMenuBtn && mainNav) {
    mobileMenuBtn.addEventListener('click', function () {
      mainNav.classList.toggle('show');
    });
  }

  // Query parameters from URL
  let activeCheckIn = getQueryParam('checkIn');
  let activeCheckOut = getQueryParam('checkOut');
  let activeAdults = parseInt(getQueryParam('adults'), 10) || 2;
  let activeChildren = parseInt(getQueryParam('children'), 10) || 0;
  let activeRooms = parseInt(getQueryParam('rooms'), 10) || 1;

  // Room IDs selected for comparison (max 3)
  let compareIds = [];

  // Filter state
  let currentCategory = 'all';
  let bedFilter = 'all';
  let sortBy = 'default';

  // DOM Elements
  let roomsContainer = document.getElementById('rooms-list-container');
  let categoryFilter = document.getElementById('filter-category');
  let bedTypeFilter = document.getElementById('filter-bed');
  let sortSelect = document.getElementById('sort-rooms');
  let calendarContainer = document.getElementById('rooms-calendar-mount');
  let toggleCalBtn = document.getElementById('btn-toggle-calendar');
  let calendarSection = document.getElementById('rooms-calendar-section');

  // Floating Comparison Dock
  let comparisonDock = document.getElementById('comparison-dock');
  let dockCounter = document.getElementById('dock-counter');
  let dockCompareBtn = document.getElementById('dock-compare-btn');
  let dockClearBtn = document.getElementById('dock-clear-btn');

  // Comparison Modal
  let comparisonModal = document.getElementById('room-comparison-modal');
  let comparisonTableBody = document.getElementById('comparison-table-mount');

  // Helper: check if a room ID is in compareIds
  function isRoomSelectedForCompare(roomId) {
    for (let i = 0; i < compareIds.length; i++) {
      if (compareIds[i] === roomId) {
        return true;
      }
    }
    return false;
  }

  // Helper: remove a room ID from compareIds
  function removeCompareId(roomId) {
    let updated = [];
    for (let i = 0; i < compareIds.length; i++) {
      if (compareIds[i] !== roomId) {
        updated.push(compareIds[i]);
      }
    }
    compareIds = updated;
  }

  // 1. Setup Availability Calendar
  if (calendarContainer) {
    renderAvailabilityCalendar(
      calendarContainer,
      '',
      activeCheckIn || null,
      activeCheckOut || null,
      true,
      function (checkIn, checkOut) {
        activeCheckIn = checkIn || '';
        activeCheckOut = checkOut || '';
        renderRooms();
        if (checkIn && checkOut) {
          showToast('Selected stay: ' + formatDisplayDate(checkIn) + ' to ' + formatDisplayDate(checkOut), 'info');
        }
      }
    );
  }

  // Toggle Calendar visibility
  if (toggleCalBtn && calendarSection) {
    toggleCalBtn.addEventListener('click', function () {
      let isHidden = calendarSection.style.display === 'none';
      if (isHidden) {
        calendarSection.style.display = 'block';
        toggleCalBtn.textContent = 'Hide Availability Calendar';
      } else {
        calendarSection.style.display = 'none';
        toggleCalBtn.textContent = 'View Availability Calendar';
      }
    });
  }

  // 2. Render Room Cards
  function renderRooms() {
    let allRooms = getRooms();
    let filtered = [];

    // Filter rooms
    for (let i = 0; i < allRooms.length; i++) {
      let room = allRooms[i];
      if (currentCategory !== 'all' && room.category !== currentCategory) {
        continue;
      }
      if (bedFilter !== 'all' && room.bedType.toLowerCase().indexOf(bedFilter.toLowerCase()) === -1) {
        continue;
      }
      filtered.push(room);
    }

    // Sort rooms
    if (sortBy === 'price-low') {
      filtered.sort(function (a, b) { return a.price - b.price; });
    } else if (sortBy === 'price-high') {
      filtered.sort(function (a, b) { return b.price - a.price; });
    } else if (sortBy === 'capacity') {
      filtered.sort(function (a, b) { return b.occupancy.maxGuests - a.occupancy.maxGuests; });
    }

    // Empty state
    if (filtered.length === 0) {
      let emptyHtml = '';
      emptyHtml += '<div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; background: #fff; border-radius: 8px; border: 1px solid var(--border-color);">';
      emptyHtml += '  <h3>No rooms match your filter criteria</h3>';
      emptyHtml += '  <p class="text-muted" style="margin-top: 8px;">Try adjusting the bed type or category filters.</p>';
      emptyHtml += '  <button type="button" class="btn btn-outline" style="margin-top: 16px;" id="btn-reset-filters">Reset Filters</button>';
      emptyHtml += '</div>';
      roomsContainer.innerHTML = emptyHtml;

      let resetBtn = document.getElementById('btn-reset-filters');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          categoryFilter.value = 'all';
          bedTypeFilter.value = 'all';
          sortSelect.value = 'default';
          currentCategory = 'all';
          bedFilter = 'all';
          sortBy = 'default';
          renderRooms();
        });
      }
      return;
    }

    // Build HTML for each room
    let html = '';
    for (let i = 0; i < filtered.length; i++) {
      let room = filtered[i];

      let availBadgeClass = 'badge-available';
      let availText = 'Available';
      let canBook = true;

      if (activeCheckIn && activeCheckOut) {
        let availCheck = checkRangeAvailability(room.id, activeCheckIn, activeCheckOut, activeRooms);
        if (!availCheck.available || availCheck.remainingRooms < activeRooms) {
          availBadgeClass = 'badge-full';
          availText = 'Sold Out for Dates';
          canBook = false;
        } else if (availCheck.remainingRooms <= 3) {
          availBadgeClass = 'badge-limited';
          availText = availCheck.remainingRooms + ' Left';
        } else {
          availBadgeClass = 'badge-available';
          availText = availCheck.remainingRooms + ' Available';
        }
      } else {
        let totalInv = parseInt(room.inventory, 10) || 1;
        availText = totalInv + ' Available';
      }

      let isChecked = isRoomSelectedForCompare(room.id);
      let discountTag = '';
      if (room.discountPercentage > 0) {
        discountTag = '<span class="room-discount-badge">' + room.discountPercentage + '% OFF</span>';
      }

      // First 4 amenities
      let amenitiesPreview = '';
      let amenityLimit = room.amenities.length < 4 ? room.amenities.length : 4;
      for (let j = 0; j < amenityLimit; j++) {
        amenitiesPreview += '<span class="amenity-chip">' + escapeHtml(room.amenities[j]) + '</span>';
      }
      if (room.amenities.length > 4) {
        amenitiesPreview += '<span class="amenity-chip">+' + (room.amenities.length - 4) + ' more</span>';
      }

      let bookUrl = 'booking.html?roomId=' + encodeURIComponent(room.id);
      if (activeCheckIn) bookUrl += '&checkIn=' + encodeURIComponent(activeCheckIn);
      if (activeCheckOut) bookUrl += '&checkOut=' + encodeURIComponent(activeCheckOut);
      bookUrl += '&adults=' + activeAdults + '&children=' + activeChildren + '&rooms=' + activeRooms;

      html += '<article class="room-card ' + (isChecked ? 'is-selected-for-compare' : '') + '" data-room-id="' + room.id + '">';
      html += '  <div class="room-card-image-wrap">';
      html += '    <img src="' + escapeHtml(room.image) + '" alt="' + escapeHtml(room.name) + '" class="room-card-image" loading="lazy" />';
      html += '    <div class="room-card-badges">';
      html += '      <span class="badge ' + availBadgeClass + '">' + availText + '</span>';
      html +=        discountTag;
      html += '    </div>';
      html += '    <div class="room-price-tag">From <strong>$' + room.price + '</strong> / night</div>';
      html += '  </div>';
      html += '  <div class="room-card-body">';
      html += '    <span class="room-card-category">' + escapeHtml(room.category) + '</span>';
      html += '    <h3 class="room-card-title">' + escapeHtml(room.name) + '</h3>';
      html += '    <p class="room-card-desc">' + escapeHtml(room.description) + '</p>';
      html += '    <div class="room-amenities-tags">' + amenitiesPreview + '</div>';
      html += '    <div class="room-card-specs">';
      html += '      <span class="room-spec-item">' + escapeHtml(room.size) + '</span>';
      html += '      <span class="room-spec-item">Max ' + room.occupancy.maxGuests + ' Guests</span>';
      html += '      <span class="room-spec-item">' + escapeHtml(room.bedType) + '</span>';
      html += '    </div>';
      html += '    <label class="room-compare-checkbox-label">';
      html += '      <input type="checkbox" class="compare-checkbox" data-room-id="' + room.id + '"' + (isChecked ? ' checked' : '') + ' />';
      html += '      <span>Add to Compare (up to 3)</span>';
      html += '    </label>';
      html += '    <div class="room-card-actions" style="margin-top: 16px;">';
      html += '      <button type="button" class="btn btn-outline btn-view-details" data-room-id="' + room.id + '">View Details</button>';
      html += '      <a href="' + bookUrl + '" class="btn btn-primary ' + (!canBook ? 'btn-disabled' : '') + '">' + (canBook ? 'Book Now' : 'Check Dates') + '</a>';
      html += '    </div>';
      html += '  </div>';
      html += '</article>';
    }

    roomsContainer.innerHTML = html;

    // Attach View Details button listeners
    let detailBtns = roomsContainer.querySelectorAll('.btn-view-details');
    for (let i = 0; i < detailBtns.length; i++) {
      detailBtns[i].addEventListener('click', function () {
        openRoomDetailsModal(this.getAttribute('data-room-id'));
      });
    }

    // Attach Compare checkbox listeners
    let compareBoxes = roomsContainer.querySelectorAll('.compare-checkbox');
    for (let i = 0; i < compareBoxes.length; i++) {
      compareBoxes[i].addEventListener('change', function () {
        let rId = this.getAttribute('data-room-id');
        if (this.checked) {
          if (compareIds.length >= 3) {
            this.checked = false;
            showToast('You can compare a maximum of 3 rooms at a time.', 'error');
            return;
          }
          compareIds.push(rId);
        } else {
          removeCompareId(rId);
        }
        updateComparisonDock();
        renderRooms();
      });
    }
  }

  // 3. Comparison Dock UI
  function updateComparisonDock() {
    let count = compareIds.length;
    dockCounter.textContent = count + '/3';

    if (count > 0) {
      comparisonDock.classList.add('active');
    } else {
      comparisonDock.classList.remove('active');
    }

    if (count >= 2) {
      dockCompareBtn.removeAttribute('disabled');
      dockCompareBtn.textContent = 'Compare ' + count + ' Rooms Side by Side';
    } else {
      dockCompareBtn.setAttribute('disabled', 'true');
      dockCompareBtn.textContent = 'Select at least 2 rooms';
    }
  }

  if (dockClearBtn) {
    dockClearBtn.addEventListener('click', function () {
      compareIds = [];
      updateComparisonDock();
      renderRooms();
    });
  }

  if (dockCompareBtn) {
    dockCompareBtn.addEventListener('click', function () {
      if (compareIds.length < 2) {
        return;
      }
      openComparisonModal(compareIds);
    });
  }

  // 4. Build Comparison Table inside Modal
  function openComparisonModal(selectedIds) {
    let rooms = [];
    for (let i = 0; i < selectedIds.length; i++) {
      let r = getRoomById(selectedIds[i]);
      if (r) {
        rooms.push(r);
      }
    }
    if (rooms.length < 2) {
      return;
    }

    // Prepare rows of comparison data
    let rows = [
      { label: 'Room Category', values: [] },
      { label: 'Base Price / Night', values: [] },
      { label: 'Weekend Rate / Night', values: [] },
      { label: 'Room Size', values: [] },
      { label: 'Maximum Guests', values: [] },
      { label: 'Bed Configuration', values: [] },
      { label: 'Breakfast Included', values: [] },
      { label: 'High-Speed Wi-Fi', values: [] },
      { label: 'Air Conditioning', values: [] },
      { label: 'Private Balcony', values: [] },
      { label: 'Cancellation Policy', values: [] }
    ];

    for (let i = 0; i < rooms.length; i++) {
      let r = rooms[i];
      rows[0].values.push(escapeHtml(r.category));
      rows[1].values.push('$' + r.price);
      rows[2].values.push('$' + r.weekendPrice);
      rows[3].values.push(escapeHtml(r.size));
      rows[4].values.push(r.occupancy.maxGuests + ' Guests (' + r.occupancy.adults + ' Adults, ' + r.occupancy.children + ' Kids)');
      rows[5].values.push(escapeHtml(r.bedType));
      rows[6].values.push(r.breakfastIncluded ? '<span class="feature-check">&#10003; Included</span>' : '<span class="feature-cross">&times; Optional (+$25)</span>');
      rows[7].values.push('<span class="feature-check">&#10003; Included (Free)</span>');
      rows[8].values.push('<span class="feature-check">&#10003; Climate Controlled</span>');
      rows[9].values.push(r.balcony ? '<span class="feature-check">&#10003; Yes</span>' : '<span class="feature-cross">&times; No</span>');
      rows[10].values.push(escapeHtml(r.cancellationPolicy));
    }

    let tableHtml = '<table class="comparison-table"><thead><tr><th>Specification</th>';
    for (let i = 0; i < rooms.length; i++) {
      let r = rooms[i];
      tableHtml += '<th class="comparison-room-header">';
      tableHtml += '  <img src="' + escapeHtml(r.image) + '" alt="' + escapeHtml(r.name) + '" class="comparison-room-image" />';
      tableHtml += '  <div class="comparison-room-title">' + escapeHtml(r.name) + '</div>';
      tableHtml += '  <div class="comparison-room-price">$' + r.price + ' <span style="font-size:0.75rem; font-weight:400; color:var(--text-muted);">/ night</span></div>';
      tableHtml += '  <a href="booking.html?roomId=' + encodeURIComponent(r.id) + '" class="btn btn-primary btn-sm" style="margin-top:8px; width:100%;">Select</a>';
      tableHtml += '</th>';
    }
    tableHtml += '</tr></thead><tbody>';

    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      let row = rows[rIdx];
      let hasDiff = false;
      for (let vIdx = 1; vIdx < row.values.length; vIdx++) {
        if (row.values[vIdx] !== row.values[0]) {
          hasDiff = true;
          break;
        }
      }

      tableHtml += '<tr class="' + (hasDiff ? 'diff-highlight' : '') + '">';
      tableHtml += '  <th>' + row.label;
      if (hasDiff) {
        tableHtml += '<span style="display:block; font-size:0.7rem; color:var(--primary-gold-dark); font-weight:700;">(Difference)</span>';
      }
      tableHtml += '  </th>';
      for (let vIdx = 0; vIdx < row.values.length; vIdx++) {
        tableHtml += '<td>' + row.values[vIdx] + '</td>';
      }
      tableHtml += '</tr>';
    }

    tableHtml += '</tbody></table>';
    comparisonTableBody.innerHTML = tableHtml;
    comparisonModal.classList.add('active');
  }

  // Close Comparison Modal
  if (comparisonModal) {
    let closeBtns = comparisonModal.querySelectorAll('.modal-close');
    for (let i = 0; i < closeBtns.length; i++) {
      closeBtns[i].addEventListener('click', function () {
        comparisonModal.classList.remove('active');
      });
    }
    comparisonModal.addEventListener('click', function (e) {
      if (e.target === comparisonModal) {
        comparisonModal.classList.remove('active');
      }
    });
  }

  // Filter Event Listeners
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

  // Initial page setup
  initRoomModal();
  renderRooms();
});
