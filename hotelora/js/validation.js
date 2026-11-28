function escapeHtml(str) {
  if (str === null || str === undefined) {
    return '';
  }
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isValidEmail(email) {
  if (!email) return false;
  var text = email.trim();
  var atIndex = text.indexOf('@');
  var dotIndex = text.lastIndexOf('.');
  return atIndex > 0 && dotIndex > atIndex + 1 && text.indexOf(' ') === -1;
}

function isValidPhone(phone) {
  if (!phone) return false;
  var digits = 0;
  for (var i = 0; i < phone.length; i++) {
    var c = phone.charAt(i);
    if (c >= '0' && c <= '9') {
      digits++;
    }
  }
  return digits >= 7;
}

function validateDateRange(checkInStr, checkOutStr) {
  if (!checkInStr || !checkOutStr) {
    return { valid: false, message: 'Please select check-in and check-out dates.' };
  }

  var checkIn = new Date(checkInStr);
  var checkOut = new Date(checkOutStr);
  var today = new Date();

  checkIn.setHours(0, 0, 0, 0);
  checkOut.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  if (checkIn < today) {
    return { valid: false, message: 'Check-in date cannot be earlier than today.' };
  }
  if (checkOut <= checkIn) {
    return { valid: false, message: 'Check-out date must be after the check-in date.' };
  }

  var nights = Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  if (nights > 60) {
    return { valid: false, message: 'Maximum stay is 60 nights.' };
  }

  return { valid: true, nights: nights };
}

function formatCurrency(amount) {
  var num = Number(amount);
  if (isNaN(num)) num = 0;
  return `$${num.toFixed(2)}`;
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return 'N/A';
  var d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return dateStr;
  return d.toDateString();
}

function getQueryParam(name) {
  var params = new URLSearchParams(window.location.search);
  return params.get(name) || '';
}

function showToast(message, type) {
  if (!type) type = 'info';

  var container = document.getElementById('hotelora-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'hotelora-toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  var toast = document.createElement('div');
  toast.className = `toast-item toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(function () {
    toast.remove();
  }, 3000);
}
