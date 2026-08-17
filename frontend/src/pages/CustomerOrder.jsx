import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client";

export default function CustomerOrder() {
  const { qrToken } = useParams();
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState({}); // menuItemId -> {item, qty}
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getMenu()
      .then(setCategories)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  function addItem(item) {
    setCart((prev) => {
      const existing = prev[item.id];
      return { ...prev, [item.id]: { item, qty: (existing?.qty || 0) + 1 } };
    });
  }

  function changeQty(itemId, delta) {
    setCart((prev) => {
      const existing = prev[itemId];
      if (!existing) return prev;
      const qty = existing.qty + delta;
      const next = { ...prev };
      if (qty <= 0) delete next[itemId];
      else next[itemId] = { ...existing, qty };
      return next;
    });
  }

  const cartEntries = Object.values(cart);
  const subtotal = cartEntries.reduce((s, e) => s + e.item.price * e.qty, 0);

  async function placeOrder() {
    setPlacing(true);
    setError("");
    try {
      const payload = {
        qrToken,
        items: cartEntries.map((e) => ({ menuItemId: e.item.id, qty: e.qty })),
      };
      const order = await api.placePublicOrder(payload);
      setPlacedOrder(order);
      setCart({});
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacing(false);
    }
  }

  if (loading) return <div className="center-msg">মেনু লোড হচ্ছে...</div>;

  if (placedOrder) {
    return (
      <div className="customer-confirm">
        <h1>অর্ডার সফল হয়েছে ✓</h1>
        <p>আপনার অর্ডার কিচেনে পাঠানো হয়েছে।</p>
        <p className="total-line">সর্বমোট: ৳{placedOrder.total}</p>
        <button onClick={() => setPlacedOrder(null)}>আরও অর্ডার করুন</button>
      </div>
    );
  }

  return (
    <div className="customer-page">
      <h1 className="customer-title">স্বাদ ঘর — মেনু</h1>
      {error && <div className="error-text">{error}</div>}

      {categories.map((cat) => (
        <div key={cat.id} className="cat-block">
          <h2>{cat.name}</h2>
          <div className="cust-grid">
            {cat.items
              .filter((i) => i.isAvailable)
              .map((item) => (
                <div key={item.id} className="cust-card" onClick={() => addItem(item)}>
                  <div className="cust-card-name">{item.name}</div>
                  <div className="cust-card-price">৳{item.price}</div>
                </div>
              ))}
          </div>
        </div>
      ))}

      {cartEntries.length > 0 && (
        <div className="cust-cart-bar">
          <div className="cust-cart-items">
            {cartEntries.map((e) => (
              <div key={e.item.id} className="cust-cart-row">
                <span>{e.item.name}</span>
                <div className="qty-ctrl">
                  <button onClick={() => changeQty(e.item.id, -1)}>−</button>
                  <span>{e.qty}</span>
                  <button onClick={() => changeQty(e.item.id, 1)}>+</button>
                </div>
                <span>৳{e.item.price * e.qty}</span>
              </div>
            ))}
          </div>
          <div className="cust-cart-footer">
            <span>সাবটোটাল: ৳{subtotal}</span>
            <button disabled={placing} onClick={placeOrder}>
              {placing ? "পাঠানো হচ্ছে..." : "অর্ডার করুন"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
