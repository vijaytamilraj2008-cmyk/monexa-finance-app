document.addEventListener("DOMContentLoaded", () => {
  /* ---------- DOM ---------- */

  const registerForm = document.getElementById("register-form");
  const registerUsername = document.getElementById("register-username");
  const registerPassword = document.getElementById("register-password");

  const loginForm = document.getElementById("login-form");
  const loginUsername = document.getElementById("login-username");
  const loginPassword = document.getElementById("login-password");
  const passwordToggle = document.getElementById("password-toggle");

  /* ---------- STORAGE HELPERS ---------- */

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

  /* ---------- REGISTER ---------- */

  if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const username = registerUsername.value.trim();
      const password = registerPassword.value;

      if (!username || !password) {
        alert("Please enter username and password.");
        return;
      }

      const users = loadUsers();

      if (users[username]) {
        alert("User already exists. Please choose another name or login.");
        return;
      }

      users[username] = {
        password,
        history: [],
        theme: "light",
        lastLanguage: "en"
      };

      saveUsers(users);

      alert("Account created. You can now log in.");
      window.location.href = "login.html";
    });
  }

  /* ---------- LOGIN ---------- */

  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const username = loginUsername.value.trim();
      const password = loginPassword.value;

      if (!username || !password) {
        alert("Please enter username and password.");
        return;
      }

      const users = loadUsers();
      const user = users[username];

      if (!user || user.password !== password) {
        alert("Invalid username or password.");
        return;
      }

      // on success: remember current user and go to dashboard menu
      localStorage.setItem("moneyApp_currentUser", username);
      window.location.href = "dashboard.html";
    });
  }

  /* ---------- PASSWORD SHOW / HIDE ---------- */

  if (loginPassword && passwordToggle) {
    passwordToggle.addEventListener("click", () => {
      const isPassword = loginPassword.type === "password";
      loginPassword.type = isPassword ? "text" : "password";

      const icon = passwordToggle.querySelector("i");
      if (icon) {
        icon.classList.toggle("fa-eye", !isPassword);
        icon.classList.toggle("fa-eye-slash", isPassword);
      }

      passwordToggle.setAttribute(
        "aria-label",
        isPassword ? "Hide password" : "Show password"
      );
    });
  }
});
// REGISTER PAGE: password show/hide
document.addEventListener("DOMContentLoaded", () => {
  const regPassword = document.getElementById("register-password");
  const regToggle = document.getElementById("toggle-new-password");

  if (!regPassword || !regToggle) return;

  regToggle.addEventListener("click", () => {
    const isPassword = regPassword.type === "password";
    regPassword.type = isPassword ? "text" : "password";

    const icon = regToggle.querySelector("i");
    if (icon) {
      icon.classList.toggle("fa-eye", !isPassword);
      icon.classList.toggle("fa-eye-slash", isPassword);
      icon.classList.toggle("fa-regular", !isPassword);
      icon.classList.toggle("fa-solid", isPassword);
    }

    regToggle.setAttribute(
      "aria-label",
      isPassword ? "Hide password" : "Show password"
    );
  });
});
