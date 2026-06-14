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
        monthHistory: [],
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

  const entryYearInput = document.getElementById("entry-year");
  const currentYearLabel = document.getElementById("current-year-label");

  const incomeCanvas = document.getElementById("incomeChart");
  const expenseCanvas = document.getElementById("expenseChart");
  const incomeLegendBox = document.getElementById("incomeLegend");
  const expenseLegendBox = document.getElementById("expenseLegend");

  const sumTotalTx = document.getElementById("sum-total-tx");
  const sumAvgIncome = document.getElementById("sum-avg-income");
  const sumAvgExpense = document.getElementById("sum-avg-expense");
  const sumTopExpense = document.getElementById("sum-top-expense");

  const saveYearBtn = document.getElementById("save-year-btn");

  const aiChipSpendVal = document.getElementById("ai-chip-spend-val");
  const aiChipSaveVal = document.getElementById("ai-chip-save-val");
  const aiChipScoreVal = document.getElementById("ai-chip-score-val");
  const aiPanelToday = document.getElementById("ai-panel-today");
  const aiPanelRule = document.getElementById("ai-panel-rule");
  const aiPanelTips = document.getElementById("ai-panel-tips");
  const aiModeTabs = document.querySelectorAll(".ai-mode-tab");

  /* ---------- MONEY CALCULATOR (copied from month.js) ---------- */
  const mcDisplay = document.getElementById("mc-display");
  const mcHistory = document.getElementById("mc-history");
  const mcExtra = document.getElementById("mc-extra");
  const mcModeEl = document.getElementById("mc-mode");
  const mcButtons = document.querySelectorAll(".money-calc-grid button");

  let mcCurrent = "0";
  let mcPrev = null;
  let mcOp = null;
  let mcJustEq = false;
  const GST_RATE = 0.18;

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
      case "×":
        res = a * b;
        break;
      case "÷":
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
      mcExtra.textContent = `Base: Rs.${val.toFixed(
        2
      )}, GST: Rs.${gst.toFixed(2)}, Total: Rs.${total.toFixed(2)}`;
    mcCurrent = String(total.toFixed(2));
    mcUpdateDisplay();
  }

  function mcGSTMinus() {
    const val = parseFloat(mcCurrent) || 0;
    const base = val / (1 + GST_RATE);
    const gst = val - base;
    mcSetMode("GST-");
    if (mcExtra)
      mcExtra.textContent = `Total: Rs.${val.toFixed(
        2
      )}, Base: Rs.${base.toFixed(2)}, GST part: Rs.${gst.toFixed(2)}`;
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
      mcExtra.textContent = `Rs.${total.toFixed(
        2
      )} / ${n} people = Rs.${per.toFixed(2)} per person`;
  }

  function mcRule503020() {
    const income = parseFloat(mcCurrent) || 0;
    mcSetMode("50/30/20");
    const needs = income * 0.5;
    const wants = income * 0.3;
    const save = income * 0.2;
    if (mcExtra)
      mcExtra.textContent = `Needs: Rs.${needs.toFixed(
        0
      )}, Wants: Rs.${wants.toFixed(0)}, Savings: Rs.${save.toFixed(0)}`;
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
      mcExtra.textContent = `Save Rs.${perMonth.toFixed(
        0
      )} per month for ${months} months to reach Rs.${goal.toFixed(0)}.`;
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
      mcExtra.textContent = `Loan Rs.${principal.toFixed(
        0
      )} at ${r}% for ${n} months → EMI ≈ Rs.${emi.toFixed(0)}.`;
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
          mcSetOp("-");
          break;
        case "multiply":
          mcSetOp("×");
          break;
        case "divide":
          mcSetOp("÷");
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

  /* ---------- STATE ---------- */
  let currentYearTransactions = [];
  let yearHistory = [];
  let lastWorkingYear = null;
  let incomeChart = null;
  let expenseChart = null;
  let toastTimeout = null;
  let currentAIMode = "today";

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

  /* ---------- THEME ---------- */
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
      const rec = getCurrentUserRecord();
      rec.theme = isDark ? "dark" : "light";
      saveCurrentUserRecord(rec);
    });
  }

// ---------- YEAR HELPERS ----------
function getThisYear() {
  const d = new Date();
  return String(d.getFullYear());
}

// value set by year-history.js
const lastYearKeyFromHistory = localStorage.getItem("moneyApp_lastYearKey");

function getWorkingYear() {
  return entryYearInput && entryYearInput.value
    ? entryYearInput.value
    : getThisYear();
}

// initialise input: prefer lastYearKey if present
if (entryYearInput) {
  if (lastYearKeyFromHistory) {
    entryYearInput.value = lastYearKeyFromHistory;
  } else if (!entryYearInput.value) {
    entryYearInput.value = getThisYear();
  }
}
lastWorkingYear = entryYearInput ? entryYearInput.value : getThisYear();

function updateCurrentYearLabel() {
  const y = getWorkingYear();
  if (currentYearLabel) currentYearLabel.textContent = y;
}
updateCurrentYearLabel();

  /* ---------- HISTORY ---------- */
  function loadYearHistoryFromUser() {
    const rec = getCurrentUserRecord();
    yearHistory = rec.yearHistory || [];
  }

  function saveYearHistoryToUser() {
    const rec = getCurrentUserRecord();
    rec.yearHistory = yearHistory;
    saveCurrentUserRecord(rec);
  }

  loadYearHistoryFromUser();

  /* ---------- RESET BUTTON ---------- */
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (!currentYearTransactions.length) {
        alert("No transactions to reset for this year.");
        return;
      }
      const ok = confirm(
        "Reset will clear all transactions for this year. Continue?"
      );
      if (!ok) return;
      currentYearTransactions = [];
      updateSummaryAndList();
      updateCharts(true);
      computeSummaryBelowCharts();
      updateBudgetCoach();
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
        createdAt: new Date().toLocaleDateString()
      };

      currentYearTransactions.push(tx);
      updateSummaryAndList();
      updateCharts();
      computeSummaryBelowCharts();
      updateBudgetCoach();

      text.value = "";
      amount.value = "";
      type.value = "income";
      text.focus();
    });
  }

  function getTotals() {
    let income = 0;
    let expense = 0;
    currentYearTransactions.forEach((t) => {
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
        category: "no-income",
        needs: 0,
        wants: 0,
        savings: 0
      };
    }

    let needs = 0;
    let wants = 0;
    currentYearTransactions.forEach((t) => {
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
    currentYearTransactions.forEach((t) => {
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
  const INCOME_COLORS = ["#4ade80", "#22c55e", "#a3e635", "#16a34a", "#bbf7d0"];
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
        plugins: {
          legend: { display: false }
        },
        animation: { duration: 500, easing: "easeOutQuad" }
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
        plugins: {
          legend: { display: false }
        },
        animation: { duration: 500, easing: "easeOutQuad" }
      }
    });

    renderLegend(incomeLegendBox, incomeData);
    renderLegend(expenseLegendBox, expenseData);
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
    const incomeTx = currentYearTransactions.filter((t) => t.amount > 0);
    const expenseTx = currentYearTransactions.filter((t) => t.amount < 0);

    const avgIncome =
      incomeTx.length > 0 ? income / incomeTx.length : 0;
    const avgExpense =
      expenseTx.length > 0 ? expense / expenseTx.length : 0;

    if (sumTotalTx) sumTotalTx.textContent = currentYearTransactions.length.toString();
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

    if (!currentYearTransactions.length) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "history-empty";
      emptyLi.textContent =
        "No transactions yet. Add income or expense to see this year's flow.";
      list.appendChild(emptyLi);
      computeSummaryBelowCharts();
      return;
    }

    currentYearTransactions.forEach((tx) => {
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
      delBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
      delBtn.addEventListener("click", () => {
        currentYearTransactions = currentYearTransactions.filter(
          (t) => t.id !== tx.id
        );
        updateSummaryAndList();
        updateCharts();
        computeSummaryBelowCharts();
        updateBudgetCoach();
      });

      rightBox.appendChild(amtSpan);
      rightBox.appendChild(delBtn);
      li.appendChild(main);
      li.appendChild(rightBox);
      list.appendChild(li);
    });

    computeSummaryBelowCharts();
  }

  /* ---------- AI BUDGET COACH ---------- */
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

  function generateSmartTips(data) {
    const { needsPct, wantsPct, savingsPct, score, income } = data;
    const tips = [];

    if (income <= 0) {
      return [
        "Add at least one income entry to see personalized recommendations.",
        "Start tracking small monthly expenses to build the habit.",
        "Set one yearly savings target and track progress."
      ];
    }

    if (needsPct > 50) {
      tips.push(
        `Your needs are ${needsPct}% of income (target: 50%). Try to reduce one fixed bill like electricity or subscriptions.`
      );
      tips.push(
        "Review your rent, utilities, and transport costs. Can you negotiate or find cheaper alternatives?"
      );
      tips.push("Consider meal planning to reduce grocery bills by 10–15%.");
    } else if (needsPct < 40) {
      tips.push(
        `Your needs are only ${needsPct}%. Great control! Make sure you are not under-investing in essentials like health.`
      );
    } else {
      tips.push(
        `Your needs spending (${needsPct}%) is close to the 50% target. Keep monitoring this every few months.`
      );
    }

    if (wantsPct > 30) {
      tips.push(
        `Your wants are ${wantsPct}% of income (target: 30%). Identify 2–3 discretionary expenses you can cut this year.`
      );
      tips.push(
        "Track eating out, shopping, and entertainment separately. Pick one category to reduce by 20%."
      );
    } else if (wantsPct < 20) {
      tips.push(
        `Your wants spending is only ${wantsPct}%. You have room to enjoy life a bit more within the 30% guideline.`
      );
    } else {
      tips.push(
        `Your wants spending (${wantsPct}%) is healthy. Keep balancing enjoyment with savings goals.`
      );
    }

    if (savingsPct < 20) {
      tips.push(
        `You are saving ${savingsPct}% (target: 20%). Try moving 5% from wants into savings this year.`
      );
      tips.push(
        "Automate savings: transfer 20% of income to a separate account as soon as you receive it."
      );
    } else if (savingsPct >= 20 && savingsPct < 30) {
      tips.push(
        `Excellent! You are saving ${savingsPct}%. Keep this habit and consider investing surplus for growth.`
      );
    } else {
      tips.push(
        `Outstanding! You are saving ${savingsPct}% of income. Make sure your savings are invested wisely.`
      );
    }

    if (score >= 80) {
      tips.push(
        "Your budget score is excellent. Keep reviewing at least once a quarter."
      );
    } else if (score >= 60) {
      tips.push(
        "Good progress! Small tweaks in wants spending can push your score above 80."
      );
    } else if (score >= 40) {
      tips.push(
        "Your budget needs attention. Focus on the category that is furthest from target."
      );
    } else {
      tips.push(
        "Budget alert! Review your top 5 expenses and identify what can be reduced immediately."
      );
    }

    return tips;
  }

  function getCoachMessages(lang) {
    const { spentPercent, savePercent } = getBudgetStats();
    const workingYear = getWorkingYear();
    const txCount = currentYearTransactions.length;
    const rule503020Data = compute503020();
    const { needsPct, wantsPct, savingsPct } = rule503020Data;

    const base = {
      en: {
        todayTitle: "This year's snapshot",
        todayLine:
          txCount > 0
            ? `You are spending about ${spentPercent}% of this year's income and saving around ${savePercent}%.`
            : "No entries yet. Add at least one income and some expenses to see a full snapshot.",
        scopeLine:
          txCount > 0
            ? `You are working on ${workingYear} with ${txCount} transaction(s).`
            : `Currently viewing ${workingYear} with no entries yet.`,
        ruleTitle: "50/30/20 rule breakdown",
        ruleLine:
          txCount > 0
            ? `Your current split: Needs ${needsPct}% | Wants ${wantsPct}% | Savings ${savingsPct}%. Target is 50/30/20.`
            : "The 50/30/20 rule suggests: 50% for needs, 30% for wants, and 20% for savings or debt payments.",
        tipsTitle: "Smart actions based on your data",
        tips: generateSmartTips(rule503020Data),
        noDataTips: [
          "Start by adding your main income for the year.",
          "Add a few typical monthly expenses to see an approximate year view.",
          "Set a yearly savings target and track it here."
        ]
      }
    };

    return base[lang] || base.en;
  }

  function renderCoachPanels(lang) {
    if (!aiPanelToday || !aiPanelRule || !aiPanelTips) return;

    const msg = getCoachMessages(lang);
    const { income, expense, saving, spentPercent, savePercent, score } =
      getBudgetStats();
    const {
      needsPct,
      wantsPct,
      savingsPct,
      needs,
      wants,
      savings
    } = compute503020();

    aiPanelToday.innerHTML = `
${msg.todayLine}

Income: ${income.toFixed(2)} | Expenses: ${expense.toFixed(
      2
    )} | Saving: ${saving.toFixed(2)}

${msg.scopeLine}
`;

    aiPanelRule.innerHTML = `
${msg.ruleLine}

Needs: Rs.${needs.toFixed(0)} (${needsPct}%) | Wants: Rs.${wants.toFixed(
      0
    )} (${wantsPct}%) | Savings: Rs.${savings.toFixed(
      0
    )} (${savingsPct}%)

Target: 50% needs, 30% wants, 20% savings
`;

    const tipsArr =
      currentYearTransactions.length === 0 ? msg.noDataTips : msg.tips;

    aiPanelTips.innerHTML = "";
    tipsArr.forEach((t) => {
      const li = document.createElement("p");
      li.textContent = "• " + t;
      aiPanelTips.appendChild(li);
    });

    if (aiChipSpendVal) aiChipSpendVal.textContent = spentPercent + "%";
    if (aiChipSaveVal) aiChipSaveVal.textContent = savePercent + "%";
    if (aiChipScoreVal)
      aiChipScoreVal.textContent = score === null ? "-" : String(score);
  }

  function updateBudgetCoach() {
    const lang = "en";
    renderCoachPanels(lang);
  }

  aiModeTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-mode");
      if (!mode) return;
      currentAIMode = mode;

      aiModeTabs.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      aiPanelToday.classList.add("hidden");
      aiPanelRule.classList.add("hidden");
      aiPanelTips.classList.add("hidden");

      if (mode === "today") aiPanelToday.classList.remove("hidden");
      else if (mode === "rule") aiPanelRule.classList.remove("hidden");
      else if (mode === "tips") aiPanelTips.classList.remove("hidden");
    });
  });

  /* ---------- SAVE YEAR SNAPSHOT ---------- */
  if (saveYearBtn) {
    saveYearBtn.addEventListener("click", () => {
      const workingYear = getWorkingYear();
      if (!currentYearTransactions.length) {
        alert("No transactions to save for this year.");
        return;
      }

      const snapshot = {
        year: workingYear,
        items: currentYearTransactions.map((tx) => ({ ...tx }))
      };

      const existingIndex = yearHistory.findIndex(
        (d) => d.year === workingYear
      );
      if (existingIndex !== -1) {
        const ok = confirm(
          "You already saved a snapshot for this year. Replace it?"
        );
        if (!ok) return;
        yearHistory[existingIndex] = snapshot;
      } else {
        yearHistory.push(snapshot);
      }

      saveYearHistoryToUser();
      showToast("Saved this year's entries.");
    });
  }

  /* ---------- YEAR INPUT CHANGE ---------- */
  if (entryYearInput) {
    entryYearInput.addEventListener("change", () => {
      const newYear = entryYearInput.value || getThisYear();
      if (currentYearTransactions.length > 0) {
        const ok = confirm(
          "Changing the working year will clear current unsaved entries. Continue?"
        );
        if (!ok) {
          entryYearInput.value = lastWorkingYear;
          return;
        }
        currentYearTransactions = [];
        updateSummaryAndList();
        updateCharts(true);
        computeSummaryBelowCharts();
        updateBudgetCoach();
      }
      lastWorkingYear = newYear;
      updateCurrentYearLabel();
    });
  }

// INITIAL RENDER
if (lastYearKeyFromHistory) {
  // find the saved snapshot for that year
  const snap = yearHistory?.find((d) => d.year === lastYearKeyFromHistory);
  if (snap) {
    currentYearTransactions = snap.items || [];
    updateSummaryAndList();
    updateCharts();
    computeSummaryBelowCharts();
    updateBudgetCoach();
  } else {
    // fallback if not found
    updateSummaryAndList();
    updateCharts(true);
    computeSummaryBelowCharts();
    updateBudgetCoach();
  }
  // clear the key so refresh uses normal logic
  localStorage.removeItem("moneyApp_lastYearKey");
} else {
  updateSummaryAndList();
  updateCharts(true);
  computeSummaryBelowCharts();
  updateBudgetCoach();
}

});
