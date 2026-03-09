import { useState, useMemo, useEffect } from "react";

const MONTHS = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
const CURRENT_MONTH = new Date().getMonth();
const CURRENT_YEAR = new Date().getFullYear();

const CATEGORY_COLORS = {
  "Elektronik": "#38bdf8",
  "Giyim": "#f472b6",
  "Gıda": "#4ade80",
  "Kozmetik": "#fb923c",
  "Kitap": "#a78bfa",
  "Diğer": "#facc15",
};

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

const DEFAULT_PRODUCTS = [
  { id: generateId(), name: "Kablosuz Kulaklık", category: "Elektronik", price: 850 },
  { id: generateId(), name: "Pamuklu T-Shirt", category: "Giyim", price: 120 },
  { id: generateId(), name: "Organik Zeytinyağı", category: "Gıda", price: 95 },
];

const DEFAULT_CATEGORIES = ["Elektronik", "Giyim", "Gıda", "Kozmetik", "Kitap", "Diğer"];

function load(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch { return fallback; }
}

function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export default function App() {
  const [tab, setTab] = useState("products");
  const [categories, setCategories] = useState(() => load("stokio_categories", DEFAULT_CATEGORIES));
  const [newCategory, setNewCategory] = useState("");
  const [products, setProducts] = useState(() => load("stokio_products", DEFAULT_PRODUCTS));
  const [newProduct, setNewProduct] = useState({ name: "", category: "Elektronik", price: "" });
  const [editingProduct, setEditingProduct] = useState(null);
  const [orders, setOrders] = useState(() => load("stokio_orders", []));
  const [orderForm, setOrderForm] = useState({ productId: "", qty: 1 });
  const [orderMonth, setOrderMonth] = useState(CURRENT_MONTH);
  const [orderYear, setOrderYear] = useState(CURRENT_YEAR);
  const [reportMonth, setReportMonth] = useState(CURRENT_MONTH);
  const [reportYear, setReportYear] = useState(CURRENT_YEAR);
  const [toast, setToast] = useState(null);

  // LocalStorage'a kaydet
  useEffect(() => save("stokio_categories", categories), [categories]);
  useEffect(() => save("stokio_products", products), [products]);
  useEffect(() => save("stokio_orders", orders), [orders]);

  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  }

  function addProduct() {
    if (!newProduct.name.trim() || !newProduct.price) return showToast("Ürün adı ve fiyat gerekli!", "error");
    if (isNaN(Number(newProduct.price)) || Number(newProduct.price) <= 0) return showToast("Geçerli bir fiyat girin!", "error");
    setProducts(p => [...p, { ...newProduct, id: generateId(), price: Number(newProduct.price) }]);
    setNewProduct({ name: "", category: newProduct.category, price: "" });
    showToast("Ürün eklendi ✓");
  }

  function deleteProduct(id) {
    setProducts(p => p.filter(x => x.id !== id));
    setOrders(o => o.filter(x => x.productId !== id));
    showToast("Ürün silindi");
  }

  function saveEdit() {
    setProducts(p => p.map(x => x.id === editingProduct.id ? { ...editingProduct, price: Number(editingProduct.price) } : x));
    setEditingProduct(null);
    showToast("Ürün güncellendi ✓");
  }

  function addCategory() {
    const cat = newCategory.trim();
    if (!cat || categories.includes(cat)) return;
    setCategories(c => [...c, cat]);
    setNewCategory("");
  }

  function addOrder() {
    if (!orderForm.productId) return showToast("Ürün seçin!", "error");
    if (!orderForm.qty || orderForm.qty < 1) return showToast("Geçerli adet girin!", "error");
    const product = products.find(p => p.id === orderForm.productId);
    setOrders(o => [...o, {
      id: generateId(),
      productId: orderForm.productId,
      productName: product.name,
      category: product.category,
      price: product.price,
      qty: Number(orderForm.qty),
      month: orderMonth,
      year: orderYear,
      date: new Date().toLocaleDateString("tr-TR"),
    }]);
    showToast(`${product.name} x${orderForm.qty} — Sipariş eklendi ✓`);
    setOrderForm({ productId: "", qty: 1 });
  }

  const selectedProduct = products.find(p => p.id === orderForm.productId);
  const orderTotal = selectedProduct ? selectedProduct.price * Number(orderForm.qty || 0) : 0;

  const reportOrders = useMemo(() =>
    orders.filter(o => o.month === reportMonth && o.year === reportYear),
    [orders, reportMonth, reportYear]
  );

  const reportRows = useMemo(() => {
    const map = {};
    reportOrders.forEach(o => {
      if (!map[o.productId]) map[o.productId] = { name: o.productName, category: o.category, price: o.price, qty: 0, total: 0 };
      map[o.productId].qty += o.qty;
      map[o.productId].total += o.qty * o.price;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [reportOrders]);

  const reportGrandTotal = reportRows.reduce((s, r) => s + r.total, 0);

  const tabs = [
    { key: "products", label: "📦 Ürünler" },
    { key: "order", label: "🛒 Sipariş Al" },
    { key: "report", label: "📊 Aylık Rapor" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#0f0f13", color: "#e8e8e8", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input, select { outline: none; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #1a1a22; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
        .tab-btn { transition: all 0.18s; cursor: pointer; border: none; }
        .tab-btn:hover { opacity: 0.85; }
        .action-btn { transition: all 0.15s ease; cursor: pointer; border: none; }
        .action-btn:hover { filter: brightness(1.15); transform: translateY(-1px); }
        .action-btn:active { transform: translateY(0); }
        .row-hover:hover { background: #1e1e2a !important; }
        @keyframes slideIn { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        .slide-in { animation: slideIn 0.3s ease; }
        @keyframes toastIn { from { opacity:0; transform:translateX(40px); } to { opacity:1; transform:translateX(0); } }
        .toast { animation: toastIn 0.3s ease; }
      `}</style>

      <div style={{ background: "#13131a", borderBottom: "1px solid #222", padding: "18px 32px", display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 26, fontWeight: 800, color: "#fff", letterSpacing: 1 }}>
          stok<span style={{ color: "#38bdf8" }}>·</span>io
        </div>
        <div style={{ fontSize: 12, color: "#444", letterSpacing: 2, marginTop: 2 }}>ÜRÜN & SİPARİŞ YÖNETİMİ</div>
        <div style={{ marginLeft: "auto", fontSize: 11, color: "#333", letterSpacing: 1 }}>💾 Veriler otomatik kaydediliyor</div>
      </div>

      <div style={{ background: "#13131a", borderBottom: "1px solid #1e1e28", padding: "0 32px", display: "flex", gap: 4 }}>
        {tabs.map(t => (
          <button key={t.key} className="tab-btn" onClick={() => setTab(t.key)} style={{
            padding: "14px 22px", background: "transparent",
            color: tab === t.key ? "#38bdf8" : "#555",
            fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: 14,
            borderBottom: tab === t.key ? "2px solid #38bdf8" : "2px solid transparent", letterSpacing: 0.5,
          }}>{t.label}</button>
        ))}
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "32px 16px" }}>

        {tab === "products" && (
          <div className="slide-in">
            <div style={{ background: "#13131a", border: "1px solid #1e1e28", borderRadius: 10, padding: 20, marginBottom: 20 }}>
              <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 14, color: "#888", letterSpacing: 2, marginBottom: 14 }}>KATEGORİLER</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
                {categories.map(c => (
                  <span key={c} style={{
                    background: "#1a1a24", border: `1px solid ${CATEGORY_COLORS[c] || "#444"}55`,
                    color: CATEGORY_COLORS[c] || "#aaa", padding: "4px 12px", borderRadius: 20, fontSize: 13, fontWeight: 500,
                  }}>{c}</span>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input value={newCategory} onChange={e => setNewCategory(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addCategory()}
                  placeholder="Yeni kategori adı..."
                  style={{ flex: 1, background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 6, padding: "8px 12px", color: "#e8e8e8", fontSize: 13 }} />
                <button className="action-btn" onClick={addCategory} style={{ background: "#38bdf8", color: "#000", borderRadius: 6, padding: "8px 16px", fontWeight: 700, fontSize: 13 }}>+ Ekle</button>
              </div>
            </div>

            <div style={{ background: "#13131a", border: "1px solid #1e1e28", borderRadius: 10, padding: 20, marginBottom: 20 }}>
              <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 14, color: "#888", letterSpacing: 2, marginBottom: 14 }}>YENİ ÜRÜN EKLE</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 160px 120px auto", gap: 10 }}>
                <input value={newProduct.name} onChange={e => setNewProduct(p => ({ ...p, name: e.target.value }))}
                  placeholder="Ürün adı"
                  style={{ background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 6, padding: "10px 12px", color: "#e8e8e8", fontSize: 14 }} />
                <select value={newProduct.category} onChange={e => setNewProduct(p => ({ ...p, category: e.target.value }))}
                  style={{ background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 6, padding: "10px 12px", color: "#e8e8e8", fontSize: 14 }}>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <input value={newProduct.price} onChange={e => setNewProduct(p => ({ ...p, price: e.target.value }))}
                  placeholder="Fiyat (₺)" type="number"
                  style={{ background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 6, padding: "10px 12px", color: "#e8e8e8", fontSize: 14 }} />
                <button className="action-btn" onClick={addProduct} style={{ background: "#4ade80", color: "#000", borderRadius: 6, padding: "10px 20px", fontWeight: 700, fontSize: 14, whiteSpace: "nowrap" }}>+ Ürün Ekle</button>
              </div>
            </div>

            <div style={{ background: "#13131a", border: "1px solid #1e1e28", borderRadius: 10, overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid #1e1e28", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 14, color: "#888", letterSpacing: 2 }}>ÜRÜN LİSTESİ</div>
                <div style={{ fontSize: 13, color: "#555" }}>{products.length} ürün</div>
              </div>
              {products.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: "#444", fontSize: 14 }}>Henüz ürün eklenmedi</div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: "#0f0f13" }}>
                      {["Ürün Adı", "Kategori", "Fiyat", "İşlem"].map(h => (
                        <th key={h} style={{ padding: "10px 20px", textAlign: "left", fontSize: 11, color: "#555", letterSpacing: 2, fontWeight: 600 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p, i) => (
                      <tr key={p.id} className="row-hover" style={{ borderTop: "1px solid #1a1a22", background: i % 2 === 0 ? "#13131a" : "#111118" }}>
                        {editingProduct?.id === p.id ? (
                          <>
                            <td style={{ padding: "8px 12px" }}>
                              <input value={editingProduct.name} onChange={e => setEditingProduct(ep => ({ ...ep, name: e.target.value }))}
                                style={{ background: "#0f0f13", border: "1px solid #38bdf8", borderRadius: 5, padding: "6px 10px", color: "#e8e8e8", fontSize: 13, width: "100%" }} />
                            </td>
                            <td style={{ padding: "8px 12px" }}>
                              <select value={editingProduct.category} onChange={e => setEditingProduct(ep => ({ ...ep, category: e.target.value }))}
                                style={{ background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 5, padding: "6px 10px", color: "#e8e8e8", fontSize: 13 }}>
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                              </select>
                            </td>
                            <td style={{ padding: "8px 12px" }}>
                              <input value={editingProduct.price} onChange={e => setEditingProduct(ep => ({ ...ep, price: e.target.value }))}
                                type="number"
                                style={{ background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 5, padding: "6px 10px", color: "#e8e8e8", fontSize: 13, width: 90 }} />
                            </td>
                            <td style={{ padding: "8px 12px" }}>
                              <div style={{ display: "flex", gap: 6 }}>
                                <button className="action-btn" onClick={saveEdit} style={{ background: "#4ade80", color: "#000", borderRadius: 5, padding: "5px 12px", fontSize: 12, fontWeight: 700 }}>Kaydet</button>
                                <button className="action-btn" onClick={() => setEditingProduct(null)} style={{ background: "#333", color: "#aaa", borderRadius: 5, padding: "5px 12px", fontSize: 12, fontWeight: 600 }}>İptal</button>
                              </div>
                            </td>
                          </>
                        ) : (
                          <>
                            <td style={{ padding: "12px 20px", fontSize: 14, fontWeight: 500 }}>{p.name}</td>
                            <td style={{ padding: "12px 20px" }}>
                              <span style={{
                                background: `${CATEGORY_COLORS[p.category] || "#888"}18`,
                                color: CATEGORY_COLORS[p.category] || "#aaa",
                                border: `1px solid ${CATEGORY_COLORS[p.category] || "#888"}33`,
                                borderRadius: 20, padding: "3px 10px", fontSize: 12, fontWeight: 500
                              }}>{p.category}</span>
                            </td>
                            <td style={{ padding: "12px 20px", fontSize: 14, color: "#4ade80", fontWeight: 700 }}>₺{p.price.toLocaleString("tr-TR")}</td>
                            <td style={{ padding: "12px 20px" }}>
                              <div style={{ display: "flex", gap: 6 }}>
                                <button className="action-btn" onClick={() => setEditingProduct({ ...p })} style={{ background: "#1e3a4a", color: "#38bdf8", borderRadius: 5, padding: "5px 12px", fontSize: 12, fontWeight: 600 }}>Düzenle</button>
                                <button className="action-btn" onClick={() => deleteProduct(p.id)} style={{ background: "#3a1e1e", color: "#f87171", borderRadius: 5, padding: "5px 12px", fontSize: 12, fontWeight: 600 }}>Sil</button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {tab === "order" && (
          <div className="slide-in">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
              <div style={{ background: "#13131a", border: "1px solid #1e1e28", borderRadius: 10, padding: 24 }}>
                <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 14, color: "#888", letterSpacing: 2, marginBottom: 20 }}>SİPARİŞ OLUŞTUR</div>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 11, color: "#555", letterSpacing: 1, display: "block", marginBottom: 6 }}>ÜRÜN SEÇ</label>
                  <select value={orderForm.productId} onChange={e => setOrderForm(f => ({ ...f, productId: e.target.value }))}
                    style={{ width: "100%", background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 6, padding: "10px 12px", color: "#e8e8e8", fontSize: 14 }}>
                    <option value="">-- Ürün seçin --</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} — ₺{p.price}</option>)}
                  </select>
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 11, color: "#555", letterSpacing: 1, display: "block", marginBottom: 6 }}>ADET</label>
                  <input type="number" min={1} value={orderForm.qty} onChange={e => setOrderForm(f => ({ ...f, qty: e.target.value }))}
                    style={{ width: "100%", background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 6, padding: "10px 12px", color: "#e8e8e8", fontSize: 14 }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
                  <div>
                    <label style={{ fontSize: 11, color: "#555", letterSpacing: 1, display: "block", marginBottom: 6 }}>AY</label>
                    <select value={orderMonth} onChange={e => setOrderMonth(Number(e.target.value))}
                      style={{ width: "100%", background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 6, padding: "10px 12px", color: "#e8e8e8", fontSize: 13 }}>
                      {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: "#555", letterSpacing: 1, display: "block", marginBottom: 6 }}>YIL</label>
                    <input type="number" value={orderYear} onChange={e => setOrderYear(Number(e.target.value))}
                      style={{ width: "100%", background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 6, padding: "10px 12px", color: "#e8e8e8", fontSize: 13 }} />
                  </div>
                </div>
                {selectedProduct && (
                  <div style={{ background: "#0a1a2a", border: "1px solid #38bdf855", borderRadius: 8, padding: 16, marginBottom: 16 }}>
                    <div style={{ fontSize: 12, color: "#38bdf8", letterSpacing: 1, marginBottom: 6 }}>SİPARİŞ ÖZETİ</div>
                    <div style={{ fontSize: 13, color: "#aaa", marginBottom: 4 }}>{selectedProduct.name} × {orderForm.qty}</div>
                    <div style={{ fontSize: 22, color: "#38bdf8", fontFamily: "'Syne', sans-serif", fontWeight: 800 }}>₺{orderTotal.toLocaleString("tr-TR")}</div>
                  </div>
                )}
                <button className="action-btn" onClick={addOrder} style={{
                  width: "100%", background: "linear-gradient(135deg, #38bdf8, #0ea5e9)", color: "#000",
                  borderRadius: 8, padding: "12px", fontWeight: 800, fontSize: 15, fontFamily: "'Syne', sans-serif", letterSpacing: 1
                }}>SİPARİŞ EKLE →</button>
              </div>

              <div style={{ background: "#13131a", border: "1px solid #1e1e28", borderRadius: 10, padding: 24 }}>
                <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 14, color: "#888", letterSpacing: 2, marginBottom: 16 }}>SON SİPARİŞLER</div>
                {orders.length === 0 ? (
                  <div style={{ color: "#444", fontSize: 13, textAlign: "center", marginTop: 40 }}>Henüz sipariş yok</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 400, overflowY: "auto" }}>
                    {[...orders].reverse().map(o => (
                      <div key={o.id} style={{ background: "#0f0f13", border: "1px solid #1e1e28", borderRadius: 8, padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{o.productName}</div>
                          <div style={{ fontSize: 11, color: "#555" }}>{MONTHS[o.month]} {o.year} · {o.qty} adet</div>
                        </div>
                        <div style={{ fontSize: 15, color: "#4ade80", fontWeight: 700 }}>₺{(o.qty * o.price).toLocaleString("tr-TR")}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "report" && (
          <div className="slide-in">
            <div style={{ background: "#13131a", border: "1px solid #1e1e28", borderRadius: 10, padding: 20, marginBottom: 20, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 14, color: "#888", letterSpacing: 2 }}>RAPOR DÖNEMİ</div>
              <select value={reportMonth} onChange={e => setReportMonth(Number(e.target.value))}
                style={{ background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 6, padding: "8px 14px", color: "#e8e8e8", fontSize: 14 }}>
                {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>
              <input type="number" value={reportYear} onChange={e => setReportYear(Number(e.target.value))}
                style={{ background: "#0f0f13", border: "1px solid #2a2a36", borderRadius: 6, padding: "8px 14px", color: "#e8e8e8", fontSize: 14, width: 90 }} />
              <div style={{ marginLeft: "auto", fontSize: 13, color: "#555" }}>{reportOrders.length} sipariş kaydı</div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 20 }}>
              {[
                { label: "Toplam Ciro", value: `₺${reportGrandTotal.toLocaleString("tr-TR")}`, color: "#4ade80" },
                { label: "Toplam Ürün Çeşidi", value: reportRows.length, color: "#38bdf8" },
                { label: "Toplam Satış Adedi", value: reportRows.reduce((s, r) => s + r.qty, 0), color: "#fb923c" },
              ].map(s => (
                <div key={s.label} style={{ background: "#13131a", border: "1px solid #1e1e28", borderRadius: 10, padding: 20 }}>
                  <div style={{ fontSize: 11, color: "#555", letterSpacing: 2, marginBottom: 8 }}>{s.label}</div>
                  <div style={{ fontSize: 26, fontFamily: "'Syne', sans-serif", fontWeight: 800, color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>

            <div style={{ background: "#13131a", border: "1px solid #1e1e28", borderRadius: 10, overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid #1e1e28" }}>
                <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 14, color: "#888", letterSpacing: 2 }}>
                  {MONTHS[reportMonth].toUpperCase()} {reportYear} · ÜRÜN BAZLI SATIŞLAR
                </div>
              </div>
              {reportRows.length === 0 ? (
                <div style={{ padding: 48, textAlign: "center", color: "#444", fontSize: 14 }}>Bu dönemde sipariş kaydı bulunamadı</div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: "#0f0f13" }}>
                      {["#", "Ürün Adı", "Kategori", "Birim Fiyat", "Satış Adedi", "Toplam Ciro", "Pay %"].map(h => (
                        <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 10, color: "#555", letterSpacing: 2, fontWeight: 600 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportRows.map((r, i) => {
                      const pct = reportGrandTotal ? ((r.total / reportGrandTotal) * 100).toFixed(1) : 0;
                      return (
                        <tr key={r.name} className="row-hover" style={{ borderTop: "1px solid #1a1a22", background: i % 2 === 0 ? "#13131a" : "#111118" }}>
                          <td style={{ padding: "12px 16px", color: "#555", fontSize: 13 }}>{i + 1}</td>
                          <td style={{ padding: "12px 16px", fontSize: 14, fontWeight: 600 }}>{r.name}</td>
                          <td style={{ padding: "12px 16px" }}>
                            <span style={{
                              background: `${CATEGORY_COLORS[r.category] || "#888"}18`,
                              color: CATEGORY_COLORS[r.category] || "#aaa",
                              border: `1px solid ${CATEGORY_COLORS[r.category] || "#888"}33`,
                              borderRadius: 20, padding: "3px 10px", fontSize: 11, fontWeight: 500
                            }}>{r.category}</span>
                          </td>
                          <td style={{ padding: "12px 16px", fontSize: 13, color: "#aaa" }}>₺{r.price.toLocaleString("tr-TR")}</td>
                          <td style={{ padding: "12px 16px" }}>
                            <span style={{ fontSize: 18, fontFamily: "'Syne', sans-serif", fontWeight: 800, color: "#fb923c" }}>{r.qty}</span>
                            <span style={{ fontSize: 11, color: "#555", marginLeft: 4 }}>adet</span>
                          </td>
                          <td style={{ padding: "12px 16px", fontSize: 15, color: "#4ade80", fontWeight: 700 }}>₺{r.total.toLocaleString("tr-TR")}</td>
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ width: 60, height: 4, background: "#1a1a24", borderRadius: 2, overflow: "hidden" }}>
                                <div style={{ width: `${pct}%`, height: "100%", background: "#38bdf8", borderRadius: 2 }} />
                              </div>
                              <span style={{ fontSize: 12, color: "#38bdf8", fontWeight: 600 }}>{pct}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    <tr style={{ borderTop: "2px solid #2a2a36", background: "#0f0f13" }}>
                      <td colSpan={4} style={{ padding: "14px 16px", fontSize: 13, color: "#888", fontWeight: 700, letterSpacing: 1 }}>TOPLAM</td>
                      <td style={{ padding: "14px 16px", fontSize: 16, fontFamily: "'Syne', sans-serif", fontWeight: 800, color: "#fb923c" }}>
                        {reportRows.reduce((s, r) => s + r.qty, 0)} adet
                      </td>
                      <td style={{ padding: "14px 16px", fontSize: 18, fontFamily: "'Syne', sans-serif", fontWeight: 800, color: "#4ade80" }}>
                        ₺{reportGrandTotal.toLocaleString("tr-TR")}
                      </td>
                      <td style={{ padding: "14px 16px", fontSize: 12, color: "#38bdf8" }}>100%</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className="toast" style={{
          position: "fixed", bottom: 24, right: 24,
          background: toast.type === "error" ? "#3a1e1e" : "#1e3a2a",
          border: `1px solid ${toast.type === "error" ? "#f87171" : "#4ade80"}`,
          color: toast.type === "error" ? "#f87171" : "#4ade80",
          borderRadius: 8, padding: "12px 20px", fontSize: 13, fontWeight: 600,
          zIndex: 9999,
        }}>{toast.msg}</div>
      )}
    </div>
  );
}