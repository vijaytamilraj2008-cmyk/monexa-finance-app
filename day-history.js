document.addEventListener("DOMContentLoaded", () => {
  const currentUser = localStorage.getItem("moneyApp_currentUser");
  const welcomeUserText = document.getElementById("welcome-user");
  const logoutBtn = document.getElementById("logout-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const toastEl = document.getElementById("toast");

  const tableBody = document.getElementById("day-history-body");
  const emptyMsg = document.getElementById("day-history-empty");
  const clearAllBtn = document.getElementById("day-history-clear-all");
  const backToHistoryBtn = document.getElementById("back-to-history");
  const goToDayBtn = document.getElementById("go-to-day");

  /* ---------- helpers for multi-user localStorage ---------- */
  function loadUsers() {
    const raw = localStorage.getItem("moneyApp_users");
    try {
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveUsers(users) {
    localStorage.setItem("moneyApp_users", JSON.stringify(users));
  }

  function getCurrentUserRecord() {
    const users = loadUsers();
    if (!users[currentUser]) {
      users[currentUser] = {
        password: "",
        history: [],
        theme: "light",
        lastLanguage: "en"
      };
      saveUsers(users);
    }
    return users[currentUser];
  }

  function saveCurrentUserRecord(rec) {
    const users = loadUsers();
    users[currentUser] = rec;
    saveUsers(users);
  }

  /* ---------- TOAST ---------- */
  let toastTimeout = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2500);
  }

  /* ---------- AUTH / THEME ---------- */
  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  if (welcomeUserText) {
    welcomeUserText.textContent = "Welcome, " + currentUser;
  }

  function applySavedThemeHere() {
    const rec = getCurrentUserRecord();
    const theme = rec.theme || "light";
    if (theme === "dark") {
      document.body.classList.add("dark");
    } else {
      document.body.classList.remove("dark");
    }
  }

  applySavedThemeHere();

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const isDark = document.body.classList.toggle("dark");
      const rec = getCurrentUserRecord();
      rec.theme = isDark ? "dark" : "light";
      saveCurrentUserRecord(rec);
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("moneyApp_currentUser");
      window.location.href = "index.html";
    });
  }

  if (backToHistoryBtn) {
    backToHistoryBtn.addEventListener("click", () => {
      window.location.href = "history.html";
    });
  }

  if (goToDayBtn) {
    goToDayBtn.addEventListener("click", () => {
      window.location.href = "day.html";
    });
  }

  /* ---------- DATE FORMAT ---------- */
  function formatDisplayDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString();
  }

  /* ---------- LOAD / RENDER DAY HISTORY ---------- */
  let history = [];

  function loadHistory() {
    const rec = getCurrentUserRecord();
    history = rec.history || [];
  }

  function saveHistory() {
    const rec = getCurrentUserRecord();
    rec.history = history;
    saveCurrentUserRecord(rec);
  }

  function renderTable() {
    if (!tableBody) return;
    tableBody.innerHTML = "";

    if (!history.length) {
      if (emptyMsg) emptyMsg.hidden = false;
      return;
    }
    if (emptyMsg) emptyMsg.hidden = true;

    history.forEach((snapshot, index) => {
      const tr = document.createElement("tr");

      // Date cell
      const dateTd = document.createElement("td");
      dateTd.textContent = formatDisplayDate(snapshot.date);

      // Entries count
      const countTd = document.createElement("td");
      const count = snapshot.items ? snapshot.items.length : 0;
      countTd.textContent = count.toString();

      // Delete cell
      const delTd = document.createElement("td");
      const delBtn = document.createElement("button");
      delBtn.className = "history-trash-btn";
      delBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
      delBtn.title = "Delete this saved day";
      delTd.appendChild(delBtn);

      tr.appendChild(dateTd);
      tr.appendChild(countTd);
      tr.appendChild(delTd);

      // Click row to open that day
      tr.addEventListener("click", () => {
        localStorage.setItem("moneyApp_lastHistoryDate", snapshot.date);
        window.location.href = "day.html";
      });

      // Prevent delete click from opening the row
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const ok = confirm(
          `Delete saved snapshot for ${formatDisplayDate(
            snapshot.date
          )}? This cannot be undone.`
        );
        if (!ok) return;
        history.splice(index, 1);
        saveHistory();
        renderTable();
        showToast("Deleted saved day.");
      });

      tableBody.appendChild(tr);
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener("click", () => {
      if (!history.length) {
        showToast("No saved days to clear.");
        return;
      }
      const ok = confirm(
        "Clear entire day history for this user? This cannot be undone."
      );
      if (!ok) return;
      history = [];
      saveHistory();
      renderTable();
      showToast("Cleared all saved days.");
    });
  }

  loadHistory();
  renderTable();
});
