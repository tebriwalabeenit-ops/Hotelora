/**
 * HOTELORA - Homepage Script
 * Handles mobile menu, hero search form, featured rooms, and room details modal.
 */

document.addEventListener('DOMContentLoaded', function () {
  // 1. Mobile Navigation Toggle
  let mobileMenuBtn = document.getElementById('mobile-menu-btn');
  let mainNav = document.getElementById('main-nav');
  if (mobileMenuBtn && mainNav) {
    mobileMenuBtn.addEventListener('click', function () {
      mainNav.classList.toggle('show');
    });
  }

  // 2. Setup Homepage Search Form Dates
  let checkInInput = document.getElementById('search-checkin');
  let checkOutInput = document.getElementById('search-checkout');
  let searchForm = document.getElementById('hero-search-form');

  if (checkInInput && checkOutInput) {
    let today = new Date();
    let tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    let dayAfter = new Date(today);
    dayAfter.setDate(dayAfter.getDate() + 3);

    let todayStr = formatDateString(today);
    let tomorrowStr = formatDateString(tomorrow);
    let dayAfterStr = formatDateString(dayAfter);

    checkInInput.min = todayStr;
    checkInInput.value = tomorrowStr;

    checkOutInput.min = tomorrowStr;
    checkOutInput.value = dayAfterStr;

    checkInInput.addEventListener('change', function () {
      let selectedIn = new Date(checkInInput.value);
      if (!isNaN(selectedIn.getTime())) {
        let nextMin = new Date(selectedIn);
        nextMin.setDate(nextMin.getDate() + 1);
        let nextMinStr = formatDateString(nextMin);
        checkOutInput.min = nextMinStr;
        if (checkOutInput.value <= checkInInput.value) {
          checkOutInput.value = nextMinStr;
        }
      }
    });
  }

  // 3. Handle Homepage Search Form Submission
  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();

      let checkIn = checkInInput.value;
      let checkOut = checkOutInput.value;
      let adults = document.getElementById('search-adults').value;
      let children = document.getElementById('search-children').value;
      let rooms = document.getElementById('search-rooms').value;

      let dateValidation = validateDateRange(checkIn, checkOut);
      if (!dateValidation.valid) {
        showToast(dateValidation.message, 'error');
        return;
      }

      if (parseInt(adults, 10) < 1) {
        showToast('Please specify at least 1 adult guest.', 'error');
        return;
      }

      let searchData = {
        checkIn: checkIn,
        checkOut: checkOut,
        adults: parseInt(adults, 10),
        children: parseInt(children, 10),
        rooms: parseInt(rooms, 10)
      };
      sessionStorage.setItem('hotelora_active_search', JSON.stringify(searchData));

      let queryStr = 'checkIn=' + encodeURIComponent(checkIn)
        + '&checkOut=' + encodeURIComponent(checkOut)
        + '&adults=' + adults
        + '&children=' + children
        + '&rooms=' + rooms;
      window.location.href = 'rooms.html?' + queryStr;
    });
  }

  // 4. Render Featured Rooms on Homepage
  let featuredContainer = document.getElementById('featured-rooms-container');
  if (featuredContainer) {
    renderFeaturedRooms(featuredContainer);
  }

  // 5. Setup Room Details Modal
  initRoomModal();
});

// Display the first 3 rooms on the homepage
function renderFeaturedRooms(container) {
  let rooms = getRooms();
  if (!rooms || rooms.length === 0) {
    container.innerHTML = '<p class="text-muted">No rooms currently available.</p>';
    return;
  }

  let todayStr = getDateStringOffset(0);
  let tomorrowStr = getDateStringOffset(1);
  let limit = rooms.length < 3 ? rooms.length : 3;
  let html = '';

  for (let i = 0; i < limit; i++) {
    let room = rooms[i];
    let avail = checkRangeAvailability(room.id, todayStr, tomorrowStr, 1);

    let badgeClass = 'badge-available';
    let badgeText = 'Available';
    if (!avail.available || avail.remainingRooms === 0) {
      badgeClass = 'badge-full';
      badgeText = 'Sold Out';
    } else if (avail.remainingRooms <= 3) {
      badgeClass = 'badge-limited';
      badgeText = avail.remainingRooms + ' Left';
    }

    let discountTag = '';
    if (room.discountPercentage > 0) {
      discountTag = '<span class="room-discount-badge">' + room.discountPercentage + '% OFF</span>';
    }

    html += '<article class="room-card" data-room-id="' + room.id + '">';
    html += '  <div class="room-card-image-wrap">';
    html += '    <img src="' + escapeHtml(room.image) + '" alt="' + escapeHtml(room.name) + '" class="room-card-image" loading="lazy" />';
    html += '    <div class="room-card-badges">';
    html += '      <span class="badge ' + badgeClass + '">' + badgeText + '</span>';
    html +=        discountTag;
    html += '    </div>';
    html += '    <div class="room-price-tag">From <strong>$' + room.price + '</strong> / night</div>';
    html += '  </div>';
    html += '  <div class="room-card-body">';
    html += '    <span class="room-card-category">' + escapeHtml(room.category) + '</span>';
    html += '    <h3 class="room-card-title">' + escapeHtml(room.name) + '</h3>';
    html += '    <p class="room-card-desc">' + escapeHtml(room.description) + '</p>';
    html += '    <div class="room-card-specs">';
    html += '      <span class="room-spec-item">' + escapeHtml(room.size) + '</span>';
    html += '      <span class="room-spec-item">Up to ' + room.occupancy.maxGuests + ' Guests</span>';
    html += '      <span class="room-spec-item">' + escapeHtml(room.bedType) + '</span>';
    html += '    </div>';
    html += '    <div class="room-card-actions">';
    html += '      <button type="button" class="btn btn-outline btn-view-details" data-room-id="' + room.id + '">View Details</button>';
    html += '      <a href="booking.html?roomId=' + encodeURIComponent(room.id) + '" class="btn btn-primary">Book Now</a>';
    html += '    </div>';
    html += '  </div>';
    html += '</article>';
  }

  container.innerHTML = html;

  let detailButtons = container.querySelectorAll('.btn-view-details');
  for (let i = 0; i < detailButtons.length; i++) {
    detailButtons[i].addEventListener('click', function () {
      let roomId = this.getAttribute('data-room-id');
      openRoomDetailsModal(roomId);
    });
  }
}

// Setup close buttons for the Quick Room Details Modal
function initRoomModal() {
  let modalOverlay = document.getElementById('room-details-modal');
  if (!modalOverlay) {
    return;
  }

  let closeBtn = modalOverlay.querySelector('.modal-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', function () {
      modalOverlay.classList.remove('active');
    });
  }

  modalOverlay.addEventListener('click', function (e) {
    if (e.target === modalOverlay) {
      modalOverlay.classList.remove('active');
    }
  });
}

// Fill and open the Quick Room Details Modal
function openRoomDetailsModal(roomId) {
  let room = getRoomById(roomId);
  let modalOverlay = document.getElementById('room-details-modal');
  if (!room || !modalOverlay) {
    return;
  }

  let modalBody = modalOverlay.querySelector('.modal-body');
  let modalTitle = modalOverlay.querySelector('.modal-title');
  let bookBtn = modalOverlay.querySelector('#modal-book-now-btn');

  modalTitle.textContent = room.name;
  if (bookBtn) {
    bookBtn.href = 'booking.html?roomId=' + encodeURIComponent(room.id);
  }

  let amenitiesHtml = '';
  for (let i = 0; i < room.amenities.length; i++) {
    amenitiesHtml += '<span class="amenity-chip">' + escapeHtml(room.amenities[i]) + '</span>';
  }

  let breakfastText = room.breakfastIncluded ? 'Complimentary' : 'Available for purchase';
  let balconyText = room.balcony ? 'Yes' : 'No';

  let html = '';
  html += '<img src="' + escapeHtml(room.image) + '" alt="' + escapeHtml(room.name) + '" class="room-modal-hero-img" />';
  html += '<div class="room-modal-grid">';
  html += '  <div class="room-modal-info">';
  html += '    <span class="room-card-category">' + escapeHtml(room.category) + '</span>';
  html += '    <h3>' + escapeHtml(room.name) + '</h3>';
  html += '    <p>' + escapeHtml(room.description) + '</p>';
  html += '    <h4 style="margin-bottom: 10px; font-size: 1.05rem;">Room Amenities &amp; Features</h4>';
  html += '    <div class="room-amenities-tags" style="margin-bottom: 20px;">' + amenitiesHtml + '</div>';
  html += '  </div>';
  html += '  <div class="room-modal-sidebar">';
  html += '    <h4>Stay Specifications</h4>';
  html += '    <div class="pricing-preview-item"><span>Standard Rate:</span><strong>$' + room.price + ' / night</strong></div>';
  html += '    <div class="pricing-preview-item"><span>Weekend Rate:</span><strong>$' + room.weekendPrice + ' / night</strong></div>';
  html += '    <div class="pricing-preview-item"><span>Max Capacity:</span><span>' + room.occupancy.maxGuests + ' Guests (' + room.occupancy.adults + ' Adults, ' + room.occupancy.children + ' Children)</span></div>';
  html += '    <div class="pricing-preview-item"><span>Bed Layout:</span><span>' + escapeHtml(room.bedType) + '</span></div>';
  html += '    <div class="pricing-preview-item"><span>Room Size:</span><span>' + escapeHtml(room.size) + '</span></div>';
  html += '    <div class="pricing-preview-item"><span>Breakfast:</span><span>' + breakfastText + '</span></div>';
  html += '    <div class="pricing-preview-item"><span>Balcony:</span><span>' + balconyText + '</span></div>';
  html += '    <div class="pricing-preview-item" style="border-top: 1px solid var(--border-light); padding-top: 8px; margin-top: 8px;">';
  html += '      <span>Policy:</span><span style="font-size: 0.8rem; color: var(--text-muted);">' + escapeHtml(room.cancellationPolicy) + '</span>';
  html += '    </div>';
  html += '  </div>';
  html += '</div>';

  modalBody.innerHTML = html;
  modalOverlay.classList.add('active');
}
