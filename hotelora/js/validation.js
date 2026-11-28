/**
 * HOTELORA - Validation and Helper Functions
 * Basic functions for input validation, formatting, query params, and toast alerts.
 */

// Escape special HTML characters to keep text safe
function escapeHtml(str) {
  if (str === null || str === undefined) {
    return '';
  }
  let text = String(str);
  text = text.replace(/&/g, '&amp;');
  text = text.replace(/</g, '&lt;');
  text = text.replace(/>/g, '&gt;');
  text = text.replace(/"/g, '&quot;');
  text = text.replace(/'/g, '&#039;');
  return text;
}

// Basic email validation
function isValidEmail(email) {
  if (!email) {
    return false;
  }
  let text = String(email).trim();
  let atPos = text.indexOf('@');
  let dotPos = text.lastIndexOf('.');

  if (atPos < 1) {
    return false;
  }
  if (dotPos <= atPos + 1) {
    return false;
  }
  if (dotPos >= text.length - 2) {
    return false;
  }
  if (text.indexOf(' ') !== -1) {
    return false;
  }
  return true;
}

// Basic phone validation (7 to 15 digits)
function isValidPhone(phone) {
  if (!phone) {
    return false;
  }
  let str = String(phone);
  let digits = '';

  for (let i = 0; i < str.length; i++) {
    let ch = str.charAt(i);
    if (ch >= '0' && ch <= '9') {
      digits += ch;
    } else if (ch !== ' ' && ch !== '-' && ch !== '(' && ch !== ')' && ch !== '+') {
      return false;
    }
  }

  return digits.length >= 7 && digits.length <= 15;
}

// Check if a date string is valid
function isValidDate(dateStr) {
  if (!dateStr) {
    return false;
  }
  let d = new Date(dateStr);
  return !isNaN(d.getTime());
}

// Validate check-in and check-out dates
function validateDateRange(checkInStr, checkOutStr) {
  if (!isValidDate(checkInStr) || !isValidDate(checkOutStr)) {
    return { valid: false, message: 'Please provide valid check-in and check-out dates.' };
  }

  let checkIn = new Date(checkInStr);
  checkIn.setHours(0, 0, 0, 0);

  let checkOut = new Date(checkOutStr);
  checkOut.setHours(0, 0, 0, 0);

  let today = new Date();
  today.setHours(0, 0, 0, 0);

  if (checkIn < today) {
    return { valid: false, message: 'Check-in date cannot be earlier than today.' };
  }

  if (checkOut <= checkIn) {
    return { valid: false, message: 'Check-out date must be after the check-in date.' };
  }

  let diffDays = Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  if (diffDays > 60) {
    return { valid: false, message: 'Reservations are limited to a maximum of 60 nights.' };
  }

  return { valid: true, nights: diffDays };
}

// Format a number as currency (e.g. $120.00)
function formatCurrency(amount, symbol) {
  if (!symbol) {
    symbol = '$';
  }
  let num = Number(amount);
  if (isNaN(num)) {
    num = 0;
  }
  return symbol + num.toFixed(2);
}

// Format a YYYY-MM-DD date string for display
function formatDisplayDate(dateStr) {
  if (!dateStr) {
    return 'N/A';
  }
  let d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) {
    return dateStr;
  }
  return d.toDateString();
}

// Read a query parameter from the page URL (e.g. ?roomId=dlx-02)
function getQueryParam(name) {
  let query = window.location.search;
  if (!query || query.length < 2) {
    return '';
  }
  let pairs = query.substring(1).split('&');
  for (let i = 0; i < pairs.length; i++) {
    let parts = pairs[i].split('=');
    if (decodeURIComponent(parts[0]) === name) {
      return parts[1] ? decodeURIComponent(parts[1].replace(/\+/g, ' ')) : '';
    }
  }
  return '';
}

// Show a small popup toast message on screen
function showToast(message, type, duration) {
  if (!type) {
    type = 'info';
  }
  if (!duration) {
    duration = 3500;
  }

  let container = document.getElementById('hotelora-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'hotelora-toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  let toast = document.createElement('div');
  toast.className = 'toast-item toast-' + type;

  let msgSpan = document.createElement('span');
  msgSpan.className = 'toast-message';
  msgSpan.textContent = message;

  let closeBtn = document.createElement('button');
  closeBtn.className = 'toast-close';
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', function () {
    toast.remove();
  });

  toast.appendChild(msgSpan);
  toast.appendChild(closeBtn);
  container.appendChild(toast);

  setTimeout(function () {
    if (toast.parentNode) {
      toast.remove();
    }
  }, duration);
}
