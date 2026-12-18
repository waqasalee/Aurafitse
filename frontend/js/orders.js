/* Orders page: logged-in customers ke orders server (database) se aate hain, taake kisi bhi device/browser par
   nazar aayen aur admin ka status update (shipped/delivered ...) bhi dikhe. Server na mile to browser ki local copy dikhti hai. */
(function () {
  const root = document.getElementById("orders");
  const s = Auth.current();
  const apiBase = typeof API_BASE !== 'undefined' ? API_BASE : '/api';
  const cap = t => String(t || "").charAt(0).toUpperCase() + String(t || "").slice(1);

  function empty() {
    root.innerHTML = `<div class="empty"><h2>No orders yet</h2><p>${s ? "Place an order and it will appear here." : "Orders placed as a guest in this browser appear here. Log in to see your account orders."}</p><a class="btn" href="shop.html">Start shopping ↗</a></div>`;
  }

  function draw(list) {
    if (!list.length) return empty();
    root.innerHTML = list.map(o => `<article class="order">
      <header><div><b>Order ${UI.esc(o.id)}</b><div class="note">${new Date(o.date).toLocaleString()}</div></div><span class="status">${UI.esc(o.status)}</span></header>
      ${o.items.map(i => `<div class="line"><span>${UI.esc(i.name)} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></div>`).join("")}
      <div class="line"><span>Shipping</span><span>${o.totals.shipping ? money(o.totals.shipping) : "Free"}</span></div>
      <div class="line total"><span>Total</span><b>${money(o.totals.total)}</b></div>
      <p class="note" style="margin-top:10px">Payment: ${UI.esc(o.payment || "Cash on Delivery")} · Deliver to ${UI.esc(o.customer.name)}, ${UI.esc(o.customer.address)}, ${UI.esc(o.customer.city)} ${UI.esc(o.customer.postal || "")}</p>
    </article>`).join("");
  }

  function localOrders() {
    const all = Store.get("af_orders", []);
    return all.filter(o => s ? o.account === s.email : o.account === null);
  }

  function fromServer(o) {
    const items = (o.items || []).map(i => ({ name: i.name, price: Number(i.price) || 0, qty: Number(i.quantity) || 1 }));
    const subtotal = items.reduce((t, i) => t + i.price * i.qty, 0);
    const total = Number(o.total) || subtotal;
    return {
      id: "AF" + String(o.id).padStart(5, "0"),
      date: String(o.created_at || "").replace(" ", "T") + "Z",
      status: cap(o.status || "pending"),
      items,
      totals: { subtotal, shipping: Math.max(total - subtotal, 0), total },
      payment: o.payment_method,
      customer: { name: o.full_name, address: o.address, city: o.city, postal: o.phone ? "· " + o.phone : "" }
    };
  }

  async function load() {
    if (s && Auth.token()) {
      try {
        const res = await fetch(apiBase + "/orders", { headers: { Authorization: "Bearer " + Auth.token() } });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) return draw(data.map(fromServer));
        } else if (res.status === 401) {
          Auth.logout();
          location.href = "login.html?redirect=orders.html";
          return;
        }
      } catch (e) { console.warn("Orders server se nahi mile, local copy dikha rahe hain:", e); }
    }
    draw(localOrders());
  }

  load();
})();
