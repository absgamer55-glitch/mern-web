// Printable invoice / packing slip, and the CSV download of orders. Everything runs in the browser from the order data.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rs = (n) => `Rs. ${Number(n || 0).toLocaleString('en-PK')}`;
const code = (o) => String(o._id).slice(-6).toUpperCase();

export function printOrder(o, kind = 'invoice') {
  const slip = kind === 'slip';
  const rows = o.items.map((i) => `<tr><td>${esc(i.name)}</td><td class="r">${i.qty}</td>${slip ? '' : `<td class="r">${rs(i.price)}</td><td class="r">${rs(i.price * i.qty)}</td>`}</tr>`).join('');
  const sh = o.shipping || {};
  const money = slip ? '' : `<table class="t" style="margin-top:12px;width:260px;margin-left:auto">
    <tr><td>Subtotal</td><td class="r">${rs(o.subtotal ?? o.total)}</td></tr>
    ${o.discount > 0 ? `<tr><td>Coupon ${esc(o.coupon)}</td><td class="r">− ${rs(o.discount)}</td></tr>` : ''}
    <tr><td>Delivery</td><td class="r">${o.deliveryFee ? rs(o.deliveryFee) : 'Free'}</td></tr>
    <tr><td><b>Total</b></td><td class="r"><b>${rs(o.total)}</b></td></tr></table>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${slip ? 'Packing slip' : 'Invoice'} #${code(o)}</title>
<style>body{font-family:Arial,Helvetica,sans-serif;color:#14100F;margin:32px;font-size:14px}h1{font-family:Georgia,serif;margin:0}
.t{width:100%;border-collapse:collapse}.t th,.t td{padding:8px;border-bottom:1px solid #ddd;text-align:left}.r{text-align:right!important}
.h{display:flex;justify-content:space-between;margin-bottom:24px}small{color:#555}</style></head><body>
<div class="h"><div><h1>FD Scents</h1><small>${slip ? 'Packing slip' : 'Invoice'}</small></div><div style="text-align:right"><b>Order #${code(o)}</b><br><small>${new Date(o.createdAt).toLocaleDateString()}</small></div></div>
<p><b>Deliver to</b><br>${esc(sh.name)}<br>${esc(sh.address)}<br>${esc(sh.city)}${sh.province ? `, ${esc(sh.province)}` : ''}<br>${esc(sh.phone)}</p>
<table class="t"><tr><th>Item</th><th class="r">Qty</th>${slip ? '' : '<th class="r">Price</th><th class="r">Amount</th>'}</tr>${rows}</table>${money}
<p style="margin-top:24px"><b>Payment:</b> ${esc(o.paymentMethod)} · ${esc(o.paymentStatus)}${!slip && o.paymentStatus !== 'paid' ? ` · <b>Collect ${rs(o.total)} on delivery</b>` : ''}</p>
<script>window.onload=function(){window.print()}</script></body></html>`;
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.write(html);
  w.document.close();
  return true;
}

export function exportOrdersCsv(orders) {
  const head = ['Order', 'Date', 'Customer', 'Email', 'Phone', 'City', 'Province', 'Items', 'Subtotal', 'Discount', 'Coupon', 'Delivery', 'Total', 'Payment', 'Payment status', 'Status', 'Courier', 'Tracking'];
  const cell = (x) => `"${String(x ?? '').replace(/"/g, '""')}"`;
  const lines = orders.map((o) => [
    code(o), new Date(o.createdAt).toISOString().slice(0, 10), o.shipping?.name, o.user?.email, o.shipping?.phone, o.shipping?.city, o.shipping?.province,
    o.items.map((i) => `${i.name} x${i.qty}`).join('; '), o.subtotal ?? o.total, o.discount || 0, o.coupon, o.deliveryFee || 0, o.total,
    o.paymentMethod, o.paymentStatus, o.status, o.courier, o.trackingNumber,
  ].map(cell).join(','));
  const blob = new Blob([`\uFEFF${[head.map(cell).join(','), ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
