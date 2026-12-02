import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ORDERS_URL, PRODUCTS_URL, request } from './api';
import ProductImage from './ProductImage';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const orderDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

function customerHeaders() {
  let key = localStorage.getItem('store.customer');
  if (!key) {
    key = crypto.randomUUID();
    localStorage.setItem('store.customer', key);
  }
  return { 'X-Customer-Key': key };
}

function cartLines(cart) {
  return Object.entries(cart).sort(([first], [second]) => first.localeCompare(second))
    .map(([sku, quantity]) => ({ sku, quantity }));
}

function loadPending() {
  try { return JSON.parse(localStorage.getItem('store.pending')); }
  catch { return null; }
}

export default function Checkout({ cart, setCart }) {
  const [catalog, setCatalog] = useState(null);
  const [orders, setOrders] = useState(null);
  const [catalogError, setCatalogError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [pending, setPending] = useState(loadPending);
  const submitting = useRef(false);
  const paymentHeading = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, cache: 'no-store' };
    request(PRODUCTS_URL, options).then(products => {
      setCatalog(products);
      setCatalogError('');
    }, err => {
      if (err.name !== 'AbortError') setCatalogError('Cart availability could not be checked.');
    });
    Promise.resolve().then(() => request(ORDERS_URL, { ...options, headers: customerHeaders() }))
      .then(history => {
        setOrders(history);
        setHistoryError('');
      }, err => {
        if (err.name !== 'AbortError') setHistoryError('Order history could not be loaded.');
      });
    return () => controller.abort();
  }, [refresh]);

  const lines = cartLines(cart);
  const signature = JSON.stringify(lines);
  const retryId = pending?.signature === signature ? pending.id : null;
  const confirmed = retryId && orders?.find(order => order.id === retryId);
  const items = lines.map(line => ({
    ...line, product: catalog?.find(product => product.sku === line.sku),
  }));
  const count = lines.reduce((sum, item) => sum + item.quantity, 0);
  const available = items.length > 0 && items.every(({ product, quantity }) => product?.quantity >= quantity);
  const hasPrices = items.every(({ product }) => product);
  const total = items.reduce((sum, { product, quantity }) =>
    sum + Math.round((product?.price ?? 0) * 100) * quantity, 0) / 100;

  function editCart(sku, quantity) {
    setCart(current => {
      if (quantity) return { ...current, [sku]: quantity };
      const next = { ...current };
      delete next[sku];
      return next;
    });
    setReview(false);
    setError('');
  }

  function finish(order) {
    setOrders(current => [order, ...(current ?? []).filter(entry => entry.id !== order.id)]);
    localStorage.removeItem('store.pending');
    setPending(null);
    setCart(current => JSON.stringify(cartLines(current)) === signature ? {} : current);
    setReceipt(order);
    setReview(false);
    setRefresh(value => value + 1);
  }

  async function submit() {
    if (submitting.current || !items.length || (!available && !retryId)) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    setReceipt(null);
    try {
      if (confirmed) {
        finish(confirmed);
        return;
      }
      const id = retryId || crypto.randomUUID();
      const attempt = { signature, id };
      localStorage.setItem('store.pending', JSON.stringify(attempt));
      setPending(attempt);
      const order = await request(ORDERS_URL, {
        method: 'POST',
        signal: AbortSignal.timeout(15_000),
        headers: { 'Content-Type': 'application/json', ...customerHeaders() },
        body: JSON.stringify({ id, payment: 'simulated', items: lines }),
      });
      finish(order);
    } catch (err) {
      if (err.status >= 400 && err.status < 500) {
        localStorage.removeItem('store.pending');
        setPending(null);
        setReview(false);
        setError(err.message);
      } else {
        setError('We could not confirm your order. Check its status before placing another order.');
      }
      setRefresh(value => value + 1);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  function reviewPayment() {
    setReview(true);
    requestAnimationFrame(() => paymentHeading.current?.focus());
  }

  return (
    <div className="store">
      <header className="navbar">
        <Link to="/" className="logo">store.</Link>
        <Link className="back-link checkout-nav" to="/">Continue shopping</Link>
      </header>
      <main className="store-container checkout">
        <h1>Shopping cart</h1>
        {catalogError && items.length > 0 && <p className="checkout-alert" role="alert">
          {catalogError} <button className="checkout-text" type="button" onClick={() => setRefresh(value => value + 1)}>Refresh cart</button>
        </p>}
        {error && <p className="checkout-alert" role="alert">{error}</p>}
        {receipt && <div className="checkout-success" role="status">
          <strong>Order confirmed</strong>
          <span>Order {receipt.id.slice(0, 8).toUpperCase()} · {currency.format(receipt.total)} · Simulated payment</span>
        </div>}
        <div className="checkout-layout">
          <section className="checkout-panel" aria-labelledby="cart-items-heading">
            <h2 id="cart-items-heading">Cart items <span className="checkout-count">{count}</span></h2>
            {!items.length && <div className="checkout-empty">
              <p>Your cart is empty.</p>
              <Link className="commerce-button commerce-secondary" to="/">Browse products</Link>
            </div>}
            {items.length > 0 && !catalog && !catalogError && <p role="status">Checking stock and prices…</p>}
            {items.map(({ sku, quantity, product }) => {
              const maximum = Math.min(product?.quantity ?? 0, 999);
              return (
                <article className="checkout-line" key={sku}>
                  <ProductImage product={product || { name: 'Product' }} className="checkout-thumbnail" />
                  <div className="checkout-line-info">
                    {product ? <Link to={`/products/${sku}`}>{product.name}</Link> : <strong>SKU {sku}</strong>}
                    {product && <span>{currency.format(product.price)} each</span>}
                    {catalog && quantity > maximum && <span className="checkout-stock">
                      {maximum ? `Only ${maximum} available` : 'Currently unavailable'}
                    </span>}
                    <div className="checkout-line-actions">
                      <div className="checkout-stepper" aria-label="Quantity">
                        <button type="button" disabled={busy || !!retryId || quantity <= 1}
                          onClick={() => editCart(sku, quantity - 1)} aria-label={`Decrease quantity for ${product?.name || sku}`}>−</button>
                        <span aria-live="polite">{quantity}</span>
                        <button type="button" disabled={busy || !!retryId || quantity >= maximum}
                          onClick={() => editCart(sku, quantity + 1)} aria-label={`Increase quantity for ${product?.name || sku}`}>+</button>
                      </div>
                      <button type="button" className="checkout-text" disabled={busy || !!retryId}
                        onClick={() => editCart(sku, 0)}>Remove</button>
                    </div>
                  </div>
                  <strong className="checkout-line-total">{product ? currency.format(Math.round(product.price * 100) * quantity / 100) : '—'}</strong>
                </article>
              );
            })}
          </section>
          {items.length > 0 && <aside className="checkout-panel checkout-summary" aria-labelledby="summary-heading">
            <h2 id="summary-heading">Order summary</h2>
            <dl>
              <div><dt>Subtotal</dt><dd>{hasPrices ? currency.format(total) : '—'}</dd></div>
              <div className="checkout-total"><dt>Estimated total</dt><dd>{hasPrices ? currency.format(total) : '—'}</dd></div>
            </dl>
            {!retryId && catalog && !available && <p className="checkout-stock">Update unavailable items to continue.</p>}
            {review || retryId ? <>
              <h3 tabIndex="-1" ref={paymentHeading}>Payment method</h3>
              <div className="checkout-method">
                <strong>Simulated payment</strong>
                <span>Demo checkout. No payment details are collected and no charges are made.</span>
              </div>
              <button className="commerce-button commerce-primary" type="button" onClick={submit}
                disabled={busy || (!available && !retryId)}>
                {busy ? 'Processing order…' : retryId ? 'Check order status' : 'Place test order'}
              </button>
              {!retryId && !busy && <button className="checkout-text" type="button" onClick={() => setReview(false)}>Back to cart</button>}
            </> : <button className="commerce-button commerce-primary" type="button"
              disabled={!available || !!catalogError} onClick={reviewPayment}>Proceed to checkout</button>}
          </aside>}
        </div>
        <section className="checkout-panel checkout-history" aria-labelledby="order-history-heading">
          <h2 id="order-history-heading">Order history</h2>
          {historyError ? <p role="alert">{historyError} <button className="checkout-text" type="button"
            onClick={() => setRefresh(value => value + 1)}>Try again</button></p>
            : !orders ? <p>Loading orders…</p> : !orders.length && <p>No orders yet.</p>}
          {orders?.map(order => (
            <details className="checkout-order" key={order.id}>
              <summary>
                <span><strong>Order {order.id.slice(0, 8).toUpperCase()}</strong><small>{orderDate.format(new Date(order.createdAt))}</small></span>
                <strong>{currency.format(order.total)}</strong>
              </summary>
              <p>Simulated payment</p>
              <ul>{order.items.map(item => <li key={item.sku}>{item.quantity} × {item.name}</li>)}</ul>
            </details>
          ))}
        </section>
      </main>
    </div>
  );
}
