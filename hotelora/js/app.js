document.addEventListener('DOMContentLoaded', function () {

  var menuBtn = document.getElementById('mobile-menu-btn');
  var mainNav = document.getElementById('main-nav');
  if (menuBtn && mainNav) {
    menuBtn.addEventListener('click', function () {
      mainNav.classList.toggle('show');
    });
  }

  var checkInInput = document.getElementById('search-checkin');
  var checkOutInput = document.getElementById('search-checkout');
  var searchForm = document.getElementById('hero-search-form');

  if (checkInInput && checkOutInput) {
    checkInInput.min = getDateStringOffset(0);
    checkInInput.value = getDateStringOffset(1);
    checkOutInput.min = getDateStringOffset(1);
    checkOutInput.value = getDateStringOffset(3);

    checkInInput.addEventListener('change', function () {
      var d = new Date(checkInInput.value);
      if (!isNaN(d.getTime())) {
        d.setDate(d.getDate() + 1);
        var nextDay = formatDateString(d);
        checkOutInput.min = nextDay;
        if (checkOutInput.value <= checkInInput.value) {
          checkOutInput.value = nextDay;
        }
      }
    });
  }

  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();

      var checkIn = checkInInput.value;
      var checkOut = checkOutInput.value;
      var adults = document.getElementById('search-adults').value;
      var children = document.getElementById('search-children').value;
      var rooms = document.getElementById('search-rooms').value;

      var check = validateDateRange(checkIn, checkOut);
      if (!check.valid) {
        showToast(check.message, 'error');
        return;
      }

      window.location.href = 'rooms.html?checkIn=' + checkIn + '&checkOut=' + checkOut + '&adults=' + adults + '&children=' + children + '&rooms=' + rooms;
    });
  }

  var featuredBox = document.getElementById('featured-rooms-container');
  if (featuredBox) {
    var rooms = getRooms();
    var today = getDateStringOffset(0);
    var tomorrow = getDateStringOffset(1);
    var limit = rooms.length < 3 ? rooms.length : 3;
    var html = '';

    for (var i = 0; i < limit; i++) {
      var room = rooms[i];
      var avail = checkRangeAvailability(room.id, today, tomorrow, 1);
      var badgeClass = avail.available ? 'badge-available' : 'badge-full';
      var badgeText = avail.available ? 'Available' : 'Sold Out';

      html += '<article class="room-card">';
      html += '  <div class="room-card-image-wrap">';
      html += '    <img src="' + room.image + '" alt="' + escapeHtml(room.name) + '" class="room-card-image" />';
      html += '    <div class="room-card-badges"><span class="badge ' + badgeClass + '">' + badgeText + '</span></div>';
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
      html += '      <a href="booking.html?roomId=' + room.id + '" class="btn btn-primary">Book Now</a>';
      html += '    </div>';
      html += '  </div>';
      html += '</article>';
    }

    featuredBox.innerHTML = html;
  }
});
