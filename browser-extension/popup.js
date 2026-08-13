// PhishGuard AI Extension Logic
const API_BASE = 'http://localhost:8080';

document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements
  const userBadge = document.getElementById('userBadge');
  const userEmail = document.getElementById('userEmail');
  const logoutBtn = document.getElementById('logoutBtn');
  const alertBox = document.getElementById('alertBox');

  const loginView = document.getElementById('loginView');
  const scanView = document.getElementById('scanView');

  const loginForm = document.getElementById('loginForm');
  const loginEmail = document.getElementById('loginEmail');
  const loginPassword = document.getElementById('loginPassword');
  const loginBtn = document.getElementById('loginBtn');

  const unsupportedBanner = document.getElementById('unsupportedBanner');
  const targetCard = document.getElementById('targetCard');
  const targetDomain = document.getElementById('targetDomain');
  const targetFullUrl = document.getElementById('targetFullUrl');

  const scanBtn = document.getElementById('scanBtn');
  const loadingState = document.getElementById('loadingState');
  const resultCard = document.getElementById('resultCard');

  const resultBadge = document.getElementById('resultBadge');
  const riskScore = document.getElementById('riskScore');
  const confidenceVal = document.getElementById('confidenceVal');
  const modelVal = document.getElementById('modelVal');
  const recommendationVal = document.getElementById('recommendationVal');

  const openDashboardBtn = document.getElementById('openDashboardBtn');

  let currentTabUrl = '';

  // Utility: Show Alert
  function showAlert(msg, type = 'danger') {
    alertBox.textContent = msg;
    alertBox.className = `alert-box alert-${type}`;
    alertBox.classList.remove('hidden');
  }

  function hideAlert() {
    alertBox.classList.add('hidden');
  }

  // Storage Helpers
  function getStoredToken() {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['jwt_token', 'user_email'], (res) => {
          resolve(res);
        });
      } else {
        // Fallback for standalone dev
        resolve({
          jwt_token: localStorage.getItem('jwt_token'),
          user_email: localStorage.getItem('user_email'),
        });
      }
    });
  }

  function saveStoredToken(token, email) {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ jwt_token: token, user_email: email }, resolve);
      } else {
        localStorage.setItem('jwt_token', token);
        localStorage.setItem('user_email', email);
        resolve();
      }
    });
  }

  function clearStoredToken() {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.remove(['jwt_token', 'user_email'], resolve);
      } else {
        localStorage.removeItem('jwt_token');
        localStorage.removeItem('user_email');
        resolve();
      }
    });
  }

  // Initialize View
  async function init() {
    hideAlert();
    const stored = await getStoredToken();

    if (stored && stored.jwt_token) {
      userBadge.classList.remove('hidden');
      userEmail.textContent = stored.user_email || 'Authenticated User';
      loginView.classList.add('hidden');
      scanView.classList.remove('hidden');

      detectCurrentTab();
    } else {
      userBadge.classList.add('hidden');
      loginView.classList.remove('hidden');
      scanView.classList.add('hidden');
    }
  }

  // Get Active Tab URL
  function detectCurrentTab() {
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs && tabs.length > 0 && tabs[0].url) {
          processTabUrl(tabs[0].url);
        } else {
          showUnsupportedPage();
        }
      });
    } else {
      // Mock for browser testing
      processTabUrl('https://www.google.com');
    }
  }

  function processTabUrl(url) {
    currentTabUrl = url;

    // Check unsupported URL schemes
    if (
      !url ||
      url.startsWith('chrome://') ||
      url.startsWith('chrome-extension://') ||
      url.startsWith('edge://') ||
      url.startsWith('about:') ||
      url.startsWith('file://') ||
      url.includes('chrome.google.com/webstore')
    ) {
      showUnsupportedPage();
      return;
    }

    try {
      const parsed = new URL(url);
      targetDomain.textContent = parsed.hostname || parsed.host || 'Active Website';
      targetFullUrl.textContent = url;

      unsupportedBanner.classList.add('hidden');
      targetCard.classList.remove('hidden');
    } catch (e) {
      showUnsupportedPage();
    }
  }

  function showUnsupportedPage() {
    unsupportedBanner.classList.remove('hidden');
    targetCard.classList.add('hidden');
    resultCard.classList.add('hidden');
  }

  // Handle Login
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();

    const email = loginEmail.value.trim();
    const password = loginPassword.value.trim();

    if (!email || !password) {
      showAlert('Please enter both email and password.');
      return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = 'Signing in...';

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error('Invalid email or password.');
        } else {
          throw new Error(`Authentication failed (${res.status}).`);
        }
      }

      const data = await res.json();
      if (!data.token) {
        throw new Error('No authentication token returned.');
      }

      await saveStoredToken(data.token, data.user?.email || email);
      showAlert('Login successful!', 'success');
      setTimeout(() => init(), 400);

    } catch (err) {
      console.warn('Login error:', err);
      if (err.name === 'TypeError' || err.message.includes('fetch')) {
        showAlert('PhishGuard server unavailable. Check Gateway port 8080.');
      } else {
        showAlert(err.message || 'Login failed.');
      }
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = 'Sign In';
    }
  });

  // Handle Logout
  logoutBtn.addEventListener('click', async () => {
    await clearStoredToken();
    init();
  });

  // Handle Scan Current Website
  scanBtn.addEventListener('click', async () => {
    hideAlert();
    if (!currentTabUrl) return;

    const stored = await getStoredToken();
    if (!stored || !stored.jwt_token) {
      showAlert('Please sign in to PhishGuard.');
      init();
      return;
    }

    // UI Loading State
    scanBtn.disabled = true;
    loadingState.classList.remove('hidden');
    resultCard.classList.add('hidden');

    try {
      const res = await fetch(`${API_BASE}/api/phishing/detect`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${stored.jwt_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: currentTabUrl }),
      });

      if (res.status === 401) {
        await clearStoredToken();
        showAlert('Session expired. Please sign in again.');
        setTimeout(() => init(), 1200);
        return;
      }

      if (res.status === 403) {
        showAlert('Your account has been suspended or access denied.', 'danger');
        return;
      }

      if (!res.ok) {
        throw new Error(`Unable to obtain a result from the Random Forest detection service (${res.status}).`);
      }

      const data = await res.json();
      renderScanResult(data);

    } catch (err) {
      console.warn('Scan error:', err);
      resultCard.classList.add('hidden');
      showAlert('Scan unavailable. Unable to obtain a result from the Random Forest detection service.', 'danger');
    } finally {
      scanBtn.disabled = false;
      loadingState.classList.add('hidden');
    }
  });

  // Render Result Card
  function renderScanResult(data) {
    if (!data) return;
    resultCard.classList.remove('hidden');

    // Risk Score directly from backend
    const score = data.riskScore !== undefined && data.riskScore !== null ? Math.round(data.riskScore) : 0;
    riskScore.textContent = score;

    // Classification directly from backend result/riskLevel/isPhishing
    const resType = (data.result || data.riskLevel || '').toUpperCase();
    const isPhishing = resType === 'PHISHING' || resType === 'CRITICAL' || data.isPhishing === true;
    const isSuspicious = resType === 'SUSPICIOUS' || resType === 'HIGH' || resType === 'MEDIUM';

    if (isPhishing) {
      resultBadge.textContent = 'PHISHING';
      resultBadge.className = 'result-badge badge-phishing';
    } else if (isSuspicious) {
      resultBadge.textContent = 'SUSPICIOUS';
      resultBadge.className = 'result-badge badge-suspicious';
    } else {
      resultBadge.textContent = 'SAFE';
      resultBadge.className = 'result-badge badge-safe';
    }

    // Confidence directly from backend
    if (data.confidence !== undefined && data.confidence !== null && data.confidence > 0) {
      const confNum = typeof data.confidence === 'number' ? data.confidence : parseFloat(data.confidence);
      if (!isNaN(confNum)) {
        const displayPct = confNum <= 1 ? (confNum * 100).toFixed(1) : confNum.toFixed(1);
        confidenceVal.textContent = `${displayPct}%`;
      } else {
        confidenceVal.textContent = `${data.confidence}`;
      }
    } else {
      confidenceVal.textContent = 'N/A';
    }

    // Model Label
    if (modelVal) {
      modelVal.textContent = 'Random Forest';
    }

    // Recommendation directly from backend or model-specific message
    if (data.recommendation && data.recommendation.trim().length > 0) {
      recommendationVal.textContent = data.recommendation;
    } else {
      if (isPhishing) {
        recommendationVal.textContent = 'This URL is classified as phishing by the Random Forest model.';
      } else if (isSuspicious) {
        recommendationVal.textContent = 'This URL has suspicious characteristics based on Random Forest model analysis.';
      } else {
        recommendationVal.textContent = 'This URL appears safe based on Random Forest model analysis.';
      }
    }
  }

  // Open PhishGuard Dashboard
  openDashboardBtn.addEventListener('click', () => {
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
      chrome.tabs.create({ url: 'http://localhost:8443' });
    } else {
      window.open('http://localhost:8443', '_blank');
    }
  });

  // Run Initialization
  init();
});
