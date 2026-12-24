// ---- Cart: saved on the customer's phone, sent to WhatsApp as one message ----
let cart = {}; try { cart = JSON.parse(localStorage.cart || "{}") || {}; } catch (e) {}

// Reads one clear price: "250", "GH₵ 1,250.50", "250 cedis", "GHS250 each". "2 for 50" or "50 - 80" stay unpriced.
const amount = p => { const m = /^\s*(?:price\s*:?\s*)?(?:GH\s*[₵¢CS]|₵|¢)?\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?\s*(?:GH\s*[₵¢CS]|₵|cedis?)?\s*(?:each|only|\/-)?\s*$/i.exec(p || ""); return m ? Number(m[1].replace(/,/g, "") + (m[2] || "")) : null; };
const lineTotal = x => { const a = amount(x.price); return a === null ? "" : money(a * cart[x.id]); };
const money = n => "GH₵ " + n.toLocaleString("en-GH", { maximumFractionDigits: 2 });
const items = () => ALL.filter(x => cart[x.id] && !x.out_of_stock);

function summary() {
  let total = 0, unpriced = 0;
  items().forEach(x => { const a = amount(x.price); a === null ? unpriced++ : total += a * cart[x.id]; });
  return !unpriced ? "Total: " + money(total) : total ? "Total: " + money(total) + " plus items to be priced" : "Total: to be confirmed";
}

function setQty(id, q) {
  if (q > 0) cart[id] = Math.min(q, 99); else delete cart[id];
  try { localStorage.cart = JSON.stringify(cart); } catch (e) {}
  drawCart();
}

function drawCart() {
  const list = items(), n = list.reduce((s, x) => s + cart[x.id], 0);
  $("count").textContent = n; $("count").hidden = !n;
  $("cartList").replaceChildren(...list.map(x => {
    const step = (text, label, d) => h("button", { type: "button", textContent: text, ariaLabel: label + " " + x.name, onclick: () => setQty(x.id, cart[x.id] + d) });
    return h("li", {}, h("img", { src: x.image_url, alt: "" }),
      h("div", { className: "grow" }, h("b", { textContent: x.name }), h("span", { textContent: (x.price || "Price on request") + (x.pre_order ? " (pre-order)" : "") })),
      h("strong", { textContent: lineTotal(x) || "To be priced" }),
      h("div", { className: "qty" }, step("−", "Remove one", -1), h("span", { textContent: cart[x.id] }), step("+", "Add one", 1)));
  }));
  $("cartEmpty").hidden = n > 0;
  $("cartForm").hidden = !n;
  $("cartTotal").textContent = summary();
  $("send").disabled = !WA;
}

$("cartBtn").onclick = () => { drawCart(); $("cart").showModal(); };
$("cartClose").onclick = () => $("cart").close();
$("cartClear").onclick = () => { cart = {}; setQty(0, 0); };

$("send").onclick = () => {
  const lines = items().map(x => "• " + cart[x.id] + " × " + x.name + (lineTotal(x) ? " = " + lineTotal(x) : x.price ? " (" + x.price + ")" : " (price to be confirmed)") + (x.pre_order ? " (pre-order)" : ""));
  const who = $("cName").value.trim(), where = $("cPlace").value.trim();
  const details = [who && "Name: " + who, where && "Deliver to: " + where].filter(Boolean);
  const msg = ["Hello, I'd like to order:", "", ...lines, "", summary(), ...details].join("\n");
  open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
};

// ---- Install button and offline support ----
let installEvent;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvent = e; $("install").hidden = false; });
$("install").onclick = async () => { installEvent.prompt(); await installEvent.userChoice; $("install").hidden = true; };
addEventListener("appinstalled", () => $("install").hidden = true);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
