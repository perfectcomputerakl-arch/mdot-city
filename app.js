const toast = document.getElementById('toast');

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// PIN CODE
function applyPin() {
  const pin = document.getElementById('pinInput').value.trim();

  if (!/^\d{6}$/.test(pin)) {
    showToast('Please enter a valid 6-digit PIN code.');
    return;
  }

  document.getElementById('pinLabel').textContent = pin;
  showToast('PIN saved for this preview.');
}

document.getElementById('applyPin').addEventListener('click', applyPin);

// LOCATION
document.getElementById('locationBtn').addEventListener('click', () => {
  showToast('Location access will be connected in the next stage.');
});

// SEARCH
document.getElementById('searchForm').addEventListener('submit', e => {
  e.preventDefault();

  const q = document.getElementById('searchInput').value.toLowerCase().trim();
  let shown = 0;

  document.querySelectorAll('.shop-card').forEach(card => {
    const match = !q ||
      card.dataset.search.includes(q) ||
      card.innerText.toLowerCase().includes(q);

    card.style.display = match ? 'flex' : 'none';
    if (match) shown++;
  });

  document.getElementById('shops').scrollIntoView({
    behavior: 'smooth'
  });

  showToast(
    shown
      ? `${shown} matching shop preview(s) found.`
      : 'No matching shop in this sample preview.'
  );
});

// CATEGORIES
document.querySelectorAll('.category').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.category').forEach(x =>
      x.classList.remove('selected')
    );

    btn.classList.add('selected');
    document.getElementById('searchInput').value = btn.dataset.category;

    showToast(`${btn.dataset.category} selected.`);
  });
});

// REGISTRATION STYLES
const registrationStyle = document.createElement('style');

registrationStyle.textContent = `
.auth-buttons {
  display:flex;
  gap:10px;
  align-items:center;
  margin-left:10px;
}
.auth-buttons button {
  border:1px solid #c90078;
  background:white;
  color:#c90078;
  padding:10px 16px;
  border-radius:9px;
  font-weight:700;
  cursor:pointer;
}
.auth-buttons .register-btn {
  background:#c90078;
  color:white;
}
.auth-overlay {
  position:fixed;
  inset:0;
  background:rgba(25,10,25,.65);
  display:none;
  align-items:center;
  justify-content:center;
  z-index:9999;
  padding:15px;
  overflow-y:auto;
}
.auth-box {
  width:100%;
  max-width:440px;
  background:white;
  border-radius:18px;
  padding:25px;
  position:relative;
  max-height:90vh;
  overflow-y:auto;
}
.auth-box h2 {
  color:#520044;
  margin:0 0 8px;
}
.auth-box p {
  color:#766b78;
  font-size:14px;
}
.auth-close {
  position:absolute;
  right:15px;
  top:12px;
  border:0;
  background:none;
  font-size:25px;
  cursor:pointer;
}
.auth-tabs {
  display:flex;
  gap:8px;
  margin:18px 0;
}
.auth-tabs button {
  flex:1;
  padding:11px 5px;
  border:1px solid #e8c9dc;
  background:white;
  color:#520044;
  border-radius:8px;
  cursor:pointer;
  font-weight:700;
}
.auth-tabs button.active {
  background:#c90078;
  color:white;
  border-color:#c90078;
}
.auth-box label {
  display:block;
  font-size:13px;
  font-weight:700;
  color:#261329;
  margin:12px 0 5px;
}
.auth-box input {
  box-sizing:border-box;
  width:100%;
  padding:12px;
  border:1px solid #e4d5df;
  border-radius:8px;
  font-size:15px;
}
.auth-submit {
  width:100%;
  margin-top:20px;
  border:0;
  background:#c90078;
  color:white;
  padding:14px;
  border-radius:9px;
  font-size:16px;
  font-weight:700;
  cursor:pointer;
}
.auth-submit:disabled {
  opacity:.6;
  cursor:wait;
}
.auth-message {
  margin-top:12px;
  font-size:14px;
  line-height:1.5;
}
.auth-note {
  font-size:12px !important;
  background:#fff0f8;
  padding:10px;
  border-radius:8px;
}
@media(max-width:600px) {
  .auth-buttons {
    margin:10px 0;
  }
  .auth-box {
    padding:20px;
  }
}
`;

document.head.appendChild(registrationStyle);

// REGISTRATION MODAL
const authOverlay = document.createElement('div');

authOverlay.className = 'auth-overlay';

authOverlay.innerHTML = `
  <div class="auth-box">
    <button class="auth-close" type="button">&times;</button>

    <h2>M-DOT CITY</h2>
    <p>Your City. Your Market. Your Choice.</p>

    <div class="auth-tabs">
      <button type="button" class="active" data-role="customer">
        Customer
      </button>
      <button type="button" data-role="retailer">
        Retailer
      </button>
    </div>

    <form id="registrationForm">

      <label>Full Name *</label>
      <input name="name" required maxlength="100"
        placeholder="Enter your name">

      <label>Email Address</label>
      <input name="email" type="email" maxlength="150"
        placeholder="Enter email address">

      <label>Mobile Number</label>
      <input name="phone" type="tel" inputmode="numeric"
        maxlength="15" placeholder="Enter mobile number">

      <div id="retailerFields" hidden>

        <label>Shop Name *</label>
        <input name="shop_name" maxlength="150"
          placeholder="Enter shop name">

        <label>Shop Address *</label>
        <input name="address" maxlength="500"
          placeholder="Enter complete address">

        <label>City *</label>
        <input name="city" value="Akola" maxlength="100">

        <label>State *</label>
        <input name="state" value="Maharashtra" maxlength="100">

        <label>PIN Code *</label>
        <input name="pincode" inputmode="numeric"
          maxlength="6" placeholder="444001">

        <p class="auth-note">
          Your shop will be visible after admin approval.
        </p>
      </div>

      <label>Password *</label>
      <input name="password" type="password"
        minlength="8" maxlength="128"
        autocomplete="new-password"
        placeholder="Minimum 8 characters" required>

      <div id="authMessage" class="auth-message"></div>

      <button class="auth-submit" type="submit">
        Create Account
      </button>
    </form>
  </div>
`;

document.body.appendChild(authOverlay);

let selectedRole = 'customer';

function openRegistration(role = 'customer') {
  setRole(role);
  authOverlay.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeRegistration() {
  authOverlay.style.display = 'none';
  document.body.style.overflow = '';
}

function setRole(role) {
  selectedRole = role;

  document.querySelectorAll('.auth-tabs button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.role === role);
  });

  const retailerFields = document.getElementById('retailerFields');

  retailerFields.hidden = role !== 'retailer';

  retailerFields.querySelectorAll('input').forEach(input => {
    input.required = role === 'retailer';
  });

  document.getElementById('authMessage').textContent = '';

  document.querySelector('.auth-submit').textContent =
    role === 'retailer'
      ? 'Register Your Shop'
      : 'Create Customer Account';
}

authOverlay.querySelector('.auth-close').addEventListener(
  'click',
  closeRegistration
);

authOverlay.addEventListener('click', e => {
  if (e.target === authOverlay) closeRegistration();
});

authOverlay.querySelectorAll('.auth-tabs button').forEach(btn => {
  btn.addEventListener('click', () => setRole(btn.dataset.role));
});

// ADD LOGIN / REGISTER BUTTONS
const authButtons = document.createElement('div');

authButtons.className = 'auth-buttons';

authButtons.innerHTML = `
  <button type="button" id="customerRegisterBtn">Register</button>
  <button type="button" class="register-btn" id="retailerRegisterBtn">
    Sell With Us
  </button>
`;

document.querySelector('.header').appendChild(authButtons);

document.getElementById('customerRegisterBtn').addEventListener(
  'click',
  () => openRegistration('customer')
);

document.getElementById('retailerRegisterBtn').addEventListener(
  'click',
  () => openRegistration('retailer')
);

// EXISTING SELLER LINKS
document.querySelectorAll('a[href="#seller"]').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    openRegistration('retailer');
  });
});

// REGISTRATION SUBMISSION
document.getElementById('registrationForm').addEventListener(
  'submit',
  async e => {
    e.preventDefault();

    const form = e.currentTarget;
    const submitButton = form.querySelector('.auth-submit');
    const message = document.getElementById('authMessage');

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    if (!data.email.trim() && !data.phone.trim()) {
      message.textContent = 'Enter email or mobile number.';
      return;
    }

    if (data.password.length < 8) {
      message.textContent = 'Password must be at least 8 characters.';
      return;
    }

    if (selectedRole === 'retailer' &&
        !/^\d{6}$/.test(data.pincode)) {
      message.textContent = 'Enter a valid 6-digit PIN code.';
      return;
    }

    const endpoint = selectedRole === 'retailer'
      ? '/api/register/retailer'
      : '/api/register/customer';

    submitButton.disabled = true;
    submitButton.textContent = 'Please wait...';
    message.textContent = 'Submitting registration...';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Registration failed.');
      }

      message.textContent = result.message;
      message.style.color = 'green';

      showToast('Registration successful!');

      form.reset();

      if (selectedRole === 'retailer') {
        setTimeout(closeRegistration, 2500);
      } else {
        setTimeout(closeRegistration, 1800);
      }

    } catch (error) {
      message.textContent = error.message;
      message.style.color = '#c00035';

    } finally {
      submitButton.disabled = false;

      submitButton.textContent =
        selectedRole === 'retailer'
          ? 'Register Your Shop'
          : 'Create Customer Account';
    }
  }
);
