document.addEventListener("DOMContentLoaded", () => {
  const currentUser = localStorage.getItem("moneyApp_currentUser");
  const welcomeUserText = document.getElementById("welcome-user");
  const logoutBtn = document.getElementById("logout-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const toastEl = document.getElementById("toast");

  const tableBody = document.getElementById("year-history-body");
  const emptyMsg = document.getElementById("year-history-empty");
  const clearAllBtn = document.getElementById("year-history-clear-all");
  const backToHistoryBtn = document.getElementById("back-to-history");
  const goToYearBtn = document.getElementById("go-to-year");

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
        monthHistory: [],
        weekHistory: [],
        yearHistory: [],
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

  if (goToYearBtn) {
    goToYearBtn.addEventListener("click", () => {
      window.location.href = "year.html";
    });
  }

  /* ---------- LOAD / RENDER YEAR HISTORY ---------- */
  let yearHistory = [];

  function loadYearHistory() {
    const rec = getCurrentUserRecord();
    yearHistory = rec.yearHistory || [];
  }

  function saveYearHistory() {
    const rec = getCurrentUserRecord();
    rec.yearHistory = yearHistory;
    saveCurrentUserRecord(rec);
  }

  function renderTable() {
    if (!tableBody) return;
    tableBody.innerHTML = "";

    if (!yearHistory.length) {
      if (emptyMsg) emptyMsg.hidden = false;
      return;
    }
    if (emptyMsg) emptyMsg.hidden = true;

    yearHistory.forEach((snapshot, index) => {
      const tr = document.createElement("tr");

      // Year cell
      const yearTd = document.createElement("td");
      yearTd.textContent = snapshot.year || "";

      // Entries count
      const countTd = document.createElement("td");
      const count = snapshot.items ? snapshot.items.length : 0;
      countTd.textContent = String(count);

      // Delete cell
      const delTd = document.createElement("td");
      const delBtn = document.createElement("button");
      delBtn.className = "history-trash-btn";
      delBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
      delBtn.title = "Delete this saved year";
      delTd.appendChild(delBtn);

      tr.appendChild(yearTd);
      tr.appendChild(countTd);
      tr.appendChild(delTd);

      // Click row to open that year in year.html
      tr.addEventListener("click", () => {
        localStorage.setItem("moneyApp_lastYearKey", snapshot.year);
        window.location.href = "year.html";
      });

      // Prevent delete click from opening the row
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const ok = confirm(
          `Delete saved snapshot for ${snapshot.year}? This cannot be undone.`
        );
        if (!ok) return;
        yearHistory.splice(index, 1);
        saveYearHistory();
        renderTable();
        showToast("Deleted saved year.");
      });

      tableBody.appendChild(tr);
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener("click", () => {
      if (!yearHistory.length) {
        showToast("No saved years to clear.");
        return;
      }
      const ok = confirm(
        "Clear entire year history for this user? This cannot be undone."
      );
      if (!ok) return;
      yearHistory = [];
      saveYearHistory();
      renderTable();
      showToast("Cleared all saved years.");
    });
  }

  loadYearHistory();
  renderTable();
});
