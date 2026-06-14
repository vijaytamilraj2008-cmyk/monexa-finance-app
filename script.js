document.addEventListener("DOMContentLoaded", () => {
  const currentUser = localStorage.getItem("moneyApp_currentUser");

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

  /* ---------- APP DOM ---------- */
  const form = document.getElementById("tx-form");
  const text = document.getElementById("text");
  const amount = document.getElementById("amount");
  const type = document.getElementById("type");
  const list = document.getElementById("tx-list");

  const totalIncome = document.getElementById("total-income");
  const totalExpense = document.getElementById("total-expense");
  const balance = document.getElementById("balance");

  const themeToggle = document.getElementById("theme-toggle");
  const resetBtn = document.getElementById("reset-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const welcomeUserText = document.getElementById("welcome-user");
  const toastEl = document.getElementById("toast");

  const entryDateInput = document.getElementById("entry-date");
  const currentDateLabel = document.getElementById("current-date-label");

  const incomeCanvas = document.getElementById("incomeChart");
  const expenseCanvas = document.getElementById("expenseChart");
  const incomeLegendBox = document.getElementById("incomeLegend");
  const expenseLegendBox = document.getElementById("expenseLegend");
  const balanceLineCanvas = document.getElementById("balanceLineChart");

  const sumTotalTx = document.getElementById("sum-total-tx");
  const sumAvgIncome = document.getElementById("sum-avg-income");
  const sumAvgExpense = document.getElementById("sum-avg-expense");
  const sumTopExpense = document.getElementById("sum-top-expense");

  const monthLabel = document.getElementById("month-label");
  const monthIncomeEl = document.getElementById("month-income");
  const monthExpenseEl = document.getElementById("month-expense");
  const monthSavingsPctEl = document.getElementById("month-savings-pct");

  const saveDayBtn = document.getElementById("save-day-btn");
  const historyList = document.getElementById("history-list");
  const historyClearAllBtn = document.getElementById("history-clear-all");

  const aiLangSelect = document.getElementById("ai-language-select");
  const aiRecommendationsBox = document.getElementById("ai-recommendations");
  const insightTagEl = document.getElementById("insight-tag");
  const insightLineEl = document.getElementById("insight-line");
  const insightMicroEl = document.getElementById("insight-micro");

  const notesTopBtn = document.getElementById("notes-top-btn");
  const notesModal = document.getElementById("notes-modal");
  const notesBackdrop = document.getElementById("notes-backdrop");
  const notesCloseBtn = document.getElementById("notes-close-btn");
  const notesSaveBtn = document.getElementById("notes-save-btn");
  const notesTextarea = document.getElementById("notes-textarea");
  const notesTitle = document.getElementById("notes-title");

  function getNotesForDate(dateStr) {
    const users = loadUsers();
    const rec = users[currentUser] || {};
    const allNotes = rec.notes || {};
    return allNotes[dateStr] || "";
  }

  function saveNotesForDate(dateStr, text) {
    const users = loadUsers();
    const rec = users[currentUser] || {};
    if (!rec.notes) rec.notes = {};
    rec.notes[dateStr] = text || "";
    users[currentUser] = rec;
    saveUsers(users);
    showToast("Notes saved for this date.");
  }

  function openNotesModal(dateStr) {
    if (!notesModal || !notesBackdrop || !notesTextarea || !notesTitle) return;
    notesTitle.textContent = "Notes for " + formatDisplayDate(dateStr);
    notesTextarea.value = getNotesForDate(dateStr) || "";
    notesModal.classList.remove("hidden");
    notesBackdrop.classList.remove("hidden");
  }

  function closeNotesModal() {
    if (!notesModal || !notesBackdrop) return;
    notesModal.classList.add("hidden");
    notesBackdrop.classList.add("hidden");
  }

  if (notesTopBtn) {
    notesTopBtn.addEventListener("click", () => {
      openNotesModal(getWorkingDate());
    });
  }

  if (notesCloseBtn) {
    notesCloseBtn.addEventListener("click", closeNotesModal);
  }

  if (notesBackdrop) {
    notesBackdrop.addEventListener("click", closeNotesModal);
  }

  if (notesSaveBtn) {
    notesSaveBtn.addEventListener("click", () => {
      saveNotesForDate(getWorkingDate(), notesTextarea.value);
      closeNotesModal();
    });
  }

  /* ---------- STATE ---------- */
  let currentDayTransactions = [];
  let currentNotes = "";
  let history = [];
  let lastWorkingDate = null;

  let incomeChart = null;
  let expenseChart = null;
  let balanceLineChart = null;

  let toastTimeout = null;

  /* ---------- TOAST ---------- */
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2500);
  }

  /* ---------- THEME (per user) ---------- */
  function applySavedTheme() {
    const rec = getCurrentUserRecord();
    const theme = rec.theme || "light";
    if (theme === "dark") {
      document.body.classList.add("dark");
    } else {
      document.body.classList.remove("dark");
    }
  }

  function saveTheme(isDark) {
    const rec = getCurrentUserRecord();
    rec.theme = isDark ? "dark" : "light";
    saveCurrentUserRecord(rec);
  }

  applySavedTheme();

  // welcome + logout
  if (welcomeUserText) {
    welcomeUserText.textContent = `Welcome, ${currentUser}`;
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      const ok = confirm("Logout and return to the start page?");
      if (!ok) return;
      localStorage.removeItem("moneyApp_currentUser");
      window.location.href = "index.html";
    });
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const isDark = document.body.classList.toggle("dark");
      saveTheme(isDark);
    });
  }

/* ---------- DATE HELPERS ---------- */
function getTodayISO() {
  const d = new Date();
  const year = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${m}-${day}`;
}

function formatDisplayDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString();
}

function getWorkingDate() {
  return entryDateInput && entryDateInput.value ? entryDateInput.value : getTodayISO();
}

// prefer lastHistoryDate if set by day-history
const lastHistoryDate = localStorage.getItem("moneyApp_lastHistoryDate");

if (entryDateInput && !entryDateInput.value) {
  entryDateInput.value = lastHistoryDate || getTodayISO();
}


lastWorkingDate = entryDateInput ? entryDateInput.value : getTodayISO();

function updateCurrentDateLabel() {
  const d = getWorkingDate();
  if (currentDateLabel) currentDateLabel.textContent = formatDisplayDate(d);
}

  /* ---------- HISTORY PER USER ---------- */
  function loadHistoryFromUser() {
    const rec = getCurrentUserRecord();
    history = rec.history || [];
  }

  function saveHistoryToUser() {
    const rec = getCurrentUserRecord();
    rec.history = history;
    saveCurrentUserRecord(rec);
  }

  /* ---------- RESET BUTTON ---------- */
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (!currentDayTransactions.length) {
        alert("No transactions to reset for this date.");
        return;
      }
      const ok = confirm(
        "Reset will clear all transactions currently shown for this date (notes are not changed). Continue?"
      );
      if (!ok) return;

      currentDayTransactions = [];
      updateSummaryAndList();
      updateCharts(true);
      computeSummaryBelowCharts();
      updateAIRecommendations();
      updateBudgetCoach();
      updateInsights();
      updateMonthlySummary();
    });
  }

  /* ---------- MONEY CALCULATOR ---------- */
  const mcDisplay = document.getElementById("mc-display");
  const mcHistory = document.getElementById("mc-history");
  const mcExtra = document.getElementById("mc-extra");
  const mcModeEl = document.getElementById("mc-mode");
  const mcButtons = document.querySelectorAll(".money-calc-grid button");

  let mcCurrent = "0";
  let mcPrev = null;
  let mcOp = null;
  let mcJustEq = false;
  const GST_RATE = 0.18; // 18%

  function mcUpdateDisplay() {
    if (mcDisplay) mcDisplay.textContent = mcCurrent;
  }

  function mcSetMode(txt) {
  if (mcModeEl) {
    mcModeEl.textContent = txt === "Standard" ? "" : txt;
  }
}


  function mcClearExtra() {
    if (mcExtra) mcExtra.textContent = "";
    if (mcHistory) mcHistory.textContent = "";
  }

  function mcInputDigit(d) {
    mcSetMode("Standard");
    mcClearExtra();
    if (mcJustEq) {
      mcCurrent = d;
      mcJustEq = false;
      mcPrev = null;
      mcOp = null;
      mcUpdateDisplay();
      return;
    }
    if (mcCurrent === "0") mcCurrent = d;
    else mcCurrent += d;
    mcUpdateDisplay();
  }

  function mcInputDot() {
    if (!mcCurrent.includes(".")) {
      mcCurrent += ".";
      mcUpdateDisplay();
    }
  }

  function mcSetOp(op) {
    mcSetMode("Standard");
    mcClearExtra();
    if (mcPrev !== null && !mcJustEq) {
      mcEquals();
    } else {
      mcPrev = parseFloat(mcCurrent);
    }
    mcOp = op;
    mcCurrent = "0";
    mcJustEq = false;
    if (mcHistory) mcHistory.textContent = mcPrev + " " + op;
  }

  function mcEquals() {
    if (mcPrev === null || !mcOp) return;
    const a = mcPrev;
    const b = parseFloat(mcCurrent);
    let res = a;

    switch (mcOp) {
      case "+":
        res = a + b;
        break;
      case "-":
        res = a - b;
        break;
      case "Ã—":
        res = a * b;
        break;
      case "Ã·":
        res = b === 0 ? 0 : a / b;
        break;
    }

    mcCurrent = String(Math.round(res * 100) / 100);
    mcPrev = null;
    mcOp = null;
    mcJustEq = true;
    if (mcHistory) mcHistory.textContent = "";
    mcUpdateDisplay();
  }

  function mcPercent() {
    const val = parseFloat(mcCurrent) || 0;
    mcCurrent = String(val / 100);
    mcUpdateDisplay();
  }

  function mcGSTPlus() {
    const val = parseFloat(mcCurrent) || 0;
    const gst = val * GST_RATE;
    const total = val + gst;
    mcSetMode("GST+");
    if (mcExtra)
      mcExtra.textContent = `Base: â‚¹${val.toFixed(
        2
      )}, GST: â‚¹${gst.toFixed(2)}, Total: â‚¹${total.toFixed(2)}`;
    mcCurrent = String(total.toFixed(2));
    mcUpdateDisplay();
  }

  function mcGSTMinus() {
    const val = parseFloat(mcCurrent) || 0;
    const base = val / (1 + GST_RATE);
    const gst = val - base;
    mcSetMode("GSTâˆ’");
    if (mcExtra)
      mcExtra.textContent = `Total: â‚¹${val.toFixed(
        2
      )}, Base: â‚¹${base.toFixed(2)}, GST part: â‚¹${gst.toFixed(2)}`;
    mcCurrent = String(base.toFixed(2));
    mcUpdateDisplay();
  }

  function mcSplit() {
    const total = parseFloat(mcCurrent) || 0;
    const friends = prompt("Split among how many people?", "2");
    const n = friends ? parseInt(friends, 10) : 0;
    if (!n || n <= 0) return;
    const per = total / n;
    mcSetMode("Split");
    if (mcExtra)
      mcExtra.textContent = `â‚¹${total.toFixed(2)} Ã· ${n} people = â‚¹${per.toFixed(
        2
      )} per person`;
  }

  function mcRule503020() {
    const income = parseFloat(mcCurrent) || 0;
    mcSetMode("50/30/20");
    const needs = income * 0.5;
    const wants = income * 0.3;
    const save = income * 0.2;
    if (mcExtra)
      mcExtra.textContent = `Needs: â‚¹${needs.toFixed(
        0
      )}, Wants: â‚¹${wants.toFixed(0)}, Savings: â‚¹${save.toFixed(0)}`;
  }

  function mcGoal() {
    const goal = parseFloat(mcCurrent) || 0;
    const monthsStr = prompt(
      "In how many months do you want to reach this goal?",
      "12"
    );
    const months = monthsStr ? parseInt(monthsStr, 10) : 0;
    if (!months || months <= 0) return;
    const perMonth = goal / months;
    mcSetMode("Goal");
    if (mcExtra)
      mcExtra.textContent = `Save â‚¹${perMonth.toFixed(
        0
      )} per month for ${months} months to reach â‚¹${goal.toFixed(0)}.`;
  }

  function mcEMI() {
    const principal = parseFloat(mcCurrent) || 0;
    const rateStr = prompt("Annual interest rate (%)?", "10");
    const monthsStr = prompt("Tenure in months?", "12");
    const r = rateStr ? parseFloat(rateStr) : 0;
    const n = monthsStr ? parseInt(monthsStr, 10) : 0;
    if (!principal || !r || !n) return;

    const monthlyRate = r / 1200;
    const emi =
      (principal * monthlyRate * Math.pow(1 + monthlyRate, n)) /
      (Math.pow(1 + monthlyRate, n) - 1);

    mcSetMode("EMI");
    if (mcExtra)
      mcExtra.textContent = `Loan â‚¹${principal.toFixed(
        0
      )} at ${r}% for ${n} months â†’ EMI â‰ˆ â‚¹${emi.toFixed(0)}.`;
  }

  mcButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const digit = btn.getAttribute("data-digit");
      const action = btn.getAttribute("data-action");
      if (digit !== null) {
        mcInputDigit(digit);
        return;
      }
      if (!action) return;
      switch (action) {
        case "clear":
          mcCurrent = "0";
          mcPrev = null;
          mcOp = null;
          mcJustEq = false;
          mcSetMode("Standard");
          mcClearExtra();
          mcUpdateDisplay();
          break;
        case "backspace":
          if (mcJustEq) {
            mcCurrent = "0";
            mcJustEq = false;
          } else {
            mcCurrent =
              mcCurrent.length > 1 ? mcCurrent.slice(0, -1) : "0";
          }
          mcUpdateDisplay();
          break;
        case "dot":
          mcInputDot();
          break;
        case "plus":
          mcSetOp("+");
          break;
        case "minus":
          mcSetOp("âˆ’");
          break;
        case "multiply":
          mcSetOp("Ã—");
          break;
        case "divide":
          mcSetOp("Ã·");
          break;
        case "equals":
          mcEquals();
          break;
        case "percent":
          mcPercent();
          break;
        case "gst-plus":
          mcGSTPlus();
          break;
        case "gst-minus":
          mcGSTMinus();
          break;
        case "split":
          mcSplit();
          break;
        case "rule503020":
          mcRule503020();
          break;
        case "goal":
          mcGoal();
          break;
        case "emi":
          mcEMI();
          break;
        default:
          break;
      }
    });
  });

  // top notes button (dup safe)
  if (notesTopBtn) {
    notesTopBtn.addEventListener("click", () => {
      openNotesModal(getWorkingDate());
    });
  }

  /* ---------- TRANSACTION HANDLING ---------- */
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const desc = text.value.trim();
      const amt = Number(amount.value);

      if (!desc || !amt) return;

      const tx = {
        id: Date.now(),
        text: desc,
        amount: type.value === "income" ? amt : -amt,
        createdAt: new Date().toLocaleTimeString()
      };

      currentDayTransactions.push(tx);
      updateSummaryAndList();
      updateCharts();
      computeSummaryBelowCharts();
      updateAIRecommendations();
      updateBudgetCoach();
      updateInsights();
      updateMonthlySummary();

      // reset form for next entry
      text.value = "";
      amount.value = "";
      type.value = "income";
      text.focus();
    });
  }

  function getTotals() {
    let income = 0;
    let expense = 0;
    currentDayTransactions.forEach((t) => {
      if (t.amount > 0) income += t.amount;
      else expense += Math.abs(t.amount);
    });
    return { income, expense };
  }

  function compute503020() {
    const { income, expense } = getTotals();
    if (income <= 0) {
      return {
        income,
        expense,
        needsPct: 0,
        wantsPct: 0,
        savingsPct: 0,
        score: 0,
        category: "no-income"
      };
    }

    // classify expenses: simple heuristic using description keywords
    let needs = 0;
    let wants = 0;
    currentDayTransactions.forEach((t) => {
      if (t.amount >= 0) return;
      const amt = Math.abs(t.amount);
      const label = (t.text || "").toLowerCase();

      const isNeed =
        label.includes("rent") ||
        label.includes("eb") ||
        label.includes("electric") ||
        label.includes("wifi") ||
        label.includes("bill") ||
        label.includes("gas") ||
        label.includes("loan") ||
        label.includes("emi") ||
        label.includes("grocery") ||
        label.includes("college") ||
        label.includes("fees") ||
        label.includes("bus") ||
        label.includes("ticket");

      if (isNeed) needs += amt;
      else wants += amt;
    });

    const totalNeedsWants = needs + wants;
    const savings = income - totalNeedsWants;
    const needsPct = (needs / income) * 100;
    const wantsPct = (wants / income) * 100;
    const savingsPct = (savings / income) * 100;

    // 50/30/20 target scoring
    let score = 100;
    score -= Math.max(0, needsPct - 50) * 0.7;
    score -= Math.max(0, wantsPct - 30) * 1.0;
    score -= Math.max(0, 20 - savingsPct) * 1.2;
    score = Math.max(0, Math.min(100, Math.round(score)));

    let category = "ok";
    if (score >= 80) category = "great";
    else if (score >= 60) category = "good";
    else if (score >= 40) category = "warning";
    else category = "danger";

    return {
      income,
      expense,
      needs,
      wants,
      savings,
      needsPct: Math.round(needsPct),
      wantsPct: Math.round(wantsPct),
      savingsPct: Math.round(savingsPct),
      score,
      category
    };
  }

  function getDescriptionTotals(isIncome) {
    const totals = {};
    currentDayTransactions.forEach((t) => {
      const key = t.text || "Other";
      if (isIncome && t.amount > 0) {
        totals[key] = (totals[key] || 0) + t.amount;
      } else if (!isIncome && t.amount < 0) {
        totals[key] = (totals[key] || 0) + Math.abs(t.amount);
      }
    });
    return totals;
  }

  /* ---------- CHARTS ---------- */
  const INCOME_COLORS = [
    "#4ade80",
    "#22c55e",
    "#a3e635",
    "#16a34a",
    "#bbf7d0"
  ];

  const EXPENSE_COLORS = [
    "#0ea5e9",
    "#6366f1",
    "#a855f7",
    "#22d3ee",
    "#1d4ed8",
    "#7c3aed"
  ];

  function buildChartData(isIncome) {
    const totals = getDescriptionTotals(isIncome);
    const labels = [];
    const values = [];
    const colors = [];
    let colorIndex = 0;
    const palette = isIncome ? INCOME_COLORS : EXPENSE_COLORS;

    Object.keys(totals).forEach((desc) => {
      if (totals[desc] > 0) {
        labels.push(desc);
        values.push(totals[desc]);
        colors.push(palette[colorIndex % palette.length]);
        colorIndex++;
      }
    });

    return { labels, values, colors };
  }

  function renderLegend(container, data) {
    if (!container) return;
    container.innerHTML = "";
    data.labels.forEach((label, idx) => {
      const item = document.createElement("div");
      item.className = "chart-legend-item";

      const colorDot = document.createElement("span");
      colorDot.className = "chart-legend-color";
      colorDot.style.backgroundColor = data.colors[idx];

      const textSpan = document.createElement("span");
      textSpan.textContent = label;

      item.appendChild(colorDot);
      item.appendChild(textSpan);
      container.appendChild(item);
    });
  }

  function initCharts() {
    if (!incomeCanvas || !expenseCanvas || typeof Chart === "undefined") return;

    const incomeCtx = incomeCanvas.getContext("2d");
    const expenseCtx = expenseCanvas.getContext("2d");

    const incomeData = buildChartData(true);
    const expenseData = buildChartData(false);

    incomeChart = new Chart(incomeCtx, {
      type: "pie",
      data: {
        labels: incomeData.labels,
        datasets: [
          {
            data: incomeData.values,
            backgroundColor: incomeData.colors,
            borderWidth: 1,
            borderColor: "#020617"
          }
        ]
      },
      options: {
        plugins: { legend: { display: false } },
        animation: {
          duration: 500,
          easing: "easeOutQuad"
        }
      }
    });

    expenseChart = new Chart(expenseCtx, {
      type: "pie",
      data: {
        labels: expenseData.labels,
        datasets: [
          {
            data: expenseData.values,
            backgroundColor: expenseData.colors,
            borderWidth: 1,
            borderColor: "#020617"
          }
        ]
      },
      options: {
        plugins: { legend: { display: false } },
        animation: {
          duration: 500,
          easing: "easeOutQuad"
        }
      }
    });

    renderLegend(incomeLegendBox, incomeData);
    renderLegend(expenseLegendBox, expenseData);

    initBalanceLineChart();
  }

  /* ---------- BALANCE LINE CHART ---------- */
  function buildBalanceOverTimeData() {
    if (!history.length) {
      return { labels: [], values: [] };
    }

    const sorted = [...history].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );
    const labels = [];
    const values = [];
    let runningBalance = 0;

    sorted.forEach((snap) => {
      let dayNet = 0;
      (snap.items || []).forEach((tx) => {
        dayNet += tx.amount;
      });
      runningBalance += dayNet;
      labels.push(formatDisplayDate(snap.date));
      values.push(runningBalance);
    });

    return { labels, values };
  }

  function initBalanceLineChart() {
    if (!balanceLineCanvas || typeof Chart === "undefined") return;
    const { labels, values } = buildBalanceOverTimeData();
    const ctx = balanceLineCanvas.getContext("2d");

    balanceLineChart = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Balance",
            data: values,
            borderColor: "#4f46e5",
            backgroundColor: "rgba(79, 70, 229, 0.15)",
            tension: 0.3,
            fill: true,
            pointRadius: 3,
            pointHoverRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: false }
        },
        plugins: {
          legend: { display: false }
        },
        animation: {
          duration: 600,
          easing: "easeOutQuad"
        }
      }
    });
  }

  function updateBalanceLineChart() {
    if (!balanceLineChart) {
      initBalanceLineChart();
      return;
    }
    const { labels, values } = buildBalanceOverTimeData();
    balanceLineChart.data.labels = labels;
    balanceLineChart.data.datasets[0].data = values;
    balanceLineChart.update();
  }

  function updateCharts(reset = false) {
    if (reset) {
      if (incomeChart && expenseChart) {
        incomeChart.data.labels = [];
        incomeChart.data.datasets[0].data = [];
        incomeChart.data.datasets[0].backgroundColor = [];
        incomeChart.update();

        expenseChart.data.labels = [];
        expenseChart.data.datasets[0].data = [];
        expenseChart.data.datasets[0].backgroundColor = [];
        expenseChart.update();

        if (incomeLegendBox) incomeLegendBox.innerHTML = "";
        if (expenseLegendBox) expenseLegendBox.innerHTML = "";
      }
      return;
    }

    if (!incomeChart || !expenseChart) {
      initCharts();
      return;
    }

    const incomeData = buildChartData(true);
    const expenseData = buildChartData(false);

    incomeChart.data.labels = incomeData.labels;
    incomeChart.data.datasets[0].data = incomeData.values;
    incomeChart.data.datasets[0].backgroundColor = incomeData.colors;
    incomeChart.update();

    expenseChart.data.labels = expenseData.labels;
    expenseChart.data.datasets[0].data = expenseData.values;
    expenseChart.data.datasets[0].backgroundColor = expenseData.colors;
    expenseChart.update();

    renderLegend(incomeLegendBox, incomeData);
    renderLegend(expenseLegendBox, expenseData);
  }

  /* ---------- SUMMARY BELOW CHARTS ---------- */
  function computeSummaryBelowCharts() {
    const { income, expense } = getTotals();
    const incomeTx = currentDayTransactions.filter((t) => t.amount > 0);
    const expenseTx = currentDayTransactions.filter((t) => t.amount < 0);

    const avgIncome = incomeTx.length > 0 ? income / incomeTx.length : 0;
    const avgExpense = expenseTx.length > 0 ? expense / expenseTx.length : 0;

    if (sumTotalTx)
      sumTotalTx.textContent = currentDayTransactions.length.toString();
    if (sumAvgIncome) sumAvgIncome.textContent = avgIncome.toFixed(2);
    if (sumAvgExpense) sumAvgExpense.textContent = avgExpense.toFixed(2);

    const expenseTotals = getDescriptionTotals(false);
    let topName = "-";
    let topVal = 0;
    Object.keys(expenseTotals).forEach((k) => {
      if (expenseTotals[k] > topVal) {
        topVal = expenseTotals[k];
        topName = `${k} (${topVal.toFixed(2)})`;
      }
    });
    if (sumTopExpense) sumTopExpense.textContent = topName;
  }

  function updateSummaryAndList() {
    if (!list) return;

    list.innerHTML = "";
    const totals = getTotals();
    if (totalIncome) totalIncome.textContent = totals.income.toFixed(2);
    if (totalExpense) totalExpense.textContent = totals.expense.toFixed(2);
    if (balance)
      balance.textContent = (totals.income - totals.expense).toFixed(2);

    if (!currentDayTransactions.length) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "history-empty";
      emptyLi.textContent =
        "No transactions yet. Add an income or expense above to see today's flow.";
      list.appendChild(emptyLi);
      computeSummaryBelowCharts();
      return;
    }

    currentDayTransactions.forEach((tx) => {
      const li = document.createElement("li");
      li.className = "tx-item";
      if (tx.amount < 0) li.classList.add("expense");

      const main = document.createElement("div");
      main.className = "tx-main";

      const title = document.createElement("span");
      title.className = "tx-text";
      title.textContent = tx.text;

      const meta = document.createElement("span");
      meta.className = "tx-meta";
      meta.textContent = tx.createdAt;
      main.appendChild(title);
      main.appendChild(meta);

      const rightBox = document.createElement("div");
      const amtSpan = document.createElement("span");
      amtSpan.className =
        "tx-amount " + (tx.amount > 0 ? "income" : "expense");
      amtSpan.textContent =
        (tx.amount > 0 ? "+ " : "- ") + Math.abs(tx.amount);

      const delBtn = document.createElement("button");
      delBtn.className = "tx-delete";
      delBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
      delBtn.addEventListener("click", () => {
        currentDayTransactions = currentDayTransactions.filter(
          (t) => t.id !== tx.id
        );
        updateSummaryAndList();
        updateCharts();
        computeSummaryBelowCharts();
        updateAIRecommendations();
        updateBudgetCoach();
        updateInsights();
        updateMonthlySummary();
      });

      rightBox.appendChild(amtSpan);
      rightBox.appendChild(delBtn);

      li.appendChild(main);
      li.appendChild(rightBox);
      list.appendChild(li);
    });

    computeSummaryBelowCharts();
  }

  /* ---------- MONTHLY SUMMARY ---------- */
  function getMonthKeyFromISO(isoStr) {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return null;
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  }

  function getMonthLabelFromKey(key) {
    if (!key) return "No month selected";
    const [y, m] = key.split("-");
    const d = new Date(Number(y), Number(m) - 1, 1);
    return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  }

  function computeMonthlyTotalsForMonth(monthKey) {
    if (!monthKey) {
      return { income: 0, expense: 0 };
    }
    let monthIncome = 0;
    let monthExpense = 0;
    history.forEach((snap) => {
      if (getMonthKeyFromISO(snap.date) !== monthKey) return;
      (snap.items || []).forEach((tx) => {
        if (tx.amount > 0) monthIncome += tx.amount;
        else monthExpense += Math.abs(tx.amount);
      });
    });
    return { income: monthIncome, expense: monthExpense };
  }

  function updateMonthlySummary() {
    if (!monthLabel || !monthIncomeEl || !monthExpenseEl || !monthSavingsPctEl)
      return;

    const monthKey = getMonthKeyFromISO(getWorkingDate());
    if (!monthKey) {
      monthLabel.textContent = "No month selected";
      monthIncomeEl.textContent = "0";
      monthExpenseEl.textContent = "0";
      monthSavingsPctEl.textContent = "0%";
      return;
    }

    const { income, expense } = computeMonthlyTotalsForMonth(monthKey);
    const savings = Math.max(income - expense, 0);
    const savingsPct =
      income > 0 ? Math.round((savings / income) * 100) : 0;

    monthLabel.textContent = getMonthLabelFromKey(monthKey);
    monthIncomeEl.textContent = income.toFixed(2);
    monthExpenseEl.textContent = expense.toFixed(2);
    monthSavingsPctEl.textContent = `${savingsPct}%`;
  }

  /* ---------- HISTORY (IN-PAGE LIST) ---------- */
  function renderHistory() {
    if (!historyList) return;
    historyList.innerHTML = "";

    if (!history.length) {
      const li = document.createElement("li");
      li.textContent =
        'No saved days yet. After adding entries, click "Save today entries".';
      li.className = "history-empty";
      historyList.appendChild(li);
      return;
    }

    history.forEach((snapshot, index) => {
      const li = document.createElement("li");
      li.className = "history-item-row";

      const dateBtn = document.createElement("button");
      dateBtn.className = "history-item";
      const notesFlag =
        snapshot.notes && snapshot.notes.trim().length > 0
          ? " â€¢ Notes"
          : "";
      dateBtn.textContent = `${formatDisplayDate(
        snapshot.date
      )} (${snapshot.items.length})${notesFlag}`;
      dateBtn.addEventListener("click", () => {
        loadSnapshot(snapshot);
      });

      const notesBtn = document.createElement("button");
      notesBtn.className = "history-notes-btn";
      notesBtn.innerHTML = '<i class="fa-solid fa-note-sticky"></i>';
      notesBtn.title = "Open notes for this day";
      notesBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openNotesModal(snapshot.date);
      });

      const trashBtn = document.createElement("button");
      trashBtn.className = "history-trash-btn";
      trashBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
      trashBtn.title = "Delete this day";
      trashBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const ok = confirm(
          `Delete saved snapshot for ${formatDisplayDate(
            snapshot.date
          )}? This cannot be undone.`
        );
        if (!ok) return;
        history.splice(index, 1);
        saveHistoryToUser();
        renderHistory();
        updateBalanceLineChart();
        updateMonthlySummary();
      });

      li.appendChild(dateBtn);
      li.appendChild(notesBtn);
      li.appendChild(trashBtn);
      historyList.appendChild(li);
    });
  }

  if (historyClearAllBtn) {
    historyClearAllBtn.addEventListener("click", () => {
      const ok = confirm(
        "Clear entire history for this user? This cannot be undone."
      );
      if (!ok) return;
      history = [];
      saveHistoryToUser();
      renderHistory();
      updateBalanceLineChart();
      updateMonthlySummary();
    });
  }

  if (saveDayBtn) {
    saveDayBtn.addEventListener("click", () => {
      const workingDate = getWorkingDate();
      if (!currentDayTransactions.length && !currentNotes.trim()) {
        alert(
          "No transactions or notes to save for this date."
        );
        return;
      }

      const snapshot = {
        date: workingDate,
        items: currentDayTransactions.map((tx) => ({ ...tx })),
        aiLanguage: aiLangSelect ? aiLangSelect.value : "en",
        notes: currentNotes || ""
      };

      const existingIndex = history.findIndex(
        (d) => d.date === workingDate
      );
      if (existingIndex !== -1) {
        const ok = confirm(
          "You already saved a snapshot for this date. Saving again will replace the previous transactions and notes with this one. Continue?"
        );
        if (!ok) return;
        history[existingIndex] = snapshot;
      } else {
        history.push(snapshot);
      }

      saveHistoryToUser();
      renderHistory();
      updateBalanceLineChart();
      updateMonthlySummary();
      showToast("Saved today's entries for this date.");
    });
  }

  function loadSnapshot(snapshot) {
    if (entryDateInput) {
      entryDateInput.value = snapshot.date;
      lastWorkingDate = snapshot.date;
    }
    updateCurrentDateLabel();

    currentDayTransactions = snapshot.items || [];
    currentNotes = snapshot.notes || "";

    updateSummaryAndList();
    updateCharts();
    computeSummaryBelowCharts();

    if (aiLangSelect && snapshot.aiLanguage) {
      aiLangSelect.value = snapshot.aiLanguage;
    }
    updateAIRecommendations();
    updateBudgetCoach();
    updateInsights();
    updateMonthlySummary();
  }

  if (entryDateInput) {
    entryDateInput.addEventListener("change", () => {
      const newDate = entryDateInput.value || getTodayISO();
      if (currentDayTransactions.length > 0) {
        const ok = confirm(
          "Changing the working date will clear current unsaved entries (not notes). It will NOT change history. Continue?"
        );
        if (!ok) {
          entryDateInput.value = lastWorkingDate;
          return;
        }
        currentDayTransactions = [];
        updateSummaryAndList();
        updateCharts(true);
        computeSummaryBelowCharts();
        updateAIRecommendations();
        updateBudgetCoach();
        updateInsights();
      }
      lastWorkingDate = newDate;
      updateCurrentDateLabel();
      currentNotes = "";
      updateMonthlySummary();
    });
  }

  /* ---------- AI RECOMMENDATIONS ---------- */
  function buildDetailedRecommendations(lang) {
    const { income, expense } = getTotals();
    const saving = Math.max(income - expense, 0);
    const total = income || 1;
    const spentPercent =
      total > 0 ? Math.round((expense / total) * 100) : 0;
    const savePercent =
      total > 0 ? Math.round((saving / total) * 100) : 0;

    const workingDate = getWorkingDate();
    const viewScope = currentDayTransactions.length
      ? `for ${formatDisplayDate(
          workingDate
        )} with ${currentDayTransactions.length} transaction(s)`
      : "with no entries yet";

    const messages = {
      en: {
        title: "How your budget looks",
        scope: `You are currently working on data ${viewScope}.`,
        summary: `You are spending about ${spentPercent}% of today's income and saving around ${savePercent}% of it.`,
        rule:
          "The 50/30/20 rule suggests: 50% for needs, 30% for wants, and 20% for savings or debt payments.",
        needsHint:
          "Try to keep essential bills (rent, food, transport, EMIs) close to 50% of income so that there is room for other goals.",
        wantsHint:
          "Use fun spending (shopping, eating out, subscriptions) mindfully so that total expenses stay within 80% of income.",
        savingsLow:
          "Your savings rate is low. Move 5â€“10% from wants into savings to build an emergency fund and future targets.",
        savingsGood:
          "Your savings rate is healthy. Keep this habit and review your budget every few months.",
        noData:
          "Add at least one income and some expenses for today's date to see a detailed summary."
      }
    };

    const m = messages[lang] || messages.en;
    const blocks = [];

    if (currentDayTransactions.length === 0) {
      blocks.push({
        icon: "fa-circle-info",
        title: "",
        text: m.noData
      });
      return blocks;
    }

    blocks.push({
      icon: "fa-scale-balanced",
      title: m.title,
      text: m.summary
    });

    blocks.push({
      icon: "fa-table-list",
      title: "View scope",
      text: m.scope
    });

    blocks.push({
      icon: "fa-diagram-project",
      title: "50/30/20 rule",
      text: m.rule
    });

    blocks.push({
      icon: "fa-house-chimney",
      title: "Needs (50%)",
      text: m.needsHint
    });

    blocks.push({
      icon: "fa-mug-hot",
      title: "Wants (30%)",
      text: m.wantsHint
    });

    if (saving <= 0 || savePercent < 20) {
      blocks.push({
        icon: "fa-piggy-bank",
        title: "Savings (20%)",
        text: m.savingsLow
      });
    } else {
      blocks.push({
        icon: "fa-face-smile-beam",
        title: "Savings (20%)",
        text: m.savingsGood
      });
    }

    return blocks;
  }

  function updateAIRecommendations() {
    if (!aiRecommendationsBox) return;
    const lang = aiLangSelect ? aiLangSelect.value : "en";
    const blocks = buildDetailedRecommendations(lang);

    aiRecommendationsBox.innerHTML = "";
    blocks.forEach((b) => {
      const card = document.createElement("div");
      card.className = "ai-detail-card";

      const iconSpan = document.createElement("span");
      iconSpan.className = "ai-detail-icon";
      iconSpan.innerHTML = `<i class="fa-solid ${b.icon}"></i>`;

      const textBox = document.createElement("div");
      textBox.className = "ai-detail-text";

      if (b.title) {
        const titleEl = document.createElement("h4");
        titleEl.textContent = b.title;
        textBox.appendChild(titleEl);
      }

      const p = document.createElement("p");
      p.textContent = b.text;
      textBox.appendChild(p);

      card.appendChild(iconSpan);
      card.appendChild(textBox);
      aiRecommendationsBox.appendChild(card);
    });
  }


  /* ---------- INSIGHTS BOARD ---------- */
  function calculateBudgetMood() {
    const { income, expense } = getTotals();
    if (income <= 0 && expense <= 0) return "empty";
    if (income <= 0 && expense > 0) return "only-expense";

    const saving = Math.max(income - expense, 0);
    const savePercent = income > 0 ? (saving / income) * 100 : 0;

    if (savePercent >= 20) return "saver";
    if (savePercent >= 10) return "balanced";
    if (savePercent > 0) return "light-saver";
    return "high-spend";
  }

  function getInsightMessages(lang, mood) {
    const packs = {
      en: {
        saver: {
          tag: "Saver mode",
          line: "You are giving future-you a strong advantage today.",
          micro:
            "Lock this pattern with an auto-transfer to savings right after each income."
        },
        balanced: {
          tag: "Balancer",
          line: "Needs and wants are mostly under control.",
          micro: "Try moving one small recurring expense into savings this week."
        },
        "light-saver": {
          tag: "Starter saver",
          line: "You are saving something, which is already better than zero.",
          micro:
            "Pick one category to trim a little next month and track the change."
        },
        "high-spend": {
          tag: "High spending",
          line: "Most of today's income is going out.",
          micro:
            "Mark just one expense as â€˜nonâ€‘negotiableâ€™ and question the rest honestly."
        },
        "only-expense": {
          tag: "No income logged",
          line: "Expenses are tracked, but income is missing for this view.",
          micro:
            "Add income or starting balance to see a clear picture of your flow."
        },
        empty: {
          tag: "No data yet",
          line: "Start by adding at least one transaction.",
          micro:
            "Even a single entry builds the habit of observing your money."
        }
      }
    };

    const base = packs[lang] || packs.en;
    return base[mood] || base.empty;
  }

  function updateInsights() {
    if (!insightTagEl || !insightLineEl || !insightMicroEl) return;
    const lang = aiLangSelect ? aiLangSelect.value : "en";
    const mood = calculateBudgetMood();
    const msg = getInsightMessages(lang, mood);

    insightTagEl.textContent = msg.tag;
    insightLineEl.textContent = msg.line;
    insightMicroEl.textContent = msg.micro;
  }

  /* ---------- AI BUDGET COACH (NEW DESIGN) ---------- */
  function getBudgetStats() {
    const { income, expense } = getTotals();
    const saving = Math.max(income - expense, 0);

    if (income === 0 && expense === 0) {
      return {
        income: 0,
        expense: 0,
        saving: 0,
        spentPercent: 0,
        savePercent: 0,
        score: null
      };
    }

    const total = income;
    const spentPercent = Math.round((expense / total) * 100);
    const savePercent = Math.round((saving / total) * 100);

    let score = 80 + (savePercent - spentPercent) / 2;
    score = Math.max(0, Math.min(100, Math.round(score)));

    return { income, expense, saving, spentPercent, savePercent, score };
  }

function getCoachMessages(lang) {
  const { spentPercent, savePercent } = getBudgetStats();
  const workingDate = getWorkingDate();
  const txCount = currentDayTransactions.length;

  // Calculate 50/30/20 breakdown
  const rule503020Data = compute503020();
  const { needsPct, wantsPct, savingsPct, score, category } = rule503020Data;

  const base = {
    en: {
      todayTitle: "Today's snapshot",
      todayLine:
        txCount > 0
          ? `You are spending about ${spentPercent}% of today's income and saving around ${savePercent}%.`
          : "No entries yet. Add at least one income and some expenses to see a full snapshot.",
      scopeLine:
        txCount > 0
          ? `You are working on ${formatDisplayDate(workingDate)} with ${txCount} transaction(s).`
          : `Currently viewing ${formatDisplayDate(workingDate)} with no entries yet.`,
      ruleTitle: "50/30/20 rule breakdown",
      ruleLine:
        txCount > 0
          ? `Your current split: Needs ${needsPct}% | Wants ${wantsPct}% | Savings ${savingsPct}%. Target is 50/30/20.`
          : "The 50/30/20 rule suggests: 50% for needs, 30% for wants, and 20% for savings or debt payments.",
      tipsTitle: "Smart actions based on your data",
      tips: generateSmartTips(rule503020Data),
      noDataTips: [
        "Start by adding your main income for the day or month.",
        "Add just 2-3 expenses to see a clear picture.",
        "Use notes to write what you want to improve this month.",
        "Set a realistic budget target before you start tracking.",
        "Categorize every transaction clearly for better insights.",
        "Plan one financial goal like emergency fund or debt payoff.",
        "Check your balance daily to stay aware of your money flow."
      ]
    }
  };

  return base[lang] || base.en;
}
function generateSmartTips(data) {
  const { needsPct, wantsPct, savingsPct, score, income, expense, needs, wants, savings } = data;
  
  const tips = [];

  // If no income, give basic tips
  if (income <= 0) {
    return [
      "Add at least one income entry to see personalized recommendations.",
      "Start tracking small daily expenses to build the habit.",
      "Set a weekly spending limit and monitor it closely."
    ];
  }

  // NEEDS tips (target: 50%)
  if (needsPct > 50) {
    tips.push(`Your needs are ${needsPct}% of income (target: 50%). Try to reduce one fixed bill like electricity or subscriptions.`);
    tips.push("Review your rent, utilities, and transport costs. Can you negotiate or find cheaper alternatives?");
    tips.push("Consider meal planning to reduce grocery bills by 10-15%.");
  } else if (needsPct < 40) {
    tips.push(`Your needs are only ${needsPct}%. Great control! Make sure you are not under-investing in essentials like health.`);
  } else {
    tips.push(`Your needs spending (${needsPct}%) is close to the 50% target. Keep monitoring this monthly.`);
  }

  // WANTS tips (target: 30%)
  if (wantsPct > 30) {
    tips.push(`Your wants are ${wantsPct}% of income (target: 30%). Identify 2-3 discretionary expenses you can cut this month.`);
    tips.push("Track eating out, shopping, and entertainment separately. Pick one category to reduce by 20%.");
    tips.push("Use the 24-hour rule: wait one day before making any non-essential purchase.");
    tips.push("Replace one paid subscription with a free alternative this month.");
  } else if (wantsPct < 20) {
    tips.push(`Your wants spending is only ${wantsPct}%. You have room to enjoy life a bit more within the 30% guideline.`);
  } else {
    tips.push(`Your wants spending (${wantsPct}%) is healthy. Keep balancing enjoyment with savings goals.`);
  }

  // SAVINGS tips (target: 20%)
  if (savingsPct < 20) {
    tips.push(`You are saving ${savingsPct}% (target: 20%). Try moving 5% from wants into savings this month.`);
    tips.push("Automate savings: transfer 20% of income to a separate account immediately after receiving it.");
    tips.push("Set up a small emergency fund first before focusing on investments.");
    tips.push("Challenge yourself: save every 100 rupee note you receive for one month.");
  } else if (savingsPct >= 20 && savingsPct < 30) {
    tips.push(`Excellent! You are saving ${savingsPct}%. Keep this habit and consider investing surplus for growth.`);
    tips.push("Start a recurring deposit or SIP with your savings to build wealth.");
  } else {
    tips.push(`Outstanding! You are saving ${savingsPct}% of income. Make sure your savings are invested wisely.`);
    tips.push("Consider diversifying: emergency fund, retirement account, and growth investments.");
  }

  // SCORE-based tips
  if (score >= 80) {
    tips.push("Your budget score is excellent. Share your strategy with friends to inspire them!");
  } else if (score >= 60) {
    tips.push("Good progress! Small tweaks in wants spending can push your score above 80.");
  } else if (score >= 40) {
    tips.push("Your budget needs attention. Focus on the category that is furthest from target.");
  } else {
    tips.push("Budget alert! Review your top 5 expenses and identify what can be reduced immediately.");
  }

  // General smart tips
  tips.push("Write down one small monthly bill you can reduce this week.");
  tips.push("Decide a fixed day (like Sunday) to review this tracker each week.");
  tips.push("Use cash for discretionary spending to avoid impulse purchases.");
  tips.push("Track every expense for 7 days straight to spot hidden leaks.");

  return tips;
}



  const aiChipSpendVal = document.getElementById("ai-chip-spend-val");
  const aiChipSaveVal = document.getElementById("ai-chip-save-val");
  const aiChipScoreVal = document.getElementById("ai-chip-score-val");
  const aiPanelToday = document.getElementById("ai-panel-today");
  const aiPanelRule = document.getElementById("ai-panel-rule");
  const aiPanelTips = document.getElementById("ai-panel-tips");
  const aiModeTabs = document.querySelectorAll(".ai-mode-tab");

  let currentAIMode = "today";

function renderCoachPanels(lang) {
  if (!aiPanelToday || !aiPanelRule || !aiPanelTips) return;

  const msg = getCoachMessages(lang);
  const { income, expense, saving } = getBudgetStats();
  const { needsPct, wantsPct, savingsPct, needs, wants, savings } = compute503020();

  aiPanelToday.innerHTML = `
    <div class="ai-detail-card">
      <span class="ai-detail-icon"><i class="fa-solid fa-gauge-high"></i></span>
      <div class="ai-detail-text">
        <h4>${msg.todayTitle}</h4>
        <p>${msg.todayLine}</p>
        <p class="ai-line-mini">
          Income: ${income.toFixed(2)} | Expenses: ${expense.toFixed(2)} | Saving: ${saving.toFixed(2)}
        </p>
      </div>
    </div>
    <div class="ai-detail-card">
      <span class="ai-detail-icon"><i class="fa-solid fa-location-dot"></i></span>
      <div class="ai-detail-text">
        <h4>View scope</h4>
        <p>${msg.scopeLine}</p>
      </div>
    </div>
  `;

  aiPanelRule.innerHTML = `
    <div class="ai-detail-card">
      <span class="ai-detail-icon"><i class="fa-solid fa-scale-balanced"></i></span>
      <div class="ai-detail-text">
        <h4>${msg.ruleTitle}</h4>
        <p>${msg.ruleLine}</p>
      </div>
    </div>
    <div class="ai-detail-card">
      <span class="ai-detail-icon"><i class="fa-solid fa-chart-pie"></i></span>
      <div class="ai-detail-text">
        <h4>Your breakdown</h4>
        <p>Needs: Rs.${needs.toFixed(0)} (${needsPct}%) | Wants: Rs.${wants.toFixed(0)} (${wantsPct}%) | Savings: Rs.${savings.toFixed(0)} (${savingsPct}%)</p>
        <p class="ai-line-mini">Target: 50% needs, 30% wants, 20% savings</p>
      </div>
    </div>
  `;

  const tips = (currentDayTransactions.length ? msg.tips : msg.noDataTips) || [];
  aiPanelTips.innerHTML = tips
    .map(
      (t) => `
      <div class="ai-detail-card">
        <span class="ai-detail-icon"><i class="fa-solid fa-lightbulb"></i></span>
        <div class="ai-detail-text">
          <p>${t}</p>
        </div>
      </div>`
    )
    .join("");
}


  function updateBudgetCoach() {
    if (!aiChipSpendVal || !aiChipSaveVal || !aiChipScoreVal) return;

    const { spentPercent, savePercent, score } = getBudgetStats();
    const lang = aiLangSelect ? aiLangSelect.value : "en";

    aiChipSpendVal.textContent = `${spentPercent}%`;
    aiChipSaveVal.textContent = `${savePercent}%`;
    aiChipScoreVal.textContent = Number.isFinite(score) ? String(score) : "-";

    renderCoachPanels(lang);

    if (aiPanelToday && aiPanelRule && aiPanelTips) {
      aiPanelToday.classList.toggle("hidden", currentAIMode !== "today");
      aiPanelRule.classList.toggle("hidden", currentAIMode !== "rule");
      aiPanelTips.classList.toggle("hidden", currentAIMode !== "tips");
    }
  }

  if (aiModeTabs && aiModeTabs.length) {
    aiModeTabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.mode || "today";
        currentAIMode = mode;

        aiModeTabs.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        updateBudgetCoach();
      });
    });
  }

/* ---------- INITIALIZE ---------- */
function initAppForUser() {
  const rec = getCurrentUserRecord();

  // Do NOT overwrite entryDateInput if it was already set from lastHistoryDate
  if (entryDateInput && !entryDateInput.value) {
    entryDateInput.value = getTodayISO();
  }

  lastWorkingDate = entryDateInput ? entryDateInput.value : getTodayISO();
  updateCurrentDateLabel();

  currentDayTransactions = [];
  currentNotes = "";

  loadHistoryFromUser();

  // Load snapshot if coming from day-history or summary
  const historyDate = localStorage.getItem("moneyApp_lastHistoryDate");
  const summaryDate = localStorage.getItem("moneyApp_lastSummaryDate");

  let targetDate = null;
  if (historyDate) {
    targetDate = historyDate;
  } else if (summaryDate) {
    targetDate = summaryDate;
  }

  if (targetDate) {
    const snap = history.find((d) => d.date === targetDate);
    if (snap) {
      loadSnapshot(snap);
    }
    if (historyDate) {
      localStorage.removeItem("moneyApp_lastHistoryDate");
    }
    if (summaryDate) {
      localStorage.removeItem("moneyApp_lastSummaryDate");
    }
    return;
  }

  // Normal first-load path
  updateSummaryAndList();
  initCharts();
  renderHistory();
  updateAIRecommendations();
  updateBudgetCoach();
  updateInsights();
  updateBalanceLineChart();
  updateMonthlySummary();

  if (aiLangSelect) {
    aiLangSelect.value = rec.lastLanguage || "en";
  }
}

initAppForUser();

});
