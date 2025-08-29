/* app.js - handles signup/login, dashboards, tasks, proof upload, org review
   Uses relative API endpoints: /api/auth/*, /api/task/*, /api/certificate/*
   Store user + token in localStorage
*/

const API = {
  auth: "/api/auth",
  task: "/api/task",
  cert: "/api/certificate"
};

function saveUser(data) {
  localStorage.setItem("crowdcare_user", JSON.stringify(data.user || data));
  localStorage.setItem("crowdcare_token", data.token || "");
}
function getUser() {
  return JSON.parse(localStorage.getItem("crowdcare_user") || "null");
}
function authHeader() {
  const token = localStorage.getItem("crowdcare_token") || "";
  return token ? { "Authorization": "Bearer " + token } : {};
}
function logout() {
  localStorage.removeItem("crowdcare_user");
  localStorage.removeItem("crowdcare_token");
  window.location.href = "/login.html";
}

/* ------------------ Signup (signup.html) ------------------ */
async function handleSignupForm(e) {
  e.preventDefault();
  const form = new FormData(e.target);
  const payload = Object.fromEntries(form.entries());
  // send to backend route
  const res = await fetch(`${API.auth}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    alert(data.message || "Signup failed");
  } else {
    alert("Signup successful — please login");
    window.location.href = "/login.html";
  }
}

/* ------------------ Login (login.html) ------------------ */
async function handleLoginForm(e) {
  e.preventDefault();
  const form = new FormData(e.target);
  const payload = Object.fromEntries(form.entries());
  const res = await fetch(`${API.auth}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    alert(data.message || "Login failed");
    return;
  }
  // save and redirect based on role
  saveUser(data);
  const role = data.role || (data.user && data.user.role);
  if (role === "admin") location.href = "/org_dashboard.html";
  else if (role === "volunteer") location.href = "/tasks.html";
  else location.href = "/user_dashboard.html";
}

/* ------------------ Load User Info into UI (for pages that have .brand-name) ------------------ */
function hydrateUserUI() {
  const u = getUser();
  if (!u) return;
  document.querySelectorAll(".brand-name").forEach(el => el.textContent = u.name || u.email || "User");
}

/* ------------------ User Dashboard: load assigned tasks, certificates ------------------ */
async function loadUserDashboard() {
  const u = getUser();
  if (!u) { location.href = "/login.html"; return; }

  hydrateUserUI();

  // tasks assigned to user
  const resT = await fetch(`${API.task}/assigned/${u.id}`);
  const tasks = resT.ok ? await resT.json() : [];
  const list = document.getElementById("taskList");
  if (list) {
    list.innerHTML = "";
    if (tasks.length === 0) list.innerHTML = `<div class="muted">No assigned tasks yet.</div>`;
    tasks.forEach(t => {
      const li = document.createElement("div");
      li.className = "task-card";
      li.innerHTML = `
        <h4>${escapeHtml(t.title)}</h4>
        <div class="task-meta">${escapeHtml(t.description || "")}</div>
        <div class="row">
          <div class="muted">Status: <strong>${t.status}</strong></div>
          ${t.status === "pending" ? `<button class="btn small" onclick="claimTask(${t.task_id}, ${u.id})">Take Task</button>` : ""}
          ${t.proof_path ? `<a class="btn secondary small" href="${t.proof_path}" target="_blank">View Proof</a>` : ""}
        </div>
      `;
      list.appendChild(li);
    });
  }

  // certificates
  const resC = await fetch(`${API.cert}/user/${u.id}`);
  const certs = resC.ok ? await resC.json() : [];
  const cList = document.getElementById("certificateList");
  if (cList) {
    cList.innerHTML = "";
    if (certs.length === 0) cList.innerHTML = `<div class="muted">No certificates yet.</div>`;
    certs.forEach(c => {
      const div = document.createElement("div");
      div.className = "cert-item";
      div.innerHTML = `<div>${escapeHtml(c.certificate_name)} - <div class="muted">${c.issued_date}</div></div>
                       <div><a class="btn small" href="/api/certificate/download/${c.id}">Download</a></div>`;
      cList.appendChild(div);
    });
  }
}

/* Claim (assign) a task to current user */
async function claimTask(task_id, user_id) {
  const res = await fetch(`${API.task}/assign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id, task_id })
  });
  const data = await res.json();
  if (!res.ok) alert(data.message || "Could not claim task");
  else { alert("Task assigned to you"); loadUserDashboard(); }
}

/* Upload proof for a user_task id (form has user_task_id input) */
async function handleUploadProof(e) {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);
  const res = await fetch(`${API.task}/complete`, {
    method: "POST",
    body: fd
  });
  const data = await res.json();
  if (!res.ok) alert(data.message || "Upload failed");
  else { alert(data.message); loadUserDashboard(); }
}

/* ------------------ Org Dashboard ------------------ */
async function loadOrgDashboard() {
  const u = getUser();
  if (!u) { location.href = "/login.html"; return; }
  hydrateUserUI();

  // load tasks created by org
  const res = await fetch(`${API.task}/by-org/${u.id}`);
  const tasks = res.ok ? await res.json() : [];
  const tContainer = document.getElementById("orgTaskList");
  if (tContainer) {
    tContainer.innerHTML = "";
    if (tasks.length === 0) tContainer.innerHTML = `<div class="muted">You haven't created any tasks yet.</div>`;
    tasks.forEach(t => {
      const div = document.createElement("div");
      div.className = "task-card";
      div.innerHTML = `<h4>${escapeHtml(t.title)}</h4><div class="muted">${escapeHtml(t.description || "")}</div>`;
      tContainer.appendChild(div);
    });
  }

  // load pending submissions
  const res2 = await fetch(`${API.task}/submissions/pending/${u.id}`);
  const subs = res2.ok ? await res2.json() : [];
  const subList = document.getElementById("submissionList");
  if (subList) {
    subList.innerHTML = "";
    if (subs.length === 0) subList.innerHTML = `<div class="muted">No pending submissions.</div>`;
    subs.forEach(s => {
      const el = document.createElement("div");
      el.className = "card";
      el.innerHTML = `
        <div style="display:flex; gap:12px; align-items:center;">
          <div style="flex:1">
            <strong>${escapeHtml(s.title)}</strong>
            <div class="muted">by ${escapeHtml(s.user_name)} (${escapeHtml(s.user_email)})</div>
            <div style="margin-top:8px">${s.proof_path ? `<img src="${s.proof_path}" style="max-width:220px;border-radius:8px">` : ""}</div>
          </div>
          <div style="min-width:180px; display:flex; flex-direction:column; gap:8px;">
            <textarea id="cmt-${s.user_task_id}" placeholder="Add feedback..." style="width:100%;min-height:80px;border-radius:8px;padding:8px;border:1px solid #e6eef8;"></textarea>
            <div class="row">
              <button class="btn small" onclick="verifySubmission(${s.user_task_id}, true)">Approve</button>
              <button class="btn secondary small" onclick="verifySubmission(${s.user_task_id}, false)">Set Pending</button>
            </div>
          </div>
        </div>`;
      subList.appendChild(el);
    });
  }
}

/* create task (org) */
async function handleCreateTask(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  const payload = Object.fromEntries(f.entries());
  const res = await fetch(`${API.task}/create`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) alert(data.message || "Could not create task");
  else { alert("Task created"); loadOrgDashboard(); }
}

/* verify submission */
async function verifySubmission(user_task_id, approve) {
  const comment = document.getElementById(`cmt-${user_task_id}`).value || "";
  const res = await fetch(`${API.task}/verify`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_task_id, approve, comment })
  });
  const data = await res.json();
  if (!res.ok) alert(data.message || "Error");
  else { alert(data.message); loadOrgDashboard(); }
}

/* ------------------ Helpers ------------------ */
function escapeHtml(s) {
  if (!s) return "";
  return String(s).replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

/* ------------------ Page bootstrap: auto-run per page ------------------ */
document.addEventListener("DOMContentLoaded", () => {
  // signup
  const sf = document.getElementById("signupForm");
  if (sf) sf.addEventListener("submit", handleSignupForm);

  // login
  const lf = document.getElementById("loginForm");
  if (lf) lf.addEventListener("submit", handleLoginForm);

  // user dashboard hooks
  const uploadForm = document.getElementById("uploadForm");
  if (uploadForm) uploadForm.addEventListener("submit", handleUploadProof);

  if (document.body.classList.contains("page-user-dashboard")) loadUserDashboard();
  if (document.body.classList.contains("page-org-dashboard")) loadOrgDashboard();

  // create task
  const createTaskForm = document.getElementById("createTaskForm");
  if (createTaskForm) createTaskForm.addEventListener("submit", handleCreateTask);

  // hydrate nav username
  hydrateUserUI();
});
