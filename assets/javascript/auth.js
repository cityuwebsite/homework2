(function () {
  const App = window.App;

  function getUsers() {
    return App.storage.readJSON(App.keys.USERS, []);
  }

  function saveUsers(users) {
    App.storage.writeJSON(App.keys.USERS, users);
  }

  async function sha256Hex(text) {
    if (!window.crypto || !crypto.subtle) return null;
    const encoder = new TextEncoder();
    const data = encoder.encode(String(text));
    const buf = await crypto.subtle.digest("SHA-256", data);
    const bytes = Array.from(new Uint8Array(buf));
    return bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function loginUser(user) {
    App.storage.writeJSON(App.keys.SESSION, { logged_in_user_id: user.user_id });
    App.updateNav();
  }

  function logout() {
    App.storage.remove(App.keys.SESSION);
    App.updateNav();
    location.href = App.resolveLink("index.html");
  }

  async function verifyPassword(user, passwordPlain) {
    const password = String(passwordPlain || "");
    // Backward compatibility for legacy records that stored plaintext.
    if (user.password && user.password === password) return true;

    if (user.password_hash) {
      const hash = await sha256Hex(password);
      if (!hash) {
        // If hashing is unavailable, we cannot securely verify. Treat as mismatch.
        return false;
      }
      return hash === user.password_hash;
    }

    return false;
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ""));
  }

  function validatePasswordRules(password) {
    const value = String(password || "");
    if (value.length < 8) return "Password must be at least 8 characters.";
    return "";
  }

  function handleLoginForm(form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const email = String(data.get("email") || "").trim().toLowerCase();
      const password = String(data.get("password") || "");

      if (!email || !password) {
        App.showToast("Email and password required.");
        return;
      }
      if (!isValidEmail(email)) {
        App.showToast("Please enter a valid email.");
        return;
      }

      const users = getUsers();
      const user = users.find((item) => String(item.email || "").toLowerCase() === email);
      if (!user) {
        App.showToast("Invalid credentials.");
        return;
      }

      const ok = await verifyPassword(user, password);
      if (!ok) {
        App.showToast("Invalid credentials.");
        return;
      }

      loginUser(user);
      location.href = App.resolveLink("portal.html");
    });
  }

  function handleRegisterForm(form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const display_name = String(data.get("display_name") || "").trim();
      const email = String(data.get("email") || "").trim().toLowerCase();
      const password = String(data.get("password") || "");
      const confirm = String(data.get("password_confirm") || "");

      if (!display_name || !email || !password || !confirm) {
        App.showToast("All fields are required.");
        return;
      }
      if (!isValidEmail(email)) {
        App.showToast("Please enter a valid email.");
        return;
      }
      if (password != confirm) {
        App.showToast("Passwords do not match.");
        return;
      }
      const pwdMsg = validatePasswordRules(password);
      if (pwdMsg) {
        App.showToast(pwdMsg);
        return;
      }

      const users = getUsers();
      if (users.some((item) => String(item.email || "").toLowerCase() === email)) {
        App.showToast("Email already registered.");
        return;
      }

      const password_hash = await sha256Hex(password);
      if (!password_hash) {
        App.showToast("This browser does not support secure password storage.");
        return;
      }

      const user = {
        user_id: "u_" + Date.now(),
        email,
        password_hash,
        display_name,
        created_at: new Date().toISOString(),
      };

      users.push(user);
      saveUsers(users);
      loginUser(user);
      location.href = App.resolveLink("portal.html");
    });
  }

  App.Auth = { loginUser, logout };

  document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("login-form");
    if (loginForm) handleLoginForm(loginForm);
    const registerForm = document.getElementById("register-form");
    if (registerForm) handleRegisterForm(registerForm);
  });
})();
