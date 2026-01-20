(function () {
  const App = window.App;

  function buildTagRow(tags) {
    if (!tags || !tags.length) return "";
    return `<div class="tag-row">${tags.map((tag) => `<span class="tag">${tag}</span>`).join("")}</div>`;
  }

  function renderProductCard(product) {
    const hasVariants = product.variants && product.variants.length;
    const variantSelect = hasVariants
      ? `<select class="variant-select" data-variant>
          <option value="">Select option</option>
          ${product.variants
            .map(
              (variant, index) =>
                `<option value="${index}">${variant.size} - ${variant.option} (${App.formatCurrency(
                  variant.price
                )})</option>`
            )
            .join("")}
        </select>`
      // Keep card layout consistent even when there are no variants.
      : `<div class="variant-placeholder" aria-hidden="true"></div>`;

    const disabled = !product.in_stock ? "disabled" : "";
    const buttonLabel = product.in_stock ? "Add to cart" : "Out of stock";

    return `
      <article class="product-card">
        <img src="${product.image_main}" alt="${product.product_name}" />
        <div>
          <h3>${product.product_name}</h3>
          <p class="muted">From ${App.formatCurrency(product.base_price)} - ${product.display_size}</p>
        </div>
        ${buildTagRow(product.tags)}
        ${variantSelect}
        <div class="card-actions">
          <a class="btn" href="${App.resolveLink("product.html")}?slug=${product.slug}">View</a>
          <button class="btn primary" data-add="${product.slug}" ${disabled}>${buttonLabel}</button>
        </div>
      </article>
    `;
  }

  async function initIndex() {
    const grid = document.getElementById("product-grid");
    const empty = document.getElementById("product-empty");
    if (!grid) return;

    const products = await App.loadProducts();
    if (!products.length) {
      empty.classList.remove("hidden");
      return;
    }

    const categories = Array.from(new Set(products.map((p) => p.category)));
    const filterHost = document.getElementById("category-filters");
    filterHost.innerHTML = `<button class="filter-chip active" data-category="all">All</button>` +
      categories.map((cat) => `<button class="filter-chip" data-category="${cat}">${cat}</button>`).join("");

    let activeCategory = "all";
    let query = "";

    function applyFilters() {
      const filtered = products.filter((product) => {
        const matchesCategory = activeCategory === "all" || product.category === activeCategory;
        const haystack = `${product.product_name} ${product.short_description} ${product.tags.join(" ")}`.toLowerCase();
        const matchesQuery = haystack.includes(query.toLowerCase());
        return matchesCategory && matchesQuery;
      });

      grid.innerHTML = filtered.map(renderProductCard).join("");
      empty.classList.toggle("hidden", filtered.length > 0);
      attachAddToCartHandlers(filtered);
    }

    function attachAddToCartHandlers(list) {
      grid.querySelectorAll("[data-add]").forEach((button) => {
        button.addEventListener("click", () => {
          const slug = button.dataset.add;
          const product = list.find((item) => item.slug === slug);
          if (!product) return;
          let variant = null;
          if (product.variants && product.variants.length) {
            const select = button.closest(".product-card").querySelector("[data-variant]");
            const index = select ? select.value : "";
            if (!index) {
              App.showToast("Select a variant first.");
              return;
            }
            variant = product.variants[Number(index)];
          }
          App.Cart.addItem(product, variant, 1);
          App.showToast("Added to cart.");
        });
      });
    }

    document.getElementById("search-input").addEventListener("input", (event) => {
      query = event.target.value;
      applyFilters();
    });

    filterHost.addEventListener("click", (event) => {
      const button = event.target.closest(".filter-chip");
      if (!button) return;
      filterHost.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.remove("active"));
      button.classList.add("active");
      activeCategory = button.dataset.category;
      applyFilters();
    });

    applyFilters();
  }

  async function initProduct() {
    const host = document.getElementById("product-detail");
    if (!host) return;
    const slug = new URLSearchParams(location.search).get("slug");
    const products = await App.loadProducts();
    const product = products.find((item) => item.slug === slug);
    if (!product) {
      document.getElementById("product-missing").classList.remove("hidden");
      return;
    }

    const images = [product.image_main, product.image_1, product.image_2, product.image_3, product.image_4]
      .filter(Boolean);

    host.innerHTML = `
      <div class="gallery">
        <div class="gallery-main"><img id="detail-main" src="${images[0]}" alt="${product.product_name}" /></div>
        <div class="gallery-thumbs">
          ${images.map((src, index) => `<img src="${src}" data-thumb="${index}" class="${index === 0 ? "active" : ""}" />`).join("")}
        </div>
      </div>
      <div class="product-info">
        <h2>${product.product_name}</h2>
        <p class="sub">${product.short_description || ""}</p>
        <p><strong>${App.formatCurrency(product.base_price)}</strong> - ${product.display_size}</p>
        ${buildTagRow(product.tags)}
        <div class="form-section">
          <label>Variant
            <select id="variant-select">
              ${product.variants && product.variants.length
                ? `<option value="">Select option</option>` +
                  product.variants.map((variant, index) => `<option value="${index}">${variant.size} - ${variant.option} (${App.formatCurrency(variant.price)})</option>`).join("")
                : `<option value="base">Standard</option>`}
            </select>
          </label>
          <label>Quantity
            <input type="number" id="quantity" min="1" value="1" />
          </label>
        </div>
        <button class="btn primary" id="add-to-cart" ${product.in_stock ? "" : "disabled"}>
          ${product.in_stock ? "Add to cart" : "Out of stock"}
        </button>
      </div>
    `;

    host.querySelectorAll("[data-thumb]").forEach((thumb) => {
      thumb.addEventListener("click", () => {
        host.querySelectorAll("[data-thumb]").forEach((img) => img.classList.remove("active"));
        thumb.classList.add("active");
        host.querySelector("#detail-main").src = thumb.src;
      });
    });

    document.getElementById("add-to-cart").addEventListener("click", () => {
      let variant = null;
      if (product.variants && product.variants.length) {
        const index = document.getElementById("variant-select").value;
        if (!index) {
          App.showToast("Select a variant first.");
          return;
        }
        variant = product.variants[Number(index)];
      }
      const qty = Math.max(1, Number(document.getElementById("quantity").value || 1));
      App.Cart.addItem(product, variant, qty);
      App.showToast("Added to cart.");
    });
  }

  function renderCartItem(item) {
    return `
      <div class="cart-item" data-product-id="${item.product_id}" data-variant-key="${encodeURIComponent(
        item.variant_key
      )}">
        <div class="cart-item-row">
          <div>
            <strong>${item.name}</strong>
            <div class="muted">${item.variant ? `${item.variant.size} - ${item.variant.option}` : "Standard"}</div>
          </div>
          <div>${App.formatCurrency(item.price)}</div>
        </div>
        <div class="cart-item-row">
          <input class="qty-input" type="number" min="1" value="${item.qty}" />
          <button class="btn" data-remove>Remove</button>
        </div>
      </div>
    `;
  }

  function initCart() {
    const list = document.getElementById("cart-list");
    if (!list) return;
    const empty = document.getElementById("cart-empty");
    const subtotalEl = document.getElementById("cart-subtotal");

    function refresh() {
      const cart = App.Cart.readCart();
      if (!cart.items.length) {
        empty.classList.remove("hidden");
        list.innerHTML = "";
        subtotalEl.textContent = App.formatCurrency(0);
        return;
      }
      empty.classList.add("hidden");
      list.innerHTML = cart.items.map(renderCartItem).join("");
      const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.qty, 0);
      subtotalEl.textContent = App.formatCurrency(subtotal);

      list.querySelectorAll(".cart-item").forEach((row) => {
        const product_id = row.dataset.productId;
        const variant_key = decodeURIComponent(row.dataset.variantKey || "");
        row.querySelector(".qty-input").addEventListener("change", (event) => {
          const nextQty = Number(event.target.value);
          App.Cart.updateQty(product_id, variant_key, Number.isFinite(nextQty) ? nextQty : 1);
          refresh();
        });
        row.querySelector("[data-remove]").addEventListener("click", () => {
          App.Cart.removeItem(product_id, variant_key);
          refresh();
        });
      });
    }

    refresh();
  }

  function initCheckout() {
    const form = document.getElementById("checkout-form");
    if (!form) return;

    const summaryItems = document.getElementById("summary-items");
    const subtotalEl = document.getElementById("summary-subtotal");
    const taxEl = document.getElementById("summary-tax");
    const shippingEl = document.getElementById("summary-shipping");
    const totalEl = document.getElementById("summary-total");
    const success = document.getElementById("checkout-success");

    const cart = App.Cart.readCart();
    if (!cart.items.length) {
      summaryItems.innerHTML = "<p>Your cart is empty.</p>";
      form.querySelector("button").disabled = true;
      return;
    }

    summaryItems.innerHTML = cart.items.map((item) => {
      return `
        <div class="summary-item">
          <img src="${item.image}" alt="${item.name}" width="48" height="48" />
          <div>
            <strong>${item.name}</strong>
            <div class="muted">${item.variant ? `${item.variant.size} - ${item.variant.option}` : "Standard"}</div>
          </div>
          <div>${item.qty} x ${App.formatCurrency(item.price)}</div>
        </div>
      `;
    }).join("");

    const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const tax = 0;
    const shipping = subtotal > 0 ? 4 : 0;
    const total = subtotal + tax + shipping;

    subtotalEl.textContent = App.formatCurrency(subtotal);
    taxEl.textContent = App.formatCurrency(tax);
    shippingEl.textContent = App.formatCurrency(shipping);
    totalEl.textContent = App.formatCurrency(total);

    const user = App.getCurrentUser();
    if (user) {
      form.elements.email.value = user.email;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const email = String(data.get("email") || "").trim();
      if (!email) {
        App.showToast("Email is required.");
        return;
      }
      const checkout_type = user ? "member" : "guest";
      const order = await App.Orders.createOrder({
        checkout_type,
        user_id: user ? user.user_id : null,
        guest_email: user ? null : email,
        items: cart.items,
        subtotal,
        total,
        payment_status: "mock_success",
      });

      App.Cart.clearCart();
      form.classList.add("hidden");
      success.classList.remove("hidden");
      App.showToast("Order created: " + order.order_id);
    });
  }

  function initPortal() {
    const host = document.getElementById("portal-orders");
    if (!host) return;
    const user = App.getCurrentUser();
    if (!user) {
      location.href = App.resolveLink("login.html");
      return;
    }

    const orders = App.Orders.getOrders().filter((order) => order.user_id === user.user_id);
    const ordersEmpty = document.getElementById("portal-orders-empty");
    if (!orders.length) {
      ordersEmpty.classList.remove("hidden");
    } else {
      host.innerHTML = orders.map((order) => {
        return `
          <div class="portal-item">
            <strong>${order.order_id}</strong>
            <div>${App.formatDateDMY(order.created_at)}</div>
            <div>${App.formatCurrency(order.total)} - ${order.order_status}</div>
          </div>
        `;
      }).join("");
    }

    const cart = App.Cart.readCart();
    const cartHost = document.getElementById("portal-cart");
    const cartEmpty = document.getElementById("portal-cart-empty");
    if (!cart.items.length) {
      cartEmpty.classList.remove("hidden");
    } else {
      cartHost.innerHTML = cart.items.map((item) => `
        <div class="portal-item">
          <strong>${item.name}</strong>
          <div>${item.qty} x ${App.formatCurrency(item.price)}</div>
        </div>
      `).join("");
    }

    document.getElementById("portal-account").innerHTML = `
      <div><strong>${user.display_name}</strong></div>
      <div>${user.email}</div>
    `;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page;
    if (page === "index") initIndex();
    if (page === "product") initProduct();
    if (page === "cart") initCart();
    if (page === "checkout") initCheckout();
    if (page === "portal") initPortal();
  });
})();
