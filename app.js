/* ============================================================
   app.js — Shared Utilities
   Auth helpers · API wrapper · Toast · Modal · Nav
   ============================================================ */

const BASE_URL = "https://scalable-backend-x81u.onrender.com/api";

// ── Auth Helpers ───────────────────────────────────────────
function getToken() {
  return localStorage.getItem("token");
}

function getUser() {
  const token = getToken();
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload;
  } catch {
    return null;
  }
}

function getRole() {
  const user = getUser();
  return user ? user.role : null;
}

function getUserId() {
  const user = getUser();
  return user ? (user.id || user._id) : null;
}

function requireAuth() {
  if (!getToken()) {
    window.location.href = "index.html";
    return false;
  }
  return true;
}

function logout() {
  localStorage.clear();
  window.location.href = "index.html";
}

// ── API Wrapper ────────────────────────────────────────────
async function api(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let data;
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    const err = new Error(data.message || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

// ── Toast System ───────────────────────────────────────────
(function initToast() {
  const container = document.createElement("div");
  container.id = "toast-container";
  document.body.appendChild(container);
})();

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  const icons = { success: "✓", error: "✕", info: "ℹ" };
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type] ?? "ℹ"}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("hide");
    toast.addEventListener("animationend", () => toast.remove(), { once: true });
  }, 3500);
}

// ── Modal System ───────────────────────────────────────────
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("open");
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove("open");
}

// Close modal on backdrop click
document.addEventListener("click", (e) => {
  if (e.target.classList.contains("modal-backdrop")) {
    e.target.classList.remove("open");
  }
});

// ── Confirmation Dialog ────────────────────────────────────
function showConfirm(message, onConfirm) {
  const existingDialog = document.getElementById("confirm-modal");
  if (existingDialog) existingDialog.remove();

  const modal = document.createElement("div");
  modal.className = "modal-backdrop open";
  modal.id = "confirm-modal";
  modal.innerHTML = `
    <div class="modal confirm-dialog">
      <div class="confirm-icon">⚠️</div>
      <div class="modal-title" style="text-align:center;margin-bottom:8px;">Are you sure?</div>
      <div class="confirm-message">${message}</div>
      <div class="modal-footer" style="justify-content:center;gap:16px;margin-top:24px;padding-top:16px;border-top:1px solid var(--border);">
        <button class="btn btn-ghost" onclick="document.getElementById('confirm-modal').remove()">Cancel</button>
        <button class="btn btn-danger" id="confirm-ok-btn">Confirm</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById("confirm-ok-btn").onclick = () => {
    modal.remove();
    onConfirm();
  };

  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.remove();
  });
}

// ── Format Helpers ─────────────────────────────────────────
function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function roleBadge(role) {
  const map = { admin: "Admin", analyst: "Analyst", viewer: "Viewer" };
  return `<span class="badge badge-${role}">${map[role] ?? role}</span>`;
}

// ── Sidebar Nav Renderer ───────────────────────────────────
function renderSidebar(activePage) {
  const role = getRole();
  const user = getUser();
  if (!role || !user) return;

  const sidebar = document.getElementById("sidebar");
  if (!sidebar) return;

  const navItems = [
    { href: "dashboard.html", icon: "◈", label: "Dashboard",  page: "dashboard", roles: ["admin","analyst","viewer"] },
    { href: "records.html",   icon: "⊞", label: "Records",    page: "records",   roles: ["admin","analyst","viewer"] },
    { href: "users.html",     icon: "⊙", label: "Users",      page: "users",     roles: ["admin"] },
  ];

  const navHTML = navItems
    .filter((item) => item.roles.includes(role))
    .map(
      (item) => `
      <a href="${item.href}" class="sidebar-link ${activePage === item.page ? "active" : ""}">
        <span class="nav-icon">${item.icon}</span>
        <span>${item.label}</span>
      </a>`
    )
    .join("");

  const initials = (user.name || "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  sidebar.innerHTML = `
    <div class="sidebar-logo">
      <div class="sidebar-logo-icon">💰</div>
      <div class="sidebar-logo-text">FinanceOS</div>
    </div>
    <nav class="sidebar-nav">
      ${navHTML}
    </nav>
    <div class="sidebar-footer">
      <div class="user-pill">
        <div class="user-avatar">${initials}</div>
        <div class="user-meta">
          <div class="user-name">${user.name || "User"}</div>
          <div class="user-role-label">${role}</div>
        </div>
      </div>
      <button class="btn btn-ghost" style="width:100%;justify-content:center;" onclick="logout()">
        ⎋ &nbsp;Sign Out
      </button>
    </div>
  `;
}

// ── Loading State for Buttons ──────────────────────────────
function setLoading(btn, loading, text = "") {
  if (loading) {
    btn.disabled = true;
    btn._origText = btn.innerHTML;
    btn.innerHTML = `<span class="spinner"></span> ${text || "Loading…"}`;
  } else {
    btn.disabled = false;
    btn.innerHTML = btn._origText || text;
  }
}

// ── Login ──────────────────────────────────────────────────
async function login() {
  const email    = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  const btn      = document.getElementById("login-btn");
  const errEl    = document.getElementById("login-error");
  errEl.textContent = "";

  if (!email || !password) {
    errEl.textContent = "Please fill in all fields.";
    return;
  }

  setLoading(btn, true, "Signing in…");
  try {
    const data = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem("token", data.data.token);
    showToast("Welcome back! Redirecting…", "success");
    setTimeout(() => (window.location.href = "dashboard.html"), 600);
  } catch (err) {
    errEl.textContent = err.message || "Invalid credentials.";
    setLoading(btn, false);
  }
}

// ── Signup ─────────────────────────────────────────────────
async function signup() {
  const name     = document.getElementById("signup-name").value.trim();
  const email    = document.getElementById("signup-email").value.trim();
  const password = document.getElementById("signup-password").value;
  const btn      = document.getElementById("signup-btn");
  const errEl    = document.getElementById("signup-error");
  errEl.textContent = "";

  if (!name || !email || !password) {
    errEl.textContent = "Please fill in all fields.";
    return;
  }
  if (password.length < 6) {
    errEl.textContent = "Password must be at least 6 characters.";
    return;
  }

  setLoading(btn, true, "Creating account…");
  try {
    await api("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, email, password, role: "viewer" }),
    });
    showToast("Account created! Please sign in.", "success");
    setLoading(btn, false);
    switchTab("login");
  } catch (err) {
    errEl.textContent = err.message || "Signup failed.";
    setLoading(btn, false);
  }
}

// ── Auth Tab Switcher ──────────────────────────────────────
function switchTab(tab) {
  ["login", "signup"].forEach((t) => {
    const panel = document.getElementById(`${t}-panel`);
    const btn   = document.getElementById(`${t}-tab`);
    if (!panel || !btn) return;
    if (t === tab) {
      panel.classList.add("active");
      btn.classList.add("active");
    } else {
      panel.classList.remove("active");
      btn.classList.remove("active");
    }
  });
}

// Allow Enter key on forms
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const loginForm  = document.getElementById("login-panel");
    const signupForm = document.getElementById("signup-panel");
    if (loginForm  && loginForm.classList.contains("active"))  login();
    if (signupForm && signupForm.classList.contains("active")) signup();
  }
});