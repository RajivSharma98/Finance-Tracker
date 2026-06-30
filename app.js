// Storage Manager
const StorageManager = {
  saveUsers: (users) => {
    localStorage.setItem("fintrack_users", JSON.stringify(users));
  },
  getUsers: () => {
    return JSON.parse(localStorage.getItem("fintrack_users")) || {};
  },
  saveTransactions: (username, transactions) => {
    localStorage.setItem(
      `fintrack_transactions_${username}`,
      JSON.stringify(transactions),
    );
  },
  getTransactions: (username) => {
    return (
      JSON.parse(localStorage.getItem(`fintrack_transactions_${username}`)) ||
      []
    );
  },
  saveDarkMode: (isDark) => {
    localStorage.setItem("fintrack_darkmode", isDark);
  },
  getDarkMode: () => {
    return localStorage.getItem("fintrack_darkmode") === "true";
  },
};

// App State
let currentUser = null;
let transactions = [];
let chart = null;

// DOM Elements
const app = document.getElementById("app");
const loginPage = document.getElementById("loginPage");
const registerPage = document.getElementById("registerPage");
const dashboardPage = document.getElementById("dashboardPage");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const switchToRegister = document.getElementById("switchToRegister");
const switchToLogin = document.getElementById("switchToLogin");
const logoutBtn = document.getElementById("logoutBtn");
const userName = document.getElementById("userName");
const addTransactionBtn = document.getElementById("addTransactionBtn");
const transactionModal = document.getElementById("transactionModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");
const transactionForm = document.getElementById("transactionForm");
const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");
const transactionsTableBody = document.getElementById("transactionsTableBody");
const noTransactionsMessage = document.getElementById("noTransactionsMessage");
const balanceValue = document.getElementById("balanceValue");
const incomeValue = document.getElementById("incomeValue");
const expenseValue = document.getElementById("expenseValue");
const transactionCount = document.getElementById("transactionCount");
const darkModeToggle = document.getElementById("darkModeToggle");
const settingsDarkMode = document.getElementById("settingsDarkMode");
const resetDataBtn = document.getElementById("resetDataBtn");
const settingsResetBtn = document.getElementById("settingsResetBtn");
const navItems = document.querySelectorAll(".nav-item");
const dashboardView = document.getElementById("dashboardView");
const settingsView = document.getElementById("settingsView");

// Event Listeners - Authentication
loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = document.getElementById("loginUsername").value;
  const password = document.getElementById("loginPassword").value;

  const users = StorageManager.getUsers();
  if (users[username] && users[username].password === password) {
    currentUser = username;
    transactions = StorageManager.getTransactions(username);
    showDashboard();
    loginForm.reset();
  } else {
    alert("Invalid username or password");
  }
});

registerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = document.getElementById("regUsername").value;
  const password = document.getElementById("regPassword").value;

  const users = StorageManager.getUsers();
  if (users[username]) {
    alert("Username already exists");
    return;
  }

  users[username] = { password };
  StorageManager.saveUsers(users);
  alert("Account created successfully! Please login.");
  switchToLogin.click();
  registerForm.reset();
});

switchToRegister.addEventListener("click", (e) => {
  e.preventDefault();
  loginPage.classList.remove("active");
  registerPage.classList.add("active");
});

switchToLogin.addEventListener("click", (e) => {
  e.preventDefault();
  registerPage.classList.remove("active");
  loginPage.classList.add("active");
});

logoutBtn.addEventListener("click", () => {
  currentUser = null;
  transactions = [];
  showLoginPage();
});

// Event Listeners - Navigation
navItems.forEach((item) => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    navItems.forEach((nav) => nav.classList.remove("active"));
    item.classList.add("active");

    const view = item.dataset.view;
    if (view === "dashboard") {
      dashboardView.classList.remove("hidden");
      settingsView.classList.add("hidden");
    } else if (view === "settings") {
      dashboardView.classList.add("hidden");
      settingsView.classList.remove("hidden");
    }
  });
});

// Event Listeners - Transactions
addTransactionBtn.addEventListener("click", () => {
  transactionForm.reset();
  document.querySelector('input[name="type"][value="income"]').checked = true;
  document.getElementById("txDate").valueAsDate = new Date();
  transactionModal.classList.remove("hidden");
});

closeModalBtn.addEventListener("click", () => {
  transactionModal.classList.add("hidden");
});

cancelModalBtn.addEventListener("click", () => {
  transactionModal.classList.add("hidden");
});

transactionModal.addEventListener("click", (e) => {
  if (e.target === transactionModal) {
    transactionModal.classList.add("hidden");
  }
});

transactionForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const type = document.querySelector('input[name="type"]:checked').value;
  const description = document.getElementById("txDescription").value;
  const amount = parseFloat(document.getElementById("txAmount").value);
  const date = document.getElementById("txDate").value;
  const category = document.getElementById("txCategory").value;

  const transaction = {
    id: Date.now(),
    type,
    description,
    amount,
    date,
    category,
  };

  transactions.push(transaction);
  StorageManager.saveTransactions(currentUser, transactions);
  updateDashboard();
  transactionModal.classList.add("hidden");
});

searchInput.addEventListener("input", updateTransactionTable);
filterType.addEventListener("change", updateTransactionTable);

// Event Listeners - Settings
darkModeToggle.addEventListener("change", toggleDarkMode);
settingsDarkMode.addEventListener("change", toggleDarkMode);
resetDataBtn.addEventListener("click", resetData);
settingsResetBtn.addEventListener("click", resetData);

// Functions
function showLoginPage() {
  loginPage.classList.add("active");
  registerPage.classList.remove("active");
  dashboardPage.classList.remove("active");
}

function showDashboard() {
  loginPage.classList.remove("active");
  registerPage.classList.remove("active");
  dashboardPage.classList.add("active");
  userName.textContent = currentUser;
  updateDashboard();
}

function updateDashboard() {
  updateMetrics();
  updateChart();
  updateTransactionTable();
  updateDarkMode();
}

function updateMetrics() {
  let totalIncome = 0;
  let totalExpense = 0;

  transactions.forEach((tx) => {
    if (tx.type === "income") {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
    }
  });

  const balance = totalIncome - totalExpense;
  balanceValue.textContent = `$${balance.toFixed(2)}`;
  incomeValue.textContent = `$${totalIncome.toFixed(2)}`;
  expenseValue.textContent = `$${totalExpense.toFixed(2)}`;
  transactionCount.textContent = transactions.length;
}

function updateChart() {
  const ctx = document.getElementById("cashFlowChart").getContext("2d");

  const monthlyData = getMonthlyData();

  if (chart) {
    chart.destroy();
  }

  chart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["Income vs Expenses"],
      datasets: [
        {
          label: "Income",
          data: [monthlyData.income],
          backgroundColor: "#16a34a",
          borderRadius: 6,
        },
        {
          label: "Expenses",
          data: [monthlyData.expense],
          backgroundColor: "#dc2626",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        y: {
          beginAtZero: true,
          max: Math.max(monthlyData.income, monthlyData.expense) * 1.2,
        },
      },
      plugins: {
        legend: {
          position: "top",
        },
      },
    },
  });
}

function getMonthlyData() {
  let income = 0;
  let expense = 0;
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  transactions.forEach((tx) => {
    const txDate = new Date(tx.date);
    if (
      txDate.getMonth() === currentMonth &&
      txDate.getFullYear() === currentYear
    ) {
      if (tx.type === "income") {
        income += tx.amount;
      } else {
        expense += tx.amount;
      }
    }
  });

  return { income, expense };
}

function updateTransactionTable() {
  const searchTerm = searchInput.value.toLowerCase();
  const typeFilter = filterType.value;

  const filtered = transactions.filter((tx) => {
    const matchesSearch =
      tx.description.toLowerCase().includes(searchTerm) ||
      tx.category.toLowerCase().includes(searchTerm);
    const matchesType = !typeFilter || tx.type === typeFilter;
    return matchesSearch && matchesType;
  });

  transactionsTableBody.innerHTML = "";

  if (filtered.length === 0) {
    noTransactionsMessage.classList.remove("hidden");
    return;
  }

  noTransactionsMessage.classList.add("hidden");

  filtered.forEach((tx) => {
    const row = document.createElement("tr");
    const amountColor = tx.type === "income" ? "#16a34a" : "#dc2626";
    const amountSign = tx.type === "income" ? "+" : "-";

    row.innerHTML = `
            <td>${new Date(tx.date).toLocaleDateString()}</td>
            <td>${tx.description}</td>
            <td>${tx.category}</td>
            <td style="color: ${amountColor}; font-weight: bold;">${amountSign}$${tx.amount.toFixed(2)}</td>
            <td>
                <button class="btn-delete" onclick="deleteTransaction(${tx.id})">Delete</button>
            </td>
        `;
    transactionsTableBody.appendChild(row);
  });
}

function deleteTransaction(id) {
  if (confirm("Are you sure you want to delete this transaction?")) {
    transactions = transactions.filter((tx) => tx.id !== id);
    StorageManager.saveTransactions(currentUser, transactions);
    updateDashboard();
  }
}

function toggleDarkMode() {
  const isDark = darkModeToggle.checked;
  document.body.classList.toggle("dark-mode", isDark);
  settingsDarkMode.checked = isDark;
  darkModeToggle.checked = isDark;
  StorageManager.saveDarkMode(isDark);
}

function updateDarkMode() {
  const isDark = StorageManager.getDarkMode();
  document.body.classList.toggle("dark-mode", isDark);
  darkModeToggle.checked = isDark;
  settingsDarkMode.checked = isDark;
}

function resetData() {
  if (
    confirm("Are you sure you want to reset all data? This cannot be undone.")
  ) {
    transactions = [];
    StorageManager.saveTransactions(currentUser, transactions);
    updateDashboard();
  }
}

// Initialize
window.addEventListener("DOMContentLoaded", () => {
  const savedDarkMode = StorageManager.getDarkMode();
  document.body.classList.toggle("dark-mode", savedDarkMode);
  darkModeToggle.checked = savedDarkMode;
  settingsDarkMode.checked = savedDarkMode;
});
