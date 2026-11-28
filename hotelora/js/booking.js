/**
 * HOTELORA - 4-Step Booking Workflow Script
 * Step 1: Dates & Guests -> Step 2: Room -> Step 3: Guest Info -> Step 4: Review & Confirm
 */

document.addEventListener('DOMContentLoaded', function () {
  // Mobile Nav Toggle
  let mobileMenuBtn = document.getElementById('mobile-menu-btn');
  let mainNav = document.getElementById('main-nav');
  if (mobileMenuBtn && mainNav) {
    mobileMenuBtn.addEventListener('click', function () {
      mainNav.classList.toggle('show');
    });
  }

  // Read saved search data from sessionStorage if available
  let sessionSearchStr = sessionStorage.getItem('hotelora_active_search');
  let sessionSearch = sessionSearchStr ? JSON.parse(sessionSearchStr) : null;

  // Booking State Object
  let bookingState = {
    checkIn: getQueryParam('checkIn') || (sessionSearch ? sessionSearch.checkIn : ''),
    checkOut: getQueryParam('checkOut') || (sessionSearch ? sessionSearch.checkOut : ''),
    adults: parseInt(getQueryParam('adults'), 10) || (sessionSearch ? sessionSearch.adults : 2),
    children: parseInt(getQueryParam('children'), 10) || (sessionSearch ? sessionSearch.children : 0),
    numberOfRooms: parseInt(getQueryParam('rooms'), 10) || (sessionSearch ? sessionSearch.rooms : 1),
    roomId: getQueryParam('roomId') || 'dlx-02',
    guestName: '',
    email: '',
    phone: '',
    country: 'United States',
    arrivalTime: '15:00',
    accessibility: 'None',
    bedPreference: 'Default',
    specialRequests: [],
    instructions: '',
    confirmedAgreement: false,
    wantsBreakfast: false
  };

  // Default check-in (tomorrow) and check-out (4 days from today)
  let today = new Date();
  let defIn = new Date(today);
  defIn.setDate(defIn.getDate() + 1);
  let defOut = new Date(today);
  defOut.setDate(defOut.getDate() + 4);

  if (!bookingState.checkIn) bookingState.checkIn = formatDateString(defIn);
  if (!bookingState.checkOut) bookingState.checkOut = formatDateString(defOut);

  // Stepper Elements
  let stepItems = document.querySelectorAll('.step-item');
  let stepPanels = document.querySelectorAll('.booking-step-panel');

  // Step 1 Elements
  let step1CheckIn = document.getElementById('booking-checkin');
  let step1CheckOut = document.getElementById('booking-checkout');
  let step1Rooms = document.getElementById('booking-rooms-count');
  let step1Adults = document.getElementById('booking-adults');
  let step1Children = document.getElementById('booking-children');
  let step1NextBtn = document.getElementById('step-1-next');

  // Step 2 Elements
  let roomOptionsContainer = document.getElementById('room-options-container');
  let step2PrevBtn = document.getElementById('step-2-prev');
  let step2NextBtn = document.getElementById('step-2-next');

  // Step 3 Elements
  let guestNameInput = document.getElementById('guest-fullname');
  let guestEmailInput = document.getElementById('guest-email');
  let guestPhoneInput = document.getElementById('guest-phone');
  let guestCountryInput = document.getElementById('guest-country');
  let arrivalTimeSelect = document.getElementById('guest-arrival');
  let accessibilitySelect = document.getElementById('guest-accessibility');
  let bedPreferenceSelect = document.getElementById('guest-bed-pref');
  let instructionsTextarea = document.getElementById('guest-instructions');
  let specialRequestCheckboxes = document.querySelectorAll('input[name="special-requests"]');
  let step3PrevBtn = document.getElementById('step-3-prev');
  let step3NextBtn = document.getElementById('step-3-next');

  // Step 4 Elements
  let reviewContentMount = document.getElementById('review-content-mount');
  let agreementCheckbox = document.getElementById('agreement-checkbox');
  let step4PrevBtn = document.getElementById('step-4-prev');
  let confirmBookingBtn = document.getElementById('btn-confirm-booking');

  // Set initial Step 1 form values
  if (step1CheckIn) {
    step1CheckIn.min = formatDateString(today);
    step1CheckIn.value = bookingState.checkIn;
  }
  if (step1CheckOut) {
    step1CheckOut.min = bookingState.checkIn;
    step1CheckOut.value = bookingState.checkOut;
  }
  if (step1Rooms) step1Rooms.value = bookingState.numberOfRooms;
  if (step1Adults) step1Adults.value = bookingState.adults;
  if (step1Children) step1Children.value = bookingState.children;

  // Step 1 input listeners
  if (step1CheckIn && step1CheckOut) {
    step1CheckIn.addEventListener('change', function () {
      let selected = new Date(step1CheckIn.value);
      if (!isNaN(selected.getTime())) {
        let nextDay = new Date(selected);
        nextDay.setDate(nextDay.getDate() + 1);
        let nextDayStr = formatDateString(nextDay);
        step1CheckOut.min = nextDayStr;
        if (step1CheckOut.value <= step1CheckIn.value) {
          step1CheckOut.value = nextDayStr;
        }
      }
      syncInputsToState();
      updatePriceSummary();
    });

    step1CheckOut.addEventListener('change', function () {
      syncInputsToState();
      updatePriceSummary();
    });
  }

  let step1Selects = [step1Rooms, step1Adults, step1Children];
  for (let i = 0; i < step1Selects.length; i++) {
    if (step1Selects[i]) {
      step1Selects[i].addEventListener('change', function () {
        syncInputsToState();
        updatePriceSummary();
      });
    }
  }

  function syncInputsToState() {
    bookingState.checkIn = step1CheckIn.value;
    bookingState.checkOut = step1CheckOut.value;
    bookingState.numberOfRooms = parseInt(step1Rooms.value, 10) || 1;
    bookingState.adults = parseInt(step1Adults.value, 10) || 1;
    bookingState.children = parseInt(step1Children.value, 10) || 0;
  }

  // Step 1 -> Step 2
  step1NextBtn.addEventListener('click', function () {
    syncInputsToState();
    let dateVal = validateDateRange(bookingState.checkIn, bookingState.checkOut);
    if (!dateVal.valid) {
      showToast(dateVal.message, 'error');
      return;
    }
    renderRoomSelectionCards();
    goToStep(2);
  });

  // Step 2: Show selectable room cards
  function renderRoomSelectionCards() {
    let rooms = getRooms();
    let html = '';

    for (let i = 0; i < rooms.length; i++) {
      let room = rooms[i];
      let isSelected = room.id === bookingState.roomId;
      let avail = checkRangeAvailability(
        room.id,
        bookingState.checkIn,
        bookingState.checkOut,
        bookingState.numberOfRooms
      );

      let canSelect = avail.available && avail.remainingRooms >= bookingState.numberOfRooms;
      let badgeHtml = '';
      if (!canSelect) {
        badgeHtml = '<span class="badge badge-full">Sold Out for Dates</span>';
      } else if (avail.remainingRooms <= 3) {
        badgeHtml = '<span class="badge badge-limited">' + avail.remainingRooms + ' Left</span>';
      } else {
        badgeHtml = '<span class="badge badge-available">Available</span>';
      }

      let cardClass = 'room-select-card';
      if (isSelected) cardClass += ' selected';
      if (!canSelect) cardClass += ' disabled';

      let extraAttr = canSelect ? 'tabindex="0" role="radio"' : 'style="opacity: 0.6; cursor: not-allowed;"';
      let shortDesc = escapeHtml(room.description.substring(0, 100)) + '...';

      html += '<div class="' + cardClass + '" data-room-id="' + room.id + '" ' + extraAttr + '>';
      html += '  <img src="' + escapeHtml(room.image) + '" alt="' + escapeHtml(room.name) + '" class="room-select-thumb" />';
      html += '  <div class="room-select-details">';
      html += '    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">';
      html += '      <h4 class="room-select-title">' + escapeHtml(room.name) + '</h4>';
      html +=        badgeHtml;
      html += '    </div>';
      html += '    <div class="room-select-meta">' + escapeHtml(room.size) + ' &bull; ' + escapeHtml(room.bedType) + ' &bull; Max ' + room.occupancy.maxGuests + ' Guests</div>';
      html += '    <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 6px;">' + shortDesc + '</div>';
      html += '    <div class="room-select-price">$' + room.price + ' <span>/ night (weekend: $' + room.weekendPrice + ')</span>';
      if (room.discountPercentage > 0) {
        html += ' <span class="room-discount-badge">' + room.discountPercentage + '% OFF</span>';
      }
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    }

    roomOptionsContainer.innerHTML = html;

    let cards = roomOptionsContainer.querySelectorAll('.room-select-card:not(.disabled)');
    for (let i = 0; i < cards.length; i++) {
      cards[i].addEventListener('click', function () {
        let allCards = roomOptionsContainer.querySelectorAll('.room-select-card');
        for (let j = 0; j < allCards.length; j++) {
          allCards[j].classList.remove('selected');
        }
        this.classList.add('selected');
        bookingState.roomId = this.getAttribute('data-room-id');
        updatePriceSummary();
      });
    }
  }

  // Step 2 Navigation
  step2PrevBtn.addEventListener('click', function () {
    goToStep(1);
  });

  step2NextBtn.addEventListener('click', function () {
    if (!bookingState.roomId) {
      showToast('Please select a room category.', 'error');
      return;
    }

    let avail = checkRangeAvailability(
      bookingState.roomId,
      bookingState.checkIn,
      bookingState.checkOut,
      bookingState.numberOfRooms
    );
    if (!avail.available) {
      showToast(avail.message, 'error');
      return;
    }
    goToStep(3);
  });

  // Step 3 Navigation & Validation
  step3PrevBtn.addEventListener('click', function () {
    goToStep(2);
  });

  step3NextBtn.addEventListener('click', function () {
    let name = guestNameInput.value.trim();
    let email = guestEmailInput.value.trim();
    let phone = guestPhoneInput.value.trim();
    let country = guestCountryInput.value.trim();

    if (!name || name.length < 2) {
      showToast('Please enter your full name.', 'error');
      guestNameInput.focus();
      return;
    }

    if (!isValidEmail(email)) {
      showToast('Please enter a valid email address.', 'error');
      guestEmailInput.focus();
      return;
    }

    if (!isValidPhone(phone)) {
      showToast('Please enter a valid phone number (at least 7 digits).', 'error');
      guestPhoneInput.focus();
      return;
    }

    if (!country) {
      showToast('Please provide your country/region of residence.', 'error');
      guestCountryInput.focus();
      return;
    }

    bookingState.guestName = name;
    bookingState.email = email;
    bookingState.phone = phone;
    bookingState.country = country;
    bookingState.arrivalTime = arrivalTimeSelect.value;
    bookingState.accessibility = accessibilitySelect.value;
    bookingState.bedPreference = bedPreferenceSelect.value;
    bookingState.instructions = instructionsTextarea.value.trim();

    let selectedReqs = [];
    let wantsBreakfast = false;
    for (let i = 0; i < specialRequestCheckboxes.length; i++) {
      let cb = specialRequestCheckboxes[i];
      if (cb.checked) {
        selectedReqs.push(cb.value);
        if (cb.value === 'Vegetarian meal' || cb.value === 'Daily Gourmet Breakfast') {
          wantsBreakfast = true;
        }
      }
    }
    bookingState.specialRequests = selectedReqs;
    bookingState.wantsBreakfast = wantsBreakfast;

    renderReviewSummary();
    goToStep(4);
  });

  // Step 4: Render Review Summary
  function renderReviewSummary() {
    let room = getRoomById(bookingState.roomId);
    let breakdown = calculatePriceBreakdown(
      bookingState.roomId,
      bookingState.checkIn,
      bookingState.checkOut,
      bookingState.numberOfRooms,
      bookingState.adults,
      bookingState.children,
      bookingState.wantsBreakfast
    );

    let requestsHtml = '<span class="text-muted">None specified</span>';
    if (bookingState.specialRequests.length > 0) {
      requestsHtml = '';
      for (let i = 0; i < bookingState.specialRequests.length; i++) {
        requestsHtml += '<span class="amenity-chip">' + escapeHtml(bookingState.specialRequests[i]) + '</span> ';
      }
    }

    let html = '';
    html += '<div style="background: var(--bg-cream); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 20px; margin-bottom: 24px;">';
    html += '  <h4 style="font-size: 1.15rem; margin-bottom: 14px; color: var(--charcoal-900);">Guest &amp; Stay Overview</h4>';
    html += '  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; font-size: 0.92rem;">';
    html += '    <div><strong>Primary Guest:</strong> ' + escapeHtml(bookingState.guestName) + '</div>';
    html += '    <div><strong>Email Address:</strong> ' + escapeHtml(bookingState.email) + '</div>';
    html += '    <div><strong>Phone Number:</strong> ' + escapeHtml(bookingState.phone) + '</div>';
    html += '    <div><strong>Country/Region:</strong> ' + escapeHtml(bookingState.country) + '</div>';
    html += '    <div><strong>Room Category:</strong> ' + escapeHtml(room.name) + '</div>';
    html += '    <div><strong>Quantity:</strong> ' + bookingState.numberOfRooms + ' Room(s)</div>';
    html += '    <div><strong>Check-In:</strong> ' + formatDisplayDate(bookingState.checkIn) + ' (from ' + bookingState.arrivalTime + ')</div>';
    html += '    <div><strong>Check-Out:</strong> ' + formatDisplayDate(bookingState.checkOut) + ' (by 11:00 AM)</div>';
    html += '    <div><strong>Stay Duration:</strong> ' + breakdown.nights + ' Night(s)</div>';
    html += '    <div><strong>Guests:</strong> ' + bookingState.adults + ' Adults, ' + bookingState.children + ' Children</div>';
    html += '  </div>';
    html += '  <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border-light); font-size: 0.88rem;">';
    html += '    <div style="margin-bottom: 6px;"><strong>Special Requests:</strong> ' + requestsHtml + '</div>';
    if (bookingState.instructions) {
      html += '  <div><strong>Guest Notes:</strong> <em>"' + escapeHtml(bookingState.instructions) + '"</em></div>';
    }
    html += '  </div>';
    html += '</div>';

    html += '<div style="background: #ffffff; border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 20px;">';
    html += '  <h4 style="font-size: 1.15rem; margin-bottom: 14px; color: var(--charcoal-900);">Transparent Financial Breakdown</h4>';
    html += '  <table class="price-breakdown-table"><tbody>';
    html += '    <tr><td>Room Base Subtotal (' + breakdown.numberOfRooms + ' room &times; ' + breakdown.nights + ' nights):</td><td>' + formatCurrency(breakdown.roomSubtotal) + '</td></tr>';

    if (breakdown.discountAmount > 0) {
      html += '  <tr class="discount-row"><td>Special Promotional Discount (' + breakdown.discountPercentage + '% OFF):</td><td>-' + formatCurrency(breakdown.discountAmount) + '</td></tr>';
    }
    if (breakdown.extraGuestCharges > 0) {
      html += '  <tr><td>Extra Guest Charges (' + breakdown.extraGuestsCount + ' extra &times; $' + breakdown.extraGuestRate + ' &times; ' + breakdown.nights + ' nights):</td><td>+' + formatCurrency(breakdown.extraGuestCharges) + '</td></tr>';
    }
    if (breakdown.breakfastCharges > 0) {
      html += '  <tr><td>Breakfast Package (' + breakdown.totalGuests + ' guests &times; $' + breakdown.breakfastPerPerson + ' &times; ' + breakdown.nights + ' nights):</td><td>+' + formatCurrency(breakdown.breakfastCharges) + '</td></tr>';
    }

    html += '    <tr><td>Applicable Government Tax &amp; Tourism Surcharge (' + breakdown.taxRate + '%):</td><td>+' + formatCurrency(breakdown.taxAmount) + '</td></tr>';
    html += '  </tbody></table>';
    html += '  <div class="summary-total-box" style="margin-top: 10px;">';
    html += '    <span class="summary-total-label">Final Payable Amount:</span>';
    html += '    <span class="summary-total-amount">' + formatCurrency(breakdown.finalTotal) + '</span>';
    html += '  </div>';
    html += '</div>';

    reviewContentMount.innerHTML = html;
  }

  // Step 4 Navigation
  step4PrevBtn.addEventListener('click', function () {
    goToStep(3);
  });

  // Enable/disable confirm button based on agreement checkbox
  agreementCheckbox.addEventListener('change', function () {
    bookingState.confirmedAgreement = this.checked;
    if (this.checked) {
      confirmBookingBtn.removeAttribute('disabled');
    } else {
      confirmBookingBtn.setAttribute('disabled', 'true');
    }
  });

  // Confirm & Save Booking
  confirmBookingBtn.addEventListener('click', function () {
    if (!bookingState.confirmedAgreement) {
      showToast('Please check the confirmation agreement checkbox to proceed.', 'error');
      return;
    }

    let avail = checkRangeAvailability(
      bookingState.roomId,
      bookingState.checkIn,
      bookingState.checkOut,
      bookingState.numberOfRooms
    );
    if (!avail.available) {
      showToast(avail.message, 'error');
      goToStep(1);
      return;
    }

    confirmBookingBtn.setAttribute('disabled', 'true');
    confirmBookingBtn.textContent = 'Processing Reservation...';

    let room = getRoomById(bookingState.roomId);
    let breakdown = calculatePriceBreakdown(
      bookingState.roomId,
      bookingState.checkIn,
      bookingState.checkOut,
      bookingState.numberOfRooms,
      bookingState.adults,
      bookingState.children,
      bookingState.wantsBreakfast
    );

    let bookingId = 'HTL-' + Math.floor(100000 + Math.random() * 900000);

    let newBooking = {
      bookingId: bookingId,
      guestName: bookingState.guestName,
      email: bookingState.email,
      phone: bookingState.phone,
      country: bookingState.country,
      roomId: room.id,
      roomName: room.name,
      roomCategory: room.category,
      checkIn: bookingState.checkIn,
      checkOut: bookingState.checkOut,
      adults: bookingState.adults,
      children: bookingState.children,
      numberOfRooms: bookingState.numberOfRooms,
      arrivalTime: bookingState.arrivalTime,
      bedPreference: bookingState.bedPreference,
      accessibility: bookingState.accessibility,
      specialRequests: bookingState.specialRequests,
      instructions: bookingState.instructions,
      nights: breakdown.nights,
      subtotal: breakdown.roomSubtotal,
      discount: breakdown.discountAmount,
      extraGuestCharges: breakdown.extraGuestCharges,
      breakfastCharges: breakdown.breakfastCharges,
      taxes: breakdown.taxAmount,
      total: breakdown.finalTotal,
      status: 'Confirmed',
      createdAt: new Date().toISOString()
    };

    addBooking(newBooking);
    sessionStorage.setItem('hotelora_last_confirmed_id', bookingId);

    setTimeout(function () {
      window.location.href = 'confirmation.html?bookingId=' + encodeURIComponent(bookingId);
    }, 700);
  });

  // Switch active step in the stepper UI
  function goToStep(stepNum) {
    for (let i = 0; i < stepItems.length; i++) {
      let item = stepItems[i];
      let stepVal = parseInt(item.getAttribute('data-step'), 10);
      item.classList.remove('active', 'completed');
      if (stepVal === stepNum) {
        item.classList.add('active');
      } else if (stepVal < stepNum) {
        item.classList.add('completed');
      }
    }

    for (let i = 0; i < stepPanels.length; i++) {
      let panel = stepPanels[i];
      panel.classList.remove('active');
      if (parseInt(panel.getAttribute('data-panel'), 10) === stepNum) {
        panel.classList.add('active');
      }
    }

    window.scrollTo({ top: 120, behavior: 'smooth' });
    updatePriceSummary();
  }

  // Update the right-hand sidebar price summary
  function updatePriceSummary() {
    let room = getRoomById(bookingState.roomId);
    if (!room) {
      room = getRooms()[0];
    }
    if (!room) {
      return;
    }

    let previewThumb = document.getElementById('summary-thumb');
    let previewName = document.getElementById('summary-room-name');
    let previewDates = document.getElementById('summary-dates');
    let previewNights = document.getElementById('summary-nights');
    let previewGuests = document.getElementById('summary-guests');
    let previewRooms = document.getElementById('summary-rooms');

    let subtotalEl = document.getElementById('sum-subtotal');
    let discountRow = document.getElementById('sum-discount-row');
    let discountEl = document.getElementById('sum-discount');
    let extraGuestRow = document.getElementById('sum-extraguest-row');
    let extraGuestEl = document.getElementById('sum-extraguest');
    let taxEl = document.getElementById('sum-taxes');
    let totalEl = document.getElementById('sum-total');

    if (previewThumb) previewThumb.src = room.image;
    if (previewName) previewName.textContent = room.name;

    let breakdown = calculatePriceBreakdown(
      room.id,
      bookingState.checkIn,
      bookingState.checkOut,
      bookingState.numberOfRooms,
      bookingState.adults,
      bookingState.children,
      bookingState.wantsBreakfast
    );

    if (previewDates) {
      previewDates.textContent = formatDisplayDate(bookingState.checkIn) + ' - ' + formatDisplayDate(bookingState.checkOut);
    }
    if (previewNights) previewNights.textContent = breakdown.nights + ' Night(s)';
    if (previewGuests) previewGuests.textContent = bookingState.adults + ' Adults, ' + bookingState.children + ' Children';
    if (previewRooms) previewRooms.textContent = bookingState.numberOfRooms + ' Room(s)';

    if (subtotalEl) subtotalEl.textContent = formatCurrency(breakdown.roomSubtotal);

    if (discountRow && discountEl) {
      if (breakdown.discountAmount > 0) {
        discountRow.style.display = 'table-row';
        discountEl.textContent = '-' + formatCurrency(breakdown.discountAmount) + ' (' + breakdown.discountPercentage + '%)';
      } else {
        discountRow.style.display = 'none';
      }
    }

    if (extraGuestRow && extraGuestEl) {
      if (breakdown.extraGuestCharges > 0) {
        extraGuestRow.style.display = 'table-row';
        extraGuestEl.textContent = '+' + formatCurrency(breakdown.extraGuestCharges);
      } else {
        extraGuestRow.style.display = 'none';
      }
    }

    if (taxEl) taxEl.textContent = '+' + formatCurrency(breakdown.taxAmount);
    if (totalEl) totalEl.textContent = formatCurrency(breakdown.finalTotal);
  }

  // Run initial summary on page load
  updatePriceSummary();
});
