document.addEventListener("DOMContentLoaded", () => {
  // ---------- AUTH ----------
  const currentUser = localStorage.getItem("moneyApp_currentUser");
  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  const billsUserEl = document.getElementById("bills-user");
  if (billsUserEl) {
    billsUserEl.textContent = `Welcome, ${currentUser}`;
  }

  // ---------- TOAST ----------
  const toastEl = document.getElementById("toast");
  let toastTimeout = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2500);
  }

  // ---------- STORAGE HELPERS ----------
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
        lastLanguage: "en",
        reminders: []
      };
      saveUsers(users);
    }
    return users[currentUser];
  }

  // ---------- THEME ----------
  const themeToggle = document.getElementById("bills-theme-toggle");

  function applySavedTheme() {
    const rec = getCurrentUserRecord();
    const theme = rec.theme || "light";
    if (theme === "dark") {
      document.body.classList.add("dark");
    } else {
      document.body.classList.remove("dark");
    }
  }

  applySavedTheme();

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const isDark = document.body.classList.toggle("dark");
      const users = loadUsers();
      const rec = getCurrentUserRecord();
      rec.theme = isDark ? "dark" : "light";
      users[currentUser] = rec;
      saveUsers(users);
    });
  }

  // ---------- LOGOUT ----------
  const logoutBtn = document.getElementById("bills-logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      const ok = confirm("Logout and return to the start page?");
      if (!ok) return;
      localStorage.removeItem("moneyApp_currentUser");
      window.location.href = "index.html";
    });
  }

  // ---------- REMINDERS STATE ----------
  let billReminders = getCurrentUserRecord().reminders || [];

  // ---------- DOM REFS ----------
  const billForm = document.getElementById("bill-form");
  const billNameInput = document.getElementById("bill-name");
  const billAmountInput = document.getElementById("bill-amount");
  const billDueInput = document.getElementById("bill-due");
  const billTableBody = document.getElementById("bill-table-body");
  const billEmptyMsg = document.getElementById("bill-empty-msg");

  const statTotalEl = document.getElementById("bills-stat-total");
  const statMonthEl = document.getElementById("bills-stat-month");
  const statPaidEl = document.getElementById("bills-stat-paid");
  const statScoreEl = document.getElementById("bills-stat-score");
  const nextBanner = document.getElementById("bills-next-banner");

  function saveRemindersState() {
    const users = loadUsers();
    const rec = getCurrentUserRecord();
    rec.reminders = billReminders;
    users[currentUser] = rec;
    saveUsers(users);
  }

  function formatDisplayDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString();
  }

  // ---------- STATS ----------
  function updateBillStats() {
    if (!statTotalEl || !statMonthEl || !statPaidEl || !statScoreEl) return;

    const total = billReminders.length;
    const paid = billReminders.filter((b) => b.paid).length;

    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, "0")}`;

    const monthCount = billReminders.filter((b) => {
      const d = new Date(b.dueDate);
      if (Number.isNaN(d.getTime())) return false;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        "0"
      )}`;
      return key === monthKey;
    }).length;

    const reliabilityPool = billReminders.filter((b) => b.paid);
    let onTime = 0;
    reliabilityPool.forEach((b) => {
      const due = new Date(b.dueDate);
      const paidDate = new Date(b.paidDate || b.dueDate);
      if (paidDate <= due) onTime++;
    });

    const score =
      reliabilityPool.length === 0
        ? 0
        : Math.round((onTime / reliabilityPool.length) * 100);

    statTotalEl.textContent = total.toString();
    statMonthEl.textContent = monthCount.toString();
    statPaidEl.textContent = paid.toString();
    statScoreEl.textContent = `${score}`;
  }

  // ---------- NEXT BILL BANNER (Bills page) ----------
  function updateNextBanner() {
    if (!nextBanner) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = billReminders
      .filter((b) => !b.paid)
      .map((b) => ({ ...b, d: new Date(b.dueDate) }))
      .filter((b) => !Number.isNaN(b.d.getTime()) && b.d >= today)
      .sort((a, b) => a.d - b.d)[0];

    if (!upcoming) {
      nextBanner.textContent = "No urgent bills. All caught up!";
      nextBanner.className = "bills-next-banner calm";
      return;
    }

    const diffDays =
      (upcoming.d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);

    const label =
      diffDays === 0
        ? "due today"
        : diffDays === 1
        ? "due tomorrow"
        : `due in ${Math.round(diffDays)} days`;

    nextBanner.textContent = `${upcoming.name} is ${label} – ₹${
      upcoming.amount || 0
    }`;
    nextBanner.className = "bills-next-banner alert";
  }

  // ---------- TABLE RENDER ----------
  function renderBillTable() {
    if (!billTableBody || !billEmptyMsg) return;

    billTableBody.innerHTML = "";

    if (!billReminders.length) {
      billEmptyMsg.style.display = "block";
      updateBillStats();
      updateNextBanner();
      return;
    }

    billEmptyMsg.style.display = "none";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    billReminders
      .slice()
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .forEach((rem) => {
        const tr = document.createElement("tr");

        const tdName = document.createElement("td");
        tdName.textContent = rem.name;

        const tdDue = document.createElement("td");
        tdDue.textContent = formatDisplayDate(rem.dueDate);

        const tdAmt = document.createElement("td");
        tdAmt.textContent = rem.amount ? rem.amount.toString() : "-";

        const tdStatus = document.createElement("td");
        const pill = document.createElement("span");
        pill.classList.add("bill-status-pill");

        const due = new Date(rem.dueDate);
        due.setHours(0, 0, 0, 0);
        const diffDays =
          (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);

        if (rem.paid) {
          pill.classList.add("bill-status-paid");
          pill.textContent = "Paid";
        } else if (diffDays < 0) {
          pill.classList.add("bill-status-tomorrow");
          pill.textContent = "Overdue";
        } else if (diffDays <= 1) {
          pill.classList.add("bill-status-tomorrow");
          pill.textContent = diffDays === 0 ? "Today" : "Tomorrow";
        } else {
          pill.classList.add("bill-status-upcoming");
          pill.textContent = "Upcoming";
        }
        tdStatus.appendChild(pill);

        const priorityTd = document.createElement("td");
        const priorityChip = document.createElement("span");
        priorityChip.classList.add("bill-priority-pill");

        const amt = rem.amount || 0;
        if (diffDays <= 3 && amt >= 1000) {
          priorityChip.textContent = "High impact";
          priorityChip.classList.add("bill-priority-high");
        } else if (diffDays <= 7) {
          priorityChip.textContent = "Coming soon";
          priorityChip.classList.add("bill-priority-medium");
        } else {
          priorityChip.textContent = "Relaxed";
          priorityChip.classList.add("bill-priority-low");
        }

        priorityTd.appendChild(priorityChip);

        const tdActions = document.createElement("td");
        tdActions.className = "bill-row-actions";

        const paidBtn = document.createElement("button");
        paidBtn.title = "Mark as paid / unpaid";
        paidBtn.innerHTML = '<i class="fa-solid fa-check-circle"></i>';
        paidBtn.addEventListener("click", () => {
          const wasPaid = rem.paid;
          rem.paid = !rem.paid;
          if (!wasPaid && rem.paid) {
            rem.paidDate = new Date().toISOString();
          }
          saveRemindersState();
          renderBillTable();
        });

        const delBtn = document.createElement("button");
        delBtn.title = "Delete reminder";
        delBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
        delBtn.addEventListener("click", () => {
          const ok = confirm(`Delete reminder "${rem.name}"?`);
          if (!ok) return;
          billReminders = billReminders.filter((r) => r.id !== rem.id);
          saveRemindersState();
          renderBillTable();
        });

        tdActions.appendChild(paidBtn);
        tdActions.appendChild(delBtn);

        tr.appendChild(tdName);
        tr.appendChild(tdDue);
        tr.appendChild(tdAmt);
        tr.appendChild(tdStatus);
        tr.appendChild(priorityTd);
        tr.appendChild(tdActions);

        billTableBody.appendChild(tr);
      });

    updateBillStats();
    updateNextBanner();
  }

  // ---------- FORM SUBMIT ----------
  if (billForm) {
    billForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const name = billNameInput.value.trim();
      const due = billDueInput.value;
      const amount = Number(billAmountInput.value || 0);

      if (!name || !due) {
        showToast("Please enter bill name and due date.");
        return;
      }

      billReminders.push({
        id: Date.now(),
        name,
        dueDate: due,
        amount,
        paid: false,
        notifiedForTomorrow: false
      });

      saveRemindersState();
      renderBillTable();
      showToast("Bill reminder added.");

      billNameInput.value = "";
      billAmountInput.value = "";
      billDueInput.value = "";
    });
  }

  // ---------- DUE TOMORROW CHECKER ----------
  function isDueTomorrow(iso) {
    const today = new Date();
    const d = new Date(iso);
    today.setHours(0, 0, 0, 0);
    d.setHours(0, 0, 0, 0);
    const diff =
      (d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
    return diff === 1;
  }

  // Optional system notifications (currently off)
  function showBillNotification(rem) {
    if (!("Notification" in window)) return;
    const body = `${rem.name} is due tomorrow. Amount: ₹${rem.amount || 0}.`;
    if (Notification.permission === "granted") {
      new Notification("Bill due tomorrow", { body });
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission().then((p) => {
        if (p === "granted") {
          new Notification("Bill due tomorrow", { body });
        }
      });
    }
  }

  function checkBillsOnce() {
    billReminders.forEach((rem) => {
      if (rem.paid) return;
      if (!isDueTomorrow(rem.dueDate)) return;
      if (rem.notifiedForTomorrow) return;
      // Uncomment if you want system notifications:
      // showBillNotification(rem);
      // rem.notifiedForTomorrow = true;
    });
    saveRemindersState();
    renderBillTable();
  }

  // ---------- INIT ----------
  renderBillTable();
  checkBillsOnce();
  setInterval(checkBillsOnce, 15 * 60 * 1000);
});
