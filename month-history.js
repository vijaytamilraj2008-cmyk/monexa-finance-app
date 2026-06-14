document.addEventListener("DOMContentLoaded", () => {
  const currentUser = localStorage.getItem("moneyApp_currentUser");
  const welcomeUserText = document.getElementById("welcome-user");
  const logoutBtn = document.getElementById("logout-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const toastEl = document.getElementById("toast");

  const tableBody = document.getElementById("month-history-body");
  const emptyMsg = document.getElementById("month-history-empty");
  const clearAllBtn = document.getElementById("month-history-clear-all");
  const backToHistoryBtn = document.getElementById("back-to-history");
  const goToMonthBtn = document.getElementById("go-to-month");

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

  if (goToMonthBtn) {
    goToMonthBtn.addEventListener("click", () => {
      window.location.href = "month.html";
    });
  }

  /* ---------- MONTH FORMAT ---------- */
  function formatDisplayMonth(monthStr) {
    if (!monthStr || !monthStr.includes("-")) return monthStr;
    const [year, month] = monthStr.split("-");
    const d = new Date(Number(year), Number(month) - 1, 1);
    return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  }

  /* ---------- LOAD / RENDER MONTH HISTORY ---------- */
  let monthHistory = [];

  function loadMonthHistory() {
    const rec = getCurrentUserRecord();
    monthHistory = rec.monthHistory || [];
  }

  function saveMonthHistory() {
    const rec = getCurrentUserRecord();
    rec.monthHistory = monthHistory;
    saveCurrentUserRecord(rec);
  }

  function renderTable() {
    if (!tableBody) return;
    tableBody.innerHTML = "";

    if (!monthHistory.length) {
      if (emptyMsg) emptyMsg.hidden = false;
      return;
    }
    if (emptyMsg) emptyMsg.hidden = true;

    monthHistory.forEach((snapshot, index) => {
      const tr = document.createElement("tr");

      // Month cell
      const monthTd = document.createElement("td");
      monthTd.textContent = formatDisplayMonth(snapshot.month);

      // Entries count
      const countTd = document.createElement("td");
      const count = snapshot.items ? snapshot.items.length : 0;
      countTd.textContent = count.toString();

      // Delete cell
      const delTd = document.createElement("td");
      const delBtn = document.createElement("button");
      delBtn.className = "history-trash-btn";
      delBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
      delBtn.title = "Delete this saved month";
      delTd.appendChild(delBtn);

      tr.appendChild(monthTd);
      tr.appendChild(countTd);
      tr.appendChild(delTd);

      // Click row to open that month in month.html
      tr.addEventListener("click", () => {
        localStorage.setItem("moneyApp_lastMonthKey", snapshot.month);
        window.location.href = "month.html";
      });

      // Prevent delete click from opening the row
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const ok = confirm(
          `Delete saved snapshot for ${formatDisplayMonth(
            snapshot.month
          )}? This cannot be undone.`
        );
        if (!ok) return;
        monthHistory.splice(index, 1);
        saveMonthHistory();
        renderTable();
        showToast("Deleted saved month.");
      });

      tableBody.appendChild(tr);
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener("click", () => {
      if (!monthHistory.length) {
        showToast("No saved months to clear.");
        return;
      }
      const ok = confirm(
        "Clear entire month history for this user? This cannot be undone."
      );
      if (!ok) return;
      monthHistory = [];
      saveMonthHistory();
      renderTable();
      showToast("Cleared all saved months.");
    });
  }

  loadMonthHistory();
  renderTable();
});
