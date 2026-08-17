import { useEffect, useState } from "react";
import { api } from "../api/client";
import { getSocket } from "../api/socket";
import { useAuth } from "../api/AuthContext";

const NEXT_STATUS = {
  PENDING: "IN_KITCHEN",
  IN_KITCHEN: "READY",
  READY: "SERVED",
};
const NEXT_LABEL = {
  PENDING: "প্রস্তুতি শুরু করুন",
  IN_KITCHEN: "প্রস্তুত হয়েছে",
  READY: "সার্ভ করা হয়েছে",
};
const STATUS_LABEL = {
  PENDING: "নতুন অর্ডার",
  IN_KITCHEN: "রান্না হচ্ছে",
  READY: "সার্ভের জন্য প্রস্তুত",
};

export default function Kitchen() {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.getOrders().then(setOrders).catch(console.error);

    const socket = getSocket();
    socket.on("order:new", (order) => setOrders((prev) => [order, ...prev]));
    socket.on("order:updated", (updated) => {
      setOrders((prev) =>
        updated.status === "SERVED"
          ? prev.filter((o) => o.id !== updated.id)
          : prev.map((o) => (o.id === updated.id ? updated : o))
      );
    });
    return () => {
      socket.off("order:new");
      socket.off("order:updated");
    };
  }, []);

  async function advance(order) {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    await api.updateOrderStatus(order.id, next);
  }

  const sorted = [...orders].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  return (
    <div className="kitchen-page">
      <div className="staff-topbar">
        <h1>কিচেন ডিসপ্লে</h1>
        <div>
          <span className="who">{user?.name}</span>
          <button className="link-btn" onClick={logout}>লগআউট</button>
        </div>
      </div>

      <div className="kitchen-grid">
        {sorted.length === 0 && <div className="center-msg">এখন কোনো অর্ডার নেই।</div>}
        {sorted.map((order) => (
          <div key={order.id} className={`kitchen-card status-${order.status}`}>
            <div className="kitchen-card-head">
              <span className="table-tag">{order.table.label}</span>
              <span className="status-pill">{STATUS_LABEL[order.status]}</span>
            </div>
            <ul className="kitchen-items">
              {order.items.map((it) => (
                <li key={it.id}>
                  <b>{it.qty}×</b> {it.nameSnap}
                </li>
              ))}
            </ul>
            {order.note && <div className="order-note">নোট: {order.note}</div>}
            {NEXT_STATUS[order.status] && (
              <button className="advance-btn" onClick={() => advance(order)}>
                {NEXT_LABEL[order.status]}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
