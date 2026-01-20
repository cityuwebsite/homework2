(function () {
  const App = window.App;

  function getCartKey() {
    const user = App.getCurrentUser();
    return user ? App.keys.CART_MEMBER_PREFIX + user.user_id : App.keys.CART_GUEST;
  }

  function readCart() {
    return App.storage.readJSON(getCartKey(), { items: [], updated_at: null });
  }

  function saveCart(cart) {
    cart.updated_at = new Date().toISOString();
    App.storage.writeJSON(getCartKey(), cart);
    App.updateNav();
  }

  function getVariantKey(variant) {
    if (!variant) return "base";
    return [variant.size, variant.option, variant.price].join("|");
  }

  function addItem(product, variant, qty) {
    const cart = readCart();
    const variantKey = getVariantKey(variant);
    const existing = cart.items.find(
      (item) => item.product_id === product.product_id && item.variant_key === variantKey
    );

    if (existing) {
      existing.qty += qty;
    } else {
      cart.items.push({
        product_id: product.product_id,
        slug: product.slug,
        name: product.product_name,
        price: variant ? Number(variant.price) : Number(product.base_price),
        variant: variant || null,
        variant_key: variantKey,
        qty,
        image: product.image_main,
        display_size: product.display_size,
      });
    }
    saveCart(cart);
  }

  function updateQty(product_id, variant_key, qty) {
    const cart = readCart();
    const item = cart.items.find(
      (entry) => entry.product_id === product_id && entry.variant_key === variant_key
    );
    if (item) {
      item.qty = Math.max(1, qty);
      saveCart(cart);
    }
  }

  function removeItem(product_id, variant_key) {
    const cart = readCart();
    cart.items = cart.items.filter(
      (entry) => !(entry.product_id === product_id && entry.variant_key === variant_key)
    );
    saveCart(cart);
  }

  function clearCart() {
    App.storage.writeJSON(getCartKey(), { items: [], updated_at: null });
    App.updateNav();
  }

  function getCartCount() {
    return readCart().items.reduce((sum, item) => sum + item.qty, 0);
  }

  App.Cart = { readCart, saveCart, addItem, updateQty, removeItem, clearCart, getCartCount };
})();
