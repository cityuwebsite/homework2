(function () {
  const App = window.App;

  function getOrders() {
    return App.storage.readJSON(App.keys.ORDERS, []);
  }

  function saveOrders(orders) {
    App.storage.writeJSON(App.keys.ORDERS, orders);
  }

  async function getIp() {
    try {
      const res = await fetch("https://api.ipify.org?format=json");
      const data = await res.json();
      return data.ip || "unknown";
    } catch (err) {
      return "unknown";
    }
  }

  async function createOrder(payload) {
    const orders = getOrders();
    const ip = await getIp();
    const order = {
      order_id: "ord_" + Date.now(),
      created_at: new Date().toISOString(),
      checkout_type: payload.checkout_type,
      user_id: payload.user_id || null,
      guest_email: payload.guest_email || null,
      items: payload.items || [],
      subtotal: payload.subtotal || 0,
      total: payload.total || 0,
      payment_status: payload.payment_status || "mock_success",
      order_status: "pending",
      ip,
    };
    orders.unshift(order);
    saveOrders(orders);
    return order;
  }

  function updateOrderStatus(order_id, status) {
    const orders = getOrders();
    const order = orders.find((item) => item.order_id === order_id);
    if (order) {
      order.order_status = status;
      saveOrders(orders);
    }
  }

  App.Orders = { getOrders, saveOrders, createOrder, updateOrderStatus };
})();
