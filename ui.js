/* ================================================================
   Quantum Mail — UI helpers
   Loader, theme, toast, sidebar collapse, keyboard, sidebar render
   ================================================================ */

/* ---------- THEME ---------- */
(function applyTheme(){
  const saved = localStorage.getItem("theme");
  // legacy support: previous code stored "darkmode" boolean
  const legacy = localStorage.getItem("darkmode");
  if (saved === "light" || legacy === "false") document.body.classList.add("light");
})();

function toggleDark(){
  document.body.classList.toggle("light");
  const isLight = document.body.classList.contains("light");
  localStorage.setItem("theme", isLight ? "light" : "dark");
  localStorage.setItem("darkmode", (!isLight).toString());
  showToast(isLight ? "Light mode enabled" : "Dark mode enabled", "success");
}

/* ---------- LOADER ---------- */
window.addEventListener("load", () => {
  const l = document.getElementById("loader");
  if (l){ setTimeout(() => { l.classList.add("hide"); setTimeout(()=>l.remove(), 500); }, 350); }
});

/* ---------- TOAST ---------- */
function showToast(message, type = "info"){
  let n = document.getElementById("notification");
  if (!n){
    n = document.createElement("div");
    n.id = "notification";
    n.className = "notification";
    document.body.appendChild(n);
  }
  const icons = {
    success: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    error:   '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    info:    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
  };
  n.className = `notification ${type}`;
  n.innerHTML = `<span class="toast-ico">${icons[type]||icons.info}</span><span>${message}</span>`;
  requestAnimationFrame(() => n.classList.add("show"));
  clearTimeout(window.__toastT);
  window.__toastT = setTimeout(() => n.classList.remove("show"), 2800);
}

/* Replace native alerts with toasts (keeps original functions working) */
window.alert = function(msg){
  const m = String(msg).toLowerCase();
  let type = "info";
  if (m.includes("success") || m.includes("sent") || m.includes("registered")) type = "success";
  else if (m.includes("fail") || m.includes("invalid") || m.includes("error") || m.includes("delete")) type = "error";
  showToast(msg, type);
};

/* ---------- SIDEBAR COLLAPSE ---------- */
function toggleSidebar(){
  const app = document.querySelector(".app");
  if (!app) return;
  app.classList.toggle("collapsed");
  localStorage.setItem("sidebarCollapsed", app.classList.contains("collapsed"));
}
(function restoreSidebar(){
  if (localStorage.getItem("sidebarCollapsed") === "true"){
    window.addEventListener("DOMContentLoaded", () => {
      document.querySelector(".app")?.classList.add("collapsed");
    });
  }
})();

/* ---------- KEYBOARD SHORTCUTS ---------- */
document.addEventListener("keydown", (e) => {
  // Cmd/Ctrl+K focuses search
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k"){
    const s = document.getElementById("searchMail");
    if (s){ e.preventDefault(); s.focus(); }
  }
  // "c" opens compose (when not typing)
  if (e.key === "c" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)){
    if (location.pathname.indexOf("compose") === -1 && document.querySelector(".app")){
      window.location = "compose.html";
    }
  }
});

/* ---------- AUTH GUARD ---------- */
(function authGuard(){
  const protectedPages = ["dashboard.html","inbox.html","sent.html","compose.html","mail.html"];
  const here = (location.pathname.split("/").pop() || "").toLowerCase();
  if (protectedPages.includes(here) && !localStorage.getItem("username")){
    location.replace("login.html");
  }
})();

/* ---------- SIDEBAR / TOPBAR INJECTION ---------- */
function initials(name){
  if (!name) return "U";
  return name.trim().slice(0,2).toUpperCase();
}

function renderShell(activeKey){
  const user = localStorage.getItem("username") || "Guest";
  const sidebar = document.querySelector(".sidebar");
  if (sidebar){
    // unread count
    const mails = JSON.parse(localStorage.getItem("mails") || "[]");
    const inboxCount = mails.filter(m => m.to === user && !m.read).length;
    const sentCount = mails.filter(m => m.from === user).length;

    sidebar.innerHTML = `
      <div class="brand-row">
        <div class="brand-mark">Q</div>
        <div class="brand-name-wrap">
          <span class="brand-name">Quantum Mail</span>
          <span class="brand-sub">Secure · Encrypted</span>
        </div>
      </div>

      <a href="compose.html" class="compose-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>
        <span class="label">Compose</span>
      </a>

      <div class="nav-section">
        <div class="nav-label">Mail</div>
        <a href="inbox.html" class="nav-item ${activeKey==='inbox'?'active':''}">
          <span class="icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span>
          <span class="label">Inbox</span>
          ${inboxCount>0?`<span class="badge" id="unreadBadge">${inboxCount}</span>`:`<span class="badge" id="unreadBadge" style="display:none">0</span>`}
        </a>
        <a href="sent.html" class="nav-item ${activeKey==='sent'?'active':''}">
          <span class="icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg></span>
          <span class="label">Sent</span>
          ${sentCount>0?`<span class="badge" style="background:var(--bg-3);color:var(--text-muted)">${sentCount}</span>`:''}
        </a>
        <a href="#" class="nav-item" onclick="showToast('Drafts coming soon','info');return false">
          <span class="icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></span>
          <span class="label">Drafts</span>
        </a>
        <a href="#" class="nav-item" onclick="showToast('Trash coming soon','info');return false">
          <span class="icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg></span>
          <span class="label">Trash</span>
        </a>
      </div>

      <div class="nav-section">
        <div class="nav-label">Workspace</div>
        <a href="dashboard.html" class="nav-item ${activeKey==='dashboard'?'active':''}">
          <span class="icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg></span>
          <span class="label">Dashboard</span>
        </a>
      </div>

      <div class="sidebar-footer">
        <button class="btn btn-ghost" onclick="toggleDark()" style="justify-content:flex-start;padding:9px 12px">
          <span class="icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg></span>
          <span class="label">Toggle theme</span>
        </button>
        <div class="user-chip" onclick="logout()" title="Sign out">
          <div class="avatar">${initials(user)}</div>
          <div class="uname-wrap">
            <div class="uname">${user}</div>
            <div class="uemail">Sign out</div>
          </div>
        </div>
      </div>
    `;
  }

  // Topbar
  const topbar = document.querySelector(".topbar");
  if (topbar){
    topbar.innerHTML = `
      <button class="icon-btn menu-btn" onclick="toggleSidebar()" aria-label="Toggle sidebar">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
      </button>
      <div class="search">
        <span class="search-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span>
        <input id="searchMail" placeholder="Search mail, people, subjects…" onkeyup="searchMail && searchMail()" autocomplete="off"/>
        <kbd>⌘K</kbd>
      </div>
      <div class="topbar-right">
        <button class="icon-btn" title="Notifications" onclick="showToast('No new notifications','info')">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span class="dot"></span>
        </button>
        <button class="icon-btn" title="Toggle theme" onclick="toggleDark()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </button>
        <div class="avatar-sm" title="${user}">${initials(user)}</div>
      </div>
    `;
  }
}
