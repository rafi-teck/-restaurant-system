import { useEffect, useState } from "react";
import { api } from "../api/client";
import { getSocket } from "../api/socket";
import { useAuth } from "../api/AuthContext";

const STATUS_LABEL = {
  PENDING: "নতুন",
  IN_KITCHEN: "রান্না হচ্ছে",
  READY: "প্রস্তুত",
  SERVED: "সার্ভ হয়েছে",
  CANCELLED: "বাতিল",
};

function LiveOrdersTab() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.getOrders().then(setOrders).catch(console.error);
    const socket = getSocket();
    socket.on("order:new", (order) => setOrders((prev) => [order, ...prev]));
    socket.on("order:updated", (updated) =>
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)))
    );
    return () => {
      socket.off("order:new");
      socket.off("order:updated");
    };
  }, []);

  return (
    <div className="dash-orders">
      {orders.length === 0 && <div className="center-msg">এখন কোনো সক্রিয় অর্ডার নেই।</div>}
      {orders.map((o) => (
        <div key={o.id} className="dash-order-card">
          <div className="dash-order-head">
            <span>{o.table.label}</span>
            <span className={`status-badge s-${o.status}`}>{STATUS_LABEL[o.status]}</span>
          </div>
          <ul>
            {o.items.map((it) => (
              <li key={it.id}>{it.qty}× {it.nameSnap}</li>
            ))}
          </ul>
          <div className="dash-order-total">৳{o.total}</div>
        </div>
      ))}
    </div>
  );
}

function TablesTab() {
  const [tables, setTables] = useState([]);
  const [label, setLabel] = useState("");

  function refresh() {
    api.getTables().then(setTables).catch(console.error);
  }
  useEffect(refresh, []);

  async function addTable(e) {
    e.preventDefault();
    if (!label.trim()) return;
    await api.createTable(label.trim());
    setLabel("");
    refresh();
  }

  return (
    <div>
      <form className="inline-form" onSubmit={addTable}>
        <input placeholder="যেমন: Table 5" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button type="submit">টেবিল যোগ করুন</button>
      </form>
      <table className="data-table">
        <thead>
          <tr><th>টেবিল</th><th>QR অর্ডার লিংক</th><th>স্ট্যাটাস</th></tr>
        </thead>
        <tbody>
          {tables.map((t) => (
            <tr key={t.id}>
              <td>{t.label}</td>
              <td><a href={t.orderUrl} target="_blank" rel="noreferrer">{t.orderUrl}</a></td>
              <td>{t.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint-text">প্রতিটা লিংককে একটা QR কোডে (যেমন qr-code-generator.com দিয়ে) রূপান্তর করে টেবিলে প্রিন্ট করে রাখুন।</p>
    </div>
  );
}

function MenuTab() {
  const [categories, setCategories] = useState([]);
  const [catName, setCatName] = useState("");
  const [itemForm, setItemForm] = useState({ categoryId: "", name: "", price: "" });

  function refresh() {
    api.getMenu().then(setCategories).catch(console.error);
  }
  useEffect(refresh, []);

  async function addCategory(e) {
    e.preventDefault();
    if (!catName.trim()) return;
    await api.createMenuCategory(catName.trim());
    setCatName("");
    refresh();
  }

  async function addItem(e) {
    e.preventDefault();
    if (!itemForm.categoryId || !itemForm.name || !itemForm.price) return;
    await api.createMenuItem({ ...itemForm, price: Number(itemForm.price) });
    setItemForm({ categoryId: "", name: "", price: "" });
    refresh();
  }

  async function toggleAvailable(item) {
    await api.updateMenuItem(item.id, { isAvailable: !item.isAvailable });
    refresh();
  }

  async function removeItem(item) {
    await api.deleteMenuItem(item.id);
    refresh();
  }

  return (
    <div>
      <form className="inline-form" onSubmit={addCategory}>
        <input placeholder="নতুন ক্যাটাগরি (যেমন: Desserts)" value={catName} onChange={(e) => setCatName(e.target.value)} />
        <button type="submit">ক্যাটাগরি যোগ করুন</button>
      </form>

      <form className="inline-form" onSubmit={addItem}>
        <select value={itemForm.categoryId} onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}>
          <option value="">ক্যাটাগরি বাছাই করুন</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input placeholder="আইটেমের নাম" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} />
        <input placeholder="দাম (৳)" type="number" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} />
        <button type="submit">আইটেম যোগ করুন</button>
      </form>

      {categories.map((cat) => (
        <div key={cat.id} className="menu-manage-block">
          <h3>{cat.name}</h3>
          <table className="data-table">
            <thead><tr><th>নাম</th><th>দাম</th><th>উপলব্ধ</th><th></th></tr></thead>
            <tbody>
              {cat.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>৳{item.price}</td>
                  <td>
                    <input type="checkbox" checked={item.isAvailable} onChange={() => toggleAvailable(item)} />
                  </td>
                  <td><button className="link-btn" onClick={() => removeItem(item)}>মুছুন</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

function StaffTab({ isOwner }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "KITCHEN" });

  function refresh() {
    if (isOwner) api.getUsers().then(setUsers).catch(console.error);
  }
  useEffect(refresh, [isOwner]);

  if (!isOwner) return <p className="hint-text">শুধু Owner অ্যাকাউন্ট থেকে স্টাফ ম্যানেজ করা যায়।</p>;

  async function addUser(e) {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) return;
    await api.createUser(form);
    setForm({ name: "", email: "", password: "", role: "KITCHEN" });
    refresh();
  }

  return (
    <div>
      <form className="inline-form" onSubmit={addUser}>
        <input placeholder="নাম" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="ইমেইল" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="পাসওয়ার্ড" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          <option value="MANAGER">Manager</option>
          <option value="KITCHEN">Kitchen</option>
        </select>
        <button type="submit">স্টাফ যোগ করুন</button>
      </form>
      <table className="data-table">
        <thead><tr><th>নাম</th><th>ইমেইল</th><th>রোল</th><th>স্ট্যাটাস</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
              <td>{u.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState("orders");

  return (
    <div className="dashboard-page">
      <div className="staff-topbar">
        <h1>ড্যাশবোর্ড</h1>
        <div>
          <span className="who">{user?.name} ({user?.role})</span>
          <button className="link-btn" onClick={logout}>লগআউট</button>
        </div>
      </div>

      <div className="dash-tabs">
        <button className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>লাইভ অর্ডার</button>
        <button className={tab === "tables" ? "active" : ""} onClick={() => setTab("tables")}>টেবিল / QR</button>
        <button className={tab === "menu" ? "active" : ""} onClick={() => setTab("menu")}>মেনু</button>
        <button className={tab === "staff" ? "active" : ""} onClick={() => setTab("staff")}>স্টাফ</button>
      </div>

      <div className="dash-body">
        {tab === "orders" && <LiveOrdersTab />}
        {tab === "tables" && <TablesTab />}
        {tab === "menu" && <MenuTab />}
        {tab === "staff" && <StaffTab isOwner={user?.role === "OWNER"} />}
      </div>
    </div>
  );
}
