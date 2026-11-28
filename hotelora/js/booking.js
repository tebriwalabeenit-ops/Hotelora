var DRAFT_KEY = 'hotelora_booking_draft';

function loadDraft() {
  var saved = sessionStorage.getItem(DRAFT_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  return {
    checkIn: getDateStringOffset(1),
    checkOut: getDateStringOffset(4),
    adults: 2,
    children: 0,
    numberOfRooms: 1,
    roomId: 'dlx-02',
    guestName: '',
    email: '',
    phone: '',
    country: 'United States',
    arrivalTime: '15:00',
    accessibility: 'None',
    bedPreference: 'Default',
    specialRequests: [],
    instructions: '',
    wantsBreakfast: false
  };
}

function saveDraft(state) {
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state));
}

document.addEventListener('DOMContentLoaded', function () {
  var menuBtn = document.getElementById('mobile-menu-btn');
  var mainNav = document.getElementById('main-nav');
  if (menuBtn && mainNav) {
    menuBtn.addEventListener('click', function () {
      mainNav.classList.toggle('show');
    });
  }

  var state = loadDraft();

  if (getQueryParam('checkIn')) state.checkIn = getQueryParam('checkIn');
  if (getQueryParam('checkOut')) state.checkOut = getQueryParam('checkOut');
  if (getQueryParam('adults')) state.adults = parseInt(getQueryParam('adults'), 10) || 2;
  if (getQueryParam('children')) state.children = parseInt(getQueryParam('children'), 10) || 0;
  if (getQueryParam('rooms')) state.numberOfRooms = parseInt(getQueryParam('rooms'), 10) || 1;
  if (getQueryParam('roomId')) state.roomId = getQueryParam('roomId');

  function updateSummary() {
    var room = getRoomById(state.roomId);
    if (!room) room = getRooms()[0];
    if (!room) return;

    var price = calculatePriceBreakdown(
      room.id,
      state.checkIn,
      state.checkOut,
      state.numberOfRooms,
      state.adults,
      state.children,
      state.wantsBreakfast
    );

    document.getElementById('summary-thumb').src = room.image;
    document.getElementById('summary-room-name').textContent = room.name;
    document.getElementById('summary-dates').textContent = formatDisplayDate(state.checkIn) + ' - ' + formatDisplayDate(state.checkOut);
    document.getElementById('summary-nights').textContent = price.nights + ' Night(s)';
    document.getElementById('summary-guests').textContent = state.adults + ' Adults, ' + state.children + ' Children';
    document.getElementById('summary-rooms').textContent = state.numberOfRooms + ' Room(s)';
    document.getElementById('sum-subtotal').textContent = formatCurrency(price.roomSubtotal);
    document.getElementById('sum-taxes').textContent = '+' + formatCurrency(price.taxAmount);
    document.getElementById('sum-total').textContent = formatCurrency(price.finalTotal);

    var discRow = document.getElementById('sum-discount-row');
    if (price.discountAmount > 0) {
      discRow.style.display = 'table-row';
      document.getElementById('sum-discount').textContent = '-' + formatCurrency(price.discountAmount);
    } else {
      discRow.style.display = 'none';
    }

    var extraRow = document.getElementById('sum-extraguest-row');
    if (price.extraGuestCharges > 0) {
      extraRow.style.display = 'table-row';
      document.getElementById('sum-extraguest').textContent = '+' + formatCurrency(price.extraGuestCharges);
    } else {
      extraRow.style.display = 'none';
    }
  }

  var step1Next = document.getElementById('step-1-next');
  if (step1Next) {
    var inInput = document.getElementById('booking-checkin');
    var outInput = document.getElementById('booking-checkout');
    var roomsInput = document.getElementById('booking-rooms-count');
    var adultsInput = document.getElementById('booking-adults');
    var childrenInput = document.getElementById('booking-children');

    inInput.min = getDateStringOffset(0);
    inInput.value = state.checkIn;
    outInput.min = state.checkIn;
    outInput.value = state.checkOut;
    roomsInput.value = state.numberOfRooms;
    adultsInput.value = state.adults;
    childrenInput.value = state.children;

    function saveStep1() {
      state.checkIn = inInput.value;
      state.checkOut = outInput.value;
      state.numberOfRooms = parseInt(roomsInput.value, 10) || 1;
      state.adults = parseInt(adultsInput.value, 10) || 1;
      state.children = parseInt(childrenInput.value, 10) || 0;
      saveDraft(state);
      updateSummary();
    }

    inInput.addEventListener('change', function () {
      var d = new Date(inInput.value);
      if (!isNaN(d.getTime())) {
        d.setDate(d.getDate() + 1);
        var nextDay = formatDateString(d);
        outInput.min = nextDay;
        if (outInput.value <= inInput.value) {
          outInput.value = nextDay;
        }
      }
      saveStep1();
    });
    outInput.addEventListener('change', saveStep1);
    roomsInput.addEventListener('change', saveStep1);
    adultsInput.addEventListener('change', saveStep1);
    childrenInput.addEventListener('change', saveStep1);

    step1Next.addEventListener('click', function () {
      saveStep1();
      var check = validateDateRange(state.checkIn, state.checkOut);
      if (!check.valid) {
        showToast(check.message, 'error');
        return;
      }
      window.location.href = 'booking-room.html';
    });
  }

  var roomBox = document.getElementById('room-options-container');
  var step2Prev = document.getElementById('step-2-prev');
  var step2Next = document.getElementById('step-2-next');

  if (roomBox && step2Next) {
    var rooms = getRooms();
    var html = '';

    for (var i = 0; i < rooms.length; i++) {
      var r = rooms[i];
      var avail = checkRangeAvailability(r.id, state.checkIn, state.checkOut, state.numberOfRooms);
      var selectedClass = (r.id === state.roomId) ? ' selected' : '';
      var disabledClass = avail.available ? '' : ' disabled';

      html += '<div class="room-select-card' + selectedClass + disabledClass + '" data-room-id="' + r.id + '">';
      html += '  <img src="' + r.image + '" alt="' + escapeHtml(r.name) + '" class="room-select-thumb" />';
      html += '  <div class="room-select-details">';
      html += '    <h4 class="room-select-title">' + escapeHtml(r.name) + '</h4>';
      html += '    <div class="room-select-meta">' + escapeHtml(r.size) + ' &bull; ' + escapeHtml(r.bedType) + ' &bull; Max ' + r.occupancy.maxGuests + ' Guests</div>';
      html += '    <div class="room-select-price">$' + r.price + ' <span>/ night</span></div>';
      html += '  </div>';
      html += '</div>';
    }
    roomBox.innerHTML = html;

    var cards = roomBox.querySelectorAll('.room-select-card:not(.disabled)');
    for (var i = 0; i < cards.length; i++) {
      cards[i].addEventListener('click', function () {
        for (var j = 0; j < cards.length; j++) {
          cards[j].classList.remove('selected');
        }
        this.classList.add('selected');
        state.roomId = this.getAttribute('data-room-id');
        saveDraft(state);
        updateSummary();
      });
    }

    step2Prev.addEventListener('click', function () {
      window.location.href = 'booking.html';
    });

    step2Next.addEventListener('click', function () {
      var avail = checkRangeAvailability(state.roomId, state.checkIn, state.checkOut, state.numberOfRooms);
      if (!avail.available) {
        showToast(avail.message, 'error');
        return;
      }
      saveDraft(state);
      window.location.href = 'booking-guest.html';
    });
  }

  var nameInput = document.getElementById('guest-fullname');
  var step3Prev = document.getElementById('step-3-prev');
  var step3Next = document.getElementById('step-3-next');

  if (nameInput && step3Next) {
    var emailInput = document.getElementById('guest-email');
    var phoneInput = document.getElementById('guest-phone');
    var countryInput = document.getElementById('guest-country');
    var arrivalInput = document.getElementById('guest-arrival');
    var accessInput = document.getElementById('guest-accessibility');
    var bedInput = document.getElementById('guest-bed-pref');
    var notesInput = document.getElementById('guest-instructions');
    var checkboxes = document.querySelectorAll('input[name="special-requests"]');

    nameInput.value = state.guestName;
    emailInput.value = state.email;
    phoneInput.value = state.phone;
    countryInput.value = state.country;
    arrivalInput.value = state.arrivalTime;
    accessInput.value = state.accessibility;
    bedInput.value = state.bedPreference;
    notesInput.value = state.instructions;

    for (var i = 0; i < checkboxes.length; i++) {
      for (var j = 0; j < state.specialRequests.length; j++) {
        if (checkboxes[i].value === state.specialRequests[j]) {
          checkboxes[i].checked = true;
        }
      }
    }

    function saveStep3() {
      state.guestName = nameInput.value.trim();
      state.email = emailInput.value.trim();
      state.phone = phoneInput.value.trim();
      state.country = countryInput.value.trim();
      state.arrivalTime = arrivalInput.value;
      state.accessibility = accessInput.value;
      state.bedPreference = bedInput.value;
      state.instructions = notesInput.value.trim();

      var reqs = [];
      state.wantsBreakfast = false;
      for (var i = 0; i < checkboxes.length; i++) {
        if (checkboxes[i].checked) {
          reqs.push(checkboxes[i].value);
          if (checkboxes[i].value === 'Vegetarian meal') {
            state.wantsBreakfast = true;
          }
        }
      }
      state.specialRequests = reqs;
      saveDraft(state);
    }

    step3Prev.addEventListener('click', function () {
      saveStep3();
      window.location.href = 'booking-room.html';
    });

    step3Next.addEventListener('click', function () {
      saveStep3();
      if (state.guestName.length < 2) {
        showToast('Please enter your full name.', 'error');
        return;
      }
      if (!isValidEmail(state.email)) {
        showToast('Please enter a valid email address.', 'error');
        return;
      }
      if (!isValidPhone(state.phone)) {
        showToast('Please enter a valid phone number.', 'error');
        return;
      }
      if (!state.country) {
        showToast('Please enter your country.', 'error');
        return;
      }
      window.location.href = 'booking-review.html';
    });
  }

  var reviewBox = document.getElementById('review-content-mount');
  var confirmBtn = document.getElementById('btn-confirm-booking');

  if (reviewBox && confirmBtn) {
    if (!state.guestName || !state.email) {
      window.location.href = 'booking-guest.html';
      return;
    }

    var room = getRoomById(state.roomId) || getRooms()[0];
    var price = calculatePriceBreakdown(room.id, state.checkIn, state.checkOut, state.numberOfRooms, state.adults, state.children, state.wantsBreakfast);
    var reqText = state.specialRequests.length > 0 ? state.specialRequests.join(', ') : 'None';

    var html = '<div style="background: var(--bg-cream); border: 1px solid var(--border-color); padding: 20px; margin-bottom: 20px;">';
    html += '<p><strong>Guest:</strong> ' + escapeHtml(state.guestName) + ' (' + escapeHtml(state.email) + ')</p>';
    html += '<p><strong>Phone:</strong> ' + escapeHtml(state.phone) + ' | <strong>Country:</strong> ' + escapeHtml(state.country) + '</p>';
    html += '<p><strong>Room:</strong> ' + escapeHtml(room.name) + ' &times; ' + state.numberOfRooms + '</p>';
    html += '<p><strong>Dates:</strong> ' + formatDisplayDate(state.checkIn) + ' to ' + formatDisplayDate(state.checkOut) + ' (' + price.nights + ' nights)</p>';
    html += '<p><strong>Special Requests:</strong> ' + escapeHtml(reqText) + '</p>';
    html += '<p style="margin-top: 10px; font-size: 1.2rem;"><strong>Total: ' + formatCurrency(price.finalTotal) + '</strong></p>';
    html += '</div>';
    reviewBox.innerHTML = html;

    document.getElementById('step-4-prev').addEventListener('click', function () {
      window.location.href = 'booking-guest.html';
    });

    var agreeBox = document.getElementById('agreement-checkbox');
    agreeBox.addEventListener('change', function () {
      confirmBtn.disabled = !this.checked;
    });

    confirmBtn.addEventListener('click', function () {
      var bookingId = 'HTL-' + Math.floor(100000 + Math.random() * 900000);
      var newBooking = {
        bookingId: bookingId,
        guestName: state.guestName,
        email: state.email,
        phone: state.phone,
        country: state.country,
        roomId: room.id,
        roomName: room.name,
        checkIn: state.checkIn,
        checkOut: state.checkOut,
        adults: state.adults,
        children: state.children,
        numberOfRooms: state.numberOfRooms,
        arrivalTime: state.arrivalTime,
        specialRequests: state.specialRequests,
        instructions: state.instructions,
        nights: price.nights,
        subtotal: price.roomSubtotal,
        discount: price.discountAmount,
        extraGuestCharges: price.extraGuestCharges,
        breakfastCharges: price.breakfastCharges,
        taxes: price.taxAmount,
        total: price.finalTotal,
        status: 'Confirmed',
        createdAt: getDateStringOffset(0)
      };

      addBooking(newBooking);
      sessionStorage.setItem('hotelora_last_confirmed_id', bookingId);
      sessionStorage.removeItem(DRAFT_KEY);
      window.location.href = 'confirmation.html?bookingId=' + bookingId;
    });
  }

  updateSummary();
});
