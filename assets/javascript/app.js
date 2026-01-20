(function () {
  const App = (window.App = window.App || {});
  const body = document.body || {};
  const basePath = body.dataset.base || "";
  const partialsBase = body.dataset.partialsBase || basePath + "partials";
  const assetBase = basePath + "assets";

  App.config = { basePath, partialsBase, assetBase, currency: "USD" };

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  App.storage = { readJSON, writeJSON, remove: (key) => localStorage.removeItem(key) };
  App.keys = {
    USERS: "users",
    SESSION: "session",
    ORDERS: "orders",
    ENQUIRIES: "enquiries",
    CART_GUEST: "guest_cart",
    CART_MEMBER_PREFIX: "member_cart_",
    ADMIN_SESSION: "admin_session",
  };

  App.formatCurrency = (value) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: App.config.currency,
    }).format(Number(value || 0));

  // Date formatter used across the demo (avoid browser locale differences).
  // Output example: 18-01-2026 (dd-mm-yyyy)
  App.formatDateDMY = (value) => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = String(date.getFullYear());
    return `${dd}-${mm}-${yyyy}`;
  };

  App.getCurrentUser = function () {
    const session = readJSON(App.keys.SESSION, null);
    if (!session || !session.logged_in_user_id) return null;
    const users = readJSON(App.keys.USERS, []);
    return users.find((user) => user.user_id === session.logged_in_user_id) || null;
  };

  App.resolveLink = function (target) {
    return App.config.basePath + target;
  };

  App.updateNav = function () {
    const nav = document.querySelector(".site-nav");
    if (!nav) return;
    const user = App.getCurrentUser();
    nav.querySelectorAll("[data-auth='guest']").forEach((el) => {
      el.style.display = user ? "none" : "inline-flex";
    });
    nav.querySelectorAll("[data-auth='member']").forEach((el) => {
      el.style.display = user ? "inline-flex" : "none";
    });

    const badge = document.getElementById("cart-badge");
    if (badge) {
      if (App.Cart) {
        badge.textContent = String(App.Cart.getCartCount());
      } else {
        const key = user ? App.keys.CART_MEMBER_PREFIX + user.user_id : App.keys.CART_GUEST;
        const cart = readJSON(key, { items: [] });
        const count = cart.items.reduce((sum, item) => sum + item.qty, 0);
        badge.textContent = String(count);
      }
    }

    const logout = nav.querySelector("[data-action='logout']");
    if (logout) {
      logout.onclick = (event) => {
        event.preventDefault();
        if (App.Auth) {
          App.Auth.logout();
        } else {
          App.storage.remove(App.keys.SESSION);
          location.href = App.resolveLink("index.html");
        }
      };
    }
  };

  App.showToast = function (message) {
    if (!message) return;
    let toast = document.querySelector(".toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2500);
  };

  App.loadPartials = async function () {
    const navHost = document.getElementById("site-nav");
    const footerHost = document.getElementById("site-footer");

    if (navHost) {
      const res = await fetch(App.config.partialsBase + "/nav.html");
      navHost.innerHTML = await res.text();
    }
    if (footerHost) {
      const res = await fetch(App.config.partialsBase + "/footer.html");
      footerHost.innerHTML = await res.text();
    }

    document.querySelectorAll("[data-link]").forEach((anchor) => {
      anchor.setAttribute("href", App.resolveLink(anchor.dataset.link));
    });

    App.updateNav();
  };

  document.addEventListener("DOMContentLoaded", () => {
    App.loadPartials();
  });
})();
