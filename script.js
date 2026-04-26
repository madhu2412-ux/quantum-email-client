/* ================================================================
   Quantum Mail — Core logic
   Preserves all original functionality:
   register, login, logout, encrypt/decrypt, sendMail, deleteMail,
   searchMail, dark mode, EmailJS integration, localStorage.
   ================================================================ */

// EMAILJS INIT (guarded — only if SDK loaded)
(function(){
  if (typeof emailjs !== "undefined"){
    try { emailjs.init("mUJgAsjzIE_E8uFwQ"); } catch(e){}
  }
})();

/* ---------------- AUTH ---------------- */
function register(){
  const user = document.getElementById("regUser").value.trim();
  const pass = document.getElementById("regPass").value;
  if (!user || !pass){ showToast("Please fill all fields","error"); return; }

  const users = JSON.parse(localStorage.getItem("users")) || [];
  if (users.some(u => u.username === user)){
    showToast("Username already exists","error"); return;
  }
  users.push({ username:user, password:pass });
  localStorage.setItem("users", JSON.stringify(users));
  showToast("Account created — redirecting…","success");
  setTimeout(() => window.location = "login.html", 900);
}

function login(){
  const user = document.getElementById("username").value.trim();
  const pass = document.getElementById("password").value;
  const users = JSON.parse(localStorage.getItem("users")) || [];
  const valid = users.some(u => u.username === user && u.password === pass);

  if (valid){
    localStorage.setItem("username", user);
    showToast("Welcome back, " + user, "success");
    setTimeout(() => window.location = "dashboard.html", 600);
  } else {
    const err = document.getElementById("error");
    if (err) err.innerText = "Invalid username or password";
    showToast("Invalid login","error");
  }
}

function logout(){
  localStorage.removeItem("username");
  window.location = "login.html";
}

/* Show username on welcome elements */
window.addEventListener("DOMContentLoaded", () => {
  const w = document.getElementById("welcome");
  if (w){
    const u = localStorage.getItem("username") || "Guest";
    w.innerText = "Welcome back, " + u;
  }
});

/* ---------------- CRYPTO (base64 demo, same as original) ---------------- */
function encrypt(text){ return btoa(unescape(encodeURIComponent(text))); }
function decrypt(text){
  try { return decodeURIComponent(escape(atob(text))); }
  catch(e){ try { return atob(text); } catch(_){ return text; } }
}

/* ---------------- COMPOSE / SEND ---------------- */
function sendMail(){
  const to = document.getElementById("to").value.trim();
  const subject = document.getElementById("subject").value.trim();
  const message = document.getElementById("message").value;
  const sender = localStorage.getItem("username") || "guest";

  if (!to || !subject || !message){
    showToast("Please fill all fields","error"); return;
  }

  const sendBtn = document.getElementById("sendBtn");
  if (sendBtn){ sendBtn.disabled = true; sendBtn.innerHTML = '<span class="loader-circle" style="width:14px;height:14px;border-width:2px"></span> Sending…'; }

  const time = new Date().toLocaleString();
  const params = { from_name:sender, to_email:to, subject:subject, message:message };

  const finish = (ok) => {
    // STORE LOCALLY (always, like original)
    const mails = JSON.parse(localStorage.getItem("mails")) || [];
    mails.push({
      from:sender, to:to,
      subject:encrypt(subject),
      message:encrypt(message),
      time:time, read:false
    });
    localStorage.setItem("mails", JSON.stringify(mails));

    if (ok) showToast("Email sent successfully","success");
    else showToast("Email saved locally (network error)","error");

    setTimeout(() => window.location = "sent.html", 900);
  };

  if (typeof emailjs !== "undefined"){
    emailjs.send("service_58e9bzq","template_p8sjwei",params)
      .then(() => finish(true))
      .catch((err) => { console.log("FAILED",err); finish(false); });
  } else {
    finish(false);
  }
}

/* ---------------- LIST RENDERING ---------------- */
function fmtTime(t){
  if (!t) return "—";
  const d = new Date(t);
  if (isNaN(d.getTime())) return t;
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return d.toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" });
  const diff = (now - d) / 86400000;
  if (diff < 7) return d.toLocaleDateString([], { weekday:"short" });
  return d.toLocaleDateString([], { month:"short", day:"numeric" });
}

function safeDecrypt(s){ return decrypt(s || ""); }

function renderMailList(mode){ // mode: "inbox" | "sent"
  const container = document.getElementById("emails") || document.getElementById("sentMails");
  if (!container) return;

  const user = localStorage.getItem("username");
  const mails = JSON.parse(localStorage.getItem("mails")) || [];

  // Build list with original indices preserved (so deleteMail keeps working)
  const filtered = mails
    .map((m,i) => ({ ...m, _idx:i }))
    .filter(m => mode === "sent" ? m.from === user : m.to === user)
    .reverse();

  if (filtered.length === 0){
    container.innerHTML = `
      <div class="empty">
        <div class="ico">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
        </div>
        <h4>${mode === "sent" ? "No sent mail yet" : "Your inbox is empty"}</h4>
        <p>${mode === "sent" ? "Messages you send will appear here." : "When you receive a message, it'll show up here."}</p>
      </div>`;
    return;
  }

  let html = "";
  filtered.forEach((m, listIdx) => {
    const subject = safeDecrypt(m.subject) || "(no subject)";
    const preview = safeDecrypt(m.message).replace(/\s+/g," ").slice(0, 90);
    const who = mode === "sent" ? m.to : m.from;
    const unread = mode === "inbox" && !m.read;
    html += `
      <div class="mail-card ${unread ? 'unread':''} ${listIdx===0?'active':''}"
           data-idx="${m._idx}" data-list="${listIdx}"
           onclick="openMail(${m._idx}, '${mode}')">
        <div class="mail-avatar">${(who||'?').slice(0,1).toUpperCase()}</div>
        <div class="mail-body">
          <div class="mail-row1">
            <span class="from">${mode==='sent' ? 'To: ' : ''}${escapeHtml(who||'Unknown')}</span>
            <span class="time">${fmtTime(m.time)}</span>
          </div>
          <div class="subject">${escapeHtml(subject)}</div>
          <div class="preview">${escapeHtml(preview) || '—'}</div>
        </div>
        ${unread ? '<span class="unread-dot"></span>' : ''}
      </div>`;
  });
  container.innerHTML = html;

  // Auto open first message
  if (filtered.length){
    openMail(filtered[0]._idx, mode);
  }
}

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
}

function openMail(idx, mode){
  const mails = JSON.parse(localStorage.getItem("mails")) || [];
  const m = mails[idx];
  if (!m) return;

  // Mark as read for inbox
  if (mode === "inbox" && !m.read){
    mails[idx].read = true;
    localStorage.setItem("mails", JSON.stringify(mails));
    // update badge
    const user = localStorage.getItem("username");
    const unread = mails.filter(x => x.to === user && !x.read).length;
    const b = document.getElementById("unreadBadge");
    if (b){ b.innerText = unread; b.style.display = unread ? "" : "none"; }
  }

  // Active state
  document.querySelectorAll(".mail-card").forEach(c => c.classList.remove("active"));
  const card = document.querySelector(`.mail-card[data-idx="${idx}"]`);
  if (card){ card.classList.add("active"); card.classList.remove("unread"); card.querySelector(".unread-dot")?.remove(); }

  const panel = document.getElementById("preview");
  if (!panel) return;
  const subject = safeDecrypt(m.subject) || "(no subject)";
  const body = safeDecrypt(m.message);
  panel.innerHTML = `
    <div class="preview-header">
      <div class="mail-avatar">${(m.from||'?').slice(0,1).toUpperCase()}</div>
      <div class="preview-meta">
        <h2>${escapeHtml(subject)}</h2>
        <div class="from-line"><b>${escapeHtml(m.from||'Unknown')}</b> &nbsp;→&nbsp; ${escapeHtml(m.to||'')}</div>
        <div class="time-line">${escapeHtml(m.time||'')}</div>
      </div>
      <div class="preview-actions">
        <button class="icon-btn" title="Reply" onclick="replyTo('${escapeHtml(m.from)}','${escapeHtml(subject)}')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>
        </button>
        <button class="icon-btn btn-danger" title="Delete" onclick="deleteMail(${idx})">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg>
        </button>
      </div>
    </div>
    <div class="preview-body">${escapeHtml(body)}</div>
  `;

  // mobile: show preview
  document.querySelector(".inbox-split")?.classList.add("show-preview");
}

function replyTo(to, subject){
  sessionStorage.setItem("draft", JSON.stringify({ to, subject: "Re: " + subject.replace(/^Re:\s*/i,"") }));
  window.location = "compose.html";
}

/* ---------------- DELETE ---------------- */
function deleteMail(i){
  const mails = JSON.parse(localStorage.getItem("mails")) || [];
  mails.splice(i, 1);
  localStorage.setItem("mails", JSON.stringify(mails));
  showToast("Mail deleted","success");
  setTimeout(() => location.reload(), 500);
}

/* ---------------- SEARCH ---------------- */
function searchMail(){
  const input = (document.getElementById("searchMail")?.value || "").toLowerCase();
  document.querySelectorAll(".mail-card").forEach(card => {
    const text = card.innerText.toLowerCase();
    card.style.display = text.includes(input) ? "" : "none";
  });
}

/* ---------------- AUTO BOOT ---------------- */
window.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (typeof renderShell === "function" && document.querySelector(".sidebar")){
    renderShell(page);
  }
  if (page === "inbox"){
    // simple skeleton then render
    const el = document.getElementById("emails");
    if (el){
      el.innerHTML = Array(4).fill('<div class="sk-card"><div class="skeleton sk-avatar"></div><div class="sk-lines"><div class="skeleton sk-line w40"></div><div class="skeleton sk-line w70"></div><div class="skeleton sk-line w90"></div></div></div>').join("");
      setTimeout(() => renderMailList("inbox"), 350);
    }
  }
  if (page === "sent"){
    const el = document.getElementById("sentMails");
    if (el){
      el.innerHTML = Array(4).fill('<div class="sk-card"><div class="skeleton sk-avatar"></div><div class="sk-lines"><div class="skeleton sk-line w40"></div><div class="skeleton sk-line w70"></div><div class="skeleton sk-line w90"></div></div></div>').join("");
      setTimeout(() => renderMailList("sent"), 350);
    }
  }
  if (page === "compose"){
    const draft = sessionStorage.getItem("draft");
    if (draft){
      try {
        const d = JSON.parse(draft);
        if (d.to) document.getElementById("to").value = d.to;
        if (d.subject) document.getElementById("subject").value = d.subject;
      } catch(e){}
      sessionStorage.removeItem("draft");
    }
  }
  if (page === "dashboard"){
    renderDashboard();
  }
});

/* ---------------- DASHBOARD ---------------- */
function renderDashboard(){
  const user = localStorage.getItem("username");
  const mails = JSON.parse(localStorage.getItem("mails")) || [];
  const inbox = mails.filter(m => m.to === user);
  const sent = mails.filter(m => m.from === user);
  const unread = inbox.filter(m => !m.read).length;
  const set = (id,v) => { const e = document.getElementById(id); if (e) e.innerText = v; };
  set("statInbox", inbox.length);
  set("statSent", sent.length);
  set("statUnread", unread);
  set("statContacts", new Set([...inbox.map(m=>m.from), ...sent.map(m=>m.to)]).size);
}
