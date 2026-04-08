const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");

if (menuToggle && navMenu) {
  menuToggle.addEventListener("click", () => {
    navMenu.classList.toggle("active");
  });

  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navMenu.classList.remove("active");
    });
  });
}

const revealElements = document.querySelectorAll(".reveal");

const revealOnScroll = () => {
  const triggerBottom = window.innerHeight * 0.88;

  revealElements.forEach((element) => {
    const elementTop = element.getBoundingClientRect().top;
    if (elementTop < triggerBottom) {
      element.classList.add("visible");
    }
  });
};

window.addEventListener("scroll", revealOnScroll);
window.addEventListener("load", revealOnScroll);

const setBodyScrollLock = (isLocked) => {
  document.body.style.overflow = isLocked ? "hidden" : "";
};

const setupModal = ({ modalId, closeId, openSelector }) => {
  const modal = document.getElementById(modalId);
  const closeButton = document.getElementById(closeId);
  const openButtons = document.querySelectorAll(openSelector);

  if (!modal) {
    return { modal: null, open: () => {}, close: () => {} };
  }

  const open = () => {
    modal.classList.add("active");
    setBodyScrollLock(true);
  };

  const close = () => {
    modal.classList.remove("active");
    if (!document.querySelector(".modal-overlay.active")) {
      setBodyScrollLock(false);
    }
  };

  openButtons.forEach((button) => button.addEventListener("click", open));
  if (closeButton) closeButton.addEventListener("click", close);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });

  return { modal, open, close };
};

const registerModalApi = setupModal({ modalId: "registerModal", closeId: "closeModal", openSelector: ".open-register-modal" });
const buyModalApi = setupModal({ modalId: "buyModal", closeId: "closeBuyModal", openSelector: ".open-buy-modal" });
const loginModalApi = setupModal({ modalId: "loginModal", closeId: "closeLoginModal", openSelector: ".open-login-modal" });

const normalizePhoneFields = () => {
  document.querySelectorAll('input[inputmode="tel"]').forEach((input) => {
    input.addEventListener("input", () => {
      input.value = input.value.replace(/[^0-9+\s()-]/g, "").slice(0, 25);
    });
  });
};
normalizePhoneFields();

const submitNetlifyForm = async (form) => {
  const formData = new FormData(form);
  const body = new URLSearchParams();

  for (const [key, value] of formData.entries()) {
    if (value instanceof File) continue;
    body.append(key, value);
  }

  const response = await fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });

  if (!response.ok) {
    throw new Error('No se pudo enviar el formulario. Inténtalo de nuevo.');
  }
};

const wireFormSuccess = ({ formId, successId }) => {
  const form = document.getElementById(formId);
  const successBox = document.getElementById(successId);
  if (!form || !successBox) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const submitButton = form.querySelector('[type="submit"]');
    const previousText = submitButton?.textContent || '';
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Enviando...';
    }

    try {
      await submitNetlifyForm(form);
      form.style.display = 'none';
      successBox.classList.add('active');
      form.reset();
    } catch (error) {
      alert(error.message || 'No se pudo enviar el formulario.');
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = previousText;
      }
    }
  });
};
wireFormSuccess({ formId: 'downloadForm', successId: 'downloadSuccess' });
wireFormSuccess({ formId: 'buyForm', successId: 'buySuccess' });

const maskValue = (rawValue) => {
  const compact = String(rawValue || "").replace(/\s+/g, "");
  if (!compact) return "••• ••• ••••";
  if (compact.length <= 10) return "••• ••• ••••";
  if (compact.length <= 18) return "••• ••• ••••••••••••";
  return "••• ••• •••••••••••• •";
};

const paymentState = { loaded: false, raw: null };

const applyPaymentData = (data, reveal = false) => {
  document.querySelectorAll(".payment-info-box").forEach((box) => {
    box.classList.remove("loading");
    const field = (name) => box.querySelector(`[data-payment-field="${name}"]`);
    if (field("bankName")) field("bankName").textContent = data.bankName || "No disponible";
    if (field("beneficiary")) field("beneficiary").textContent = reveal ? (data.beneficiary || "No disponible") : "Protegido";
    if (field("accountMasked")) field("accountMasked").textContent = reveal ? (data.accountNumber || "No disponible") : maskValue(data.accountNumber);
    if (field("clabeMasked")) field("clabeMasked").textContent = reveal ? (data.clabe || "No disponible") : maskValue(data.clabe);
  });

  document.querySelectorAll('[data-payment-link="card"]').forEach((link) => {
    if (data.cardUrl) link.href = data.cardUrl;
  });
};

const fetchPaymentData = async () => {
  if (paymentState.loaded) return paymentState.raw;
  document.querySelectorAll('.payment-info-box').forEach((box) => box.classList.add('loading'));
  const response = await fetch('/api/public/payment-info', { headers: { 'Accept': 'application/json' } });
  if (!response.ok) throw new Error('No se pudo cargar la información de pago');
  const data = await response.json();
  paymentState.loaded = true;
  paymentState.raw = data;
  applyPaymentData(data, false);
  return data;
};

const configureSensitiveDataToggle = () => {
  document.querySelectorAll('.sensitive-toggle').forEach((button) => {
    let isVisible = false;
    button.addEventListener('click', async () => {
      try {
        const data = await fetchPaymentData();
        isVisible = !isVisible;
        applyPaymentData(data, isVisible);
        button.textContent = isVisible ? (button.dataset.labelHide || 'Ocultar datos bancarios') : (button.dataset.labelShow || 'Mostrar datos bancarios');
      } catch (error) {
        alert(error.message || 'No se pudieron cargar los datos bancarios.');
      }
    });
  });
};
configureSensitiveDataToggle();
fetchPaymentData().catch(() => {});

const authStatus = document.getElementById('authStatus');
const setAuthStatus = (message, isError = false) => {
  if (!authStatus) return;
  authStatus.textContent = message;
  authStatus.className = `auth-status active ${isError ? 'error' : 'success'}`;
};

const authTabs = document.querySelectorAll('.auth-tab');
authTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    authTabs.forEach((node) => node.classList.remove('active'));
    document.querySelectorAll('.auth-panel').forEach((panel) => panel.classList.remove('active'));
    tab.classList.add('active');
    const mode = tab.dataset.authTab;
    document.getElementById(mode === 'login' ? 'authLoginPanel' : 'authRegisterPanel')?.classList.add('active');
    if (authStatus) authStatus.className = 'auth-status';
  });
});

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!loginForm.reportValidity()) return;
    const payload = Object.fromEntries(new FormData(loginForm).entries());
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'No se pudo iniciar sesión');
      localStorage.setItem('comercia_token', data.token);
      window.location.href = 'dashboard.html';
    } catch (error) {
      setAuthStatus(error.message || 'No se pudo iniciar sesión.', true);
    }
  });
}

const accountForm = document.getElementById('accountForm');
if (accountForm) {
  accountForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!accountForm.reportValidity()) return;
    const payload = Object.fromEntries(new FormData(accountForm).entries());
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'No se pudo crear la cuenta');
      setAuthStatus('Cuenta creada correctamente. Ahora ya puedes iniciar sesión con tu usuario y contraseña.');
      document.querySelector('[data-auth-tab="login"]')?.click();
      const loginUser = document.getElementById('loginUsuario');
      if (loginUser) loginUser.value = payload.username;
      accountForm.reset();
    } catch (error) {
      setAuthStatus(error.message || 'No se pudo crear la cuenta.', true);
    }
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    [registerModalApi, buyModalApi, loginModalApi].forEach((modalApi) => modalApi.close());
  }
});
