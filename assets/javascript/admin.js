(function () {
  const App = window.App;
  const ADMIN_CONFIG = { username: "admin", password: "admin123" };

  function isLoggedIn() {
    const session = App.storage.readJSON(App.keys.ADMIN_SESSION, null);
    return session && session.logged_in;
  }

  function requireAdmin() {
    if (!isLoggedIn()) {
      location.href = App.resolveLink("admin/admin_login.html");
    }
  }

  function handleLogin(form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const username = String(data.get("username") || "").trim();
      const password = String(data.get("password") || "").trim();
      if (username === ADMIN_CONFIG.username && password === ADMIN_CONFIG.password) {
        App.storage.writeJSON(App.keys.ADMIN_SESSION, { logged_in: true });
        location.href = App.resolveLink("admin/admin_dashboard.html");
      } else {
        App.showToast("Invalid admin credentials.");
      }
    });
  }

  function renderKpis(orders) {
    const host = document.getElementById("admin-kpis");
    if (!host) return;
    const memberOrders = orders.filter((order) => order.checkout_type === "member");
    const guestOrders = orders.filter((order) => order.checkout_type === "guest");
    const revenue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);

    host.innerHTML = [
      { label: "Total orders", value: orders.length },
      { label: "Member orders", value: memberOrders.length },
      { label: "Guest orders", value: guestOrders.length },
      { label: "Total revenue", value: App.formatCurrency(revenue) },
    ]
      .map((item) => `
        <div class="kpi-card">
          <div class="muted">${item.label}</div>
          <strong>${item.value}</strong>
        </div>
      `)
      .join("");
  }

  function renderOrders(orders) {
    const host = document.getElementById("admin-orders");
    const empty = document.getElementById("admin-orders-empty");
    if (!host) return;
    if (!orders.length) {
      empty.classList.remove("hidden");
      host.innerHTML = "";
      return;
    }
    empty.classList.add("hidden");
    host.innerHTML = orders
      .map((order) => {
        const customer = order.checkout_type === "member" ? `Member: ${order.user_id}` : `Guest: ${order.guest_email}`;
        const itemsList = order.items
          .map((item) => `${item.name} x${item.qty}`)
          .join(", ");
        return `
          <div class="admin-row" data-order="${order.order_id}">
            <strong>${order.order_id}</strong>
            <div>${App.formatDateDMY(order.created_at)}</div>
            <div>${customer}</div>
            <div>${order.checkout_type} - ${order.payment_status}</div>
            <div>Items: ${itemsList || "No items"} - Total: ${App.formatCurrency(order.total)}</div>
            <div>IP: ${order.ip || "unknown"}</div>
            <label>Status
              <select data-status>
                ${["pending", "processing", "completed", "cancelled"]
                  .map((status) => `<option value="${status}" ${order.order_status === status ? "selected" : ""}>${status}</option>`)
                  .join("")}
              </select>
            </label>
          </div>
        `;
      })
      .join("");

    host.querySelectorAll("[data-status]").forEach((select) => {
      select.addEventListener("change", (event) => {
        const orderId = event.target.closest(".admin-row").dataset.order;
        App.Orders.updateOrderStatus(orderId, event.target.value);
        App.showToast("Order status updated.");
      });
    });
  }

  function renderEnquiries() {
    const host = document.getElementById("admin-enquiries");
    const empty = document.getElementById("admin-enquiries-empty");
    if (!host) return;
    const enquiries = App.storage.readJSON(App.keys.ENQUIRIES, []);
    if (!enquiries.length) {
      empty.classList.remove("hidden");
      host.innerHTML = "";
      return;
    }
    empty.classList.add("hidden");
    host.innerHTML = enquiries
      .map((enquiry) => {
        return `
          <div class="admin-row">
            <strong>${enquiry.name}</strong>
            <div>${enquiry.email} - ${enquiry.topic}</div>
            <div>${enquiry.message}</div>
            <div>${App.formatDateDMY(enquiry.created_at)}</div>
          </div>
        `;
      })
      .join("");
  }

  function handleDashboard() {
    requireAdmin();
    const statusFilter = document.getElementById("filter-status");
    const typeFilter = document.getElementById("filter-type");
    const startDate = document.getElementById("filter-date-start");
    const endDate = document.getElementById("filter-date-end");
    const resetButton = document.getElementById("admin-reset");

    function parseYmdDot(value) {
      // Accept yyyy.mm.dd and return yyyy-mm-dd (ISO date string) for comparisons.
      const v = String(value || "").trim();
      if (!v) return "";
      const m = v.match(/^(\d{4})\.(\d{2})\.(\d{2})$/);
      if (!m) return "";
      const y = Number(m[1]);
      const mo = Number(m[2]);
      const d = Number(m[3]);
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return "";
      // Basic date validity check
      const dt = new Date(Date.UTC(y, mo - 1, d));
      if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return "";
      return `${m[1]}-${m[2]}-${m[3]}`;
    }

    function normalizeDateInput(el) {
      // Auto-normalize typing like 2026-01-18 or 2026/01/18 into 2026.01.18
      if (!el) return;
      const raw = String(el.value || "").trim();
      if (!raw) return;
      const cleaned = raw.replace(/\//g, "-");
      const dash = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (dash) {
        const y = dash[1];
        const mm = String(dash[2]).padStart(2, "0");
        const dd = String(dash[3]).padStart(2, "0");
        el.value = `${y}.${mm}.${dd}`;
      }
    }

    function refresh() {
      const orders = App.Orders.getOrders();
      renderKpis(orders);

      // Convert filter input yyyy.mm.dd -> yyyy-mm-dd
      const startIso = parseYmdDot(startDate.value);
      const endIso = parseYmdDot(endDate.value);

      const filtered = orders.filter((order) => {
        const matchesStatus = statusFilter.value === "all" || order.order_status === statusFilter.value;
        const matchesType = typeFilter.value === "all" || order.checkout_type === typeFilter.value;
        const createdDate = new Date(order.created_at).toISOString().slice(0, 10);
        const matchesStart = !startIso || createdDate >= startIso;
        const matchesEnd = !endIso || createdDate <= endIso;
        return matchesStatus && matchesType && matchesStart && matchesEnd;
      });
      renderOrders(filtered);
      renderEnquiries();
    }

    statusFilter.addEventListener("change", refresh);
    typeFilter.addEventListener("change", refresh);
    // Use input events because these are text fields now.
    startDate.addEventListener("input", () => {
      normalizeDateInput(startDate);
      refresh();
    });
    endDate.addEventListener("input", () => {
      normalizeDateInput(endDate);
      refresh();
    });

    resetButton.addEventListener("click", () => {
      App.storage.writeJSON(App.keys.ORDERS, []);
      App.storage.writeJSON(App.keys.ENQUIRIES, []);
      refresh();
      App.showToast("Demo data cleared.");
    });

    refresh();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page;
    if (page === "admin-login") {
      const form = document.getElementById("admin-login-form");
      if (form) handleLogin(form);
    }
    if (page === "admin-dashboard") {
      handleDashboard();
    }
  });
})();
