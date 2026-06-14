document.addEventListener("DOMContentLoaded", () => {
  const currentUser = localStorage.getItem("moneyApp_currentUser");
  const welcomeUserText = document.getElementById("welcome-user");
  const logoutBtn = document.getElementById("logout-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const toastEl = document.getElementById("toast");

  const tableBody = document.getElementById("week-history-body");
  const emptyMsg = document.getElementById("week-history-empty");
  const clearAllBtn = document.getElementById("week-history-clear-all");
  const backToHistoryBtn = document.getElementById("back-to-history");
  const goToWeekBtn = document.getElementById("go-to-week");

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
    if (theme === "dark") document.body.classList.add("dark");
    else document.body.classList.remove("dark");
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

  if (goToWeekBtn) {
    goToWeekBtn.addEventListener("click", () => {
      window.location.href = "week.html";
    });
  }

  // Display helper: show from/to nicely using snapshot.key "YYYY-MM-DD_to_YYYY-MM-DD"
  function formatDisplayWeek(snapshot) {
    if (!snapshot || !snapshot.key) return "";
    if (snapshot.from && snapshot.to) {
      return `${snapshot.from} to ${snapshot.to}`;
    }
    return snapshot.key;
  }

  let weekHistory = [];

  function loadWeekHistory() {
    const rec = getCurrentUserRecord();
    weekHistory = rec.weekHistory || [];
  }

  function saveWeekHistory() {
    const rec = getCurrentUserRecord();
    rec.weekHistory = weekHistory;
    saveCurrentUserRecord(rec);
  }

  function renderTable() {
    if (!tableBody) return;
    tableBody.innerHTML = "";

    if (!weekHistory.length) {
      if (emptyMsg) emptyMsg.hidden = false;
      return;
    }
    if (emptyMsg) emptyMsg.hidden = true;

    weekHistory.forEach((snapshot, index) => {
      const tr = document.createElement("tr");

      const weekTd = document.createElement("td");
      weekTd.textContent = formatDisplayWeek(snapshot);

      const countTd = document.createElement("td");
      const count = snapshot.items ? snapshot.items.length : 0;
      countTd.textContent = String(count);

      const delTd = document.createElement("td");
      const delBtn = document.createElement("button");
      delBtn.className = "history-trash-btn";
      delBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
      delTd.appendChild(delBtn);

      tr.appendChild(weekTd);
      tr.appendChild(countTd);
      tr.appendChild(delTd);

      // Open this saved week in week.html
      tr.addEventListener("click", () => {
        localStorage.setItem("moneyApp_lastWeekKey", snapshot.key);
        window.location.href = "week.html";
      });

      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const ok = confirm(
          `Delete saved snapshot for ${formatDisplayWeek(
            snapshot
          )}? This cannot be undone.`
        );
        if (!ok) return;
        weekHistory.splice(index, 1);
        saveWeekHistory();
        renderTable();
        showToast("Deleted saved week.");
      });

      tableBody.appendChild(tr);
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener("click", () => {
      if (!weekHistory.length) {
        showToast("No saved weeks to clear.");
        return;
      }
      const ok = confirm(
        "Clear entire week history for this user? This cannot be undone."
      );
      if (!ok) return;
      weekHistory = [];
      saveWeekHistory();
      renderTable();
      showToast("Cleared all saved weeks.");
    });
  }

  loadWeekHistory();
  renderTable();
});
