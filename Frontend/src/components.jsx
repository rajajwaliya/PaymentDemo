import {
  BadgeCheck,
  Bell,
  Building2,
  ChevronRight,
  CreditCard,
  IndianRupee,
  LockKeyhole,
  Plus,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";

export function Sidebar() {
  return (
    <aside className="sidebar" aria-label="Gateway navigation">
      <div className="brand-mark">
        <div className="brand-icon">
          <Sparkles size={20} />
        </div>
        <div>
          <strong>NexaPay</strong>
          <span>Razorpay test mode</span>
        </div>
      </div>

      <nav className="side-nav">
        <a className="active" href="#checkout">
          <CreditCard size={18} /> Checkout
        </a>
        <a href="#methods">
          <Zap size={18} /> Methods
        </a>
        <a href="#ledger">
          <ReceiptText size={18} /> Ledger
        </a>
      </nav>

      <div className="trust-panel">
        <LockKeyhole size={18} />
        <div>
          <strong>Server verified</strong>
          <span>Orders and signatures are handled by Express.</span>
        </div>
      </div>
    </aside>
  );
}

export function Topbar() {
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">Razorpay Standard Checkout</p>
        <h2>Real Razorpay Checkout Payment Flow</h2>
      </div>
      <button className="icon-button" type="button" aria-label="Notifications">
        <Bell size={19} />
      </button>
    </header>
  );
}

export function StatusPage({ result, total, formatAmount, onReset }) {
  return (
    <section className={`status-page ${result.success ? "success" : "failed"}`}>
      <div className="status-hero">
        {result.success ? <BadgeCheck size={54} /> : <ShieldCheck size={54} />}
        <p className="eyebrow">{result.success ? "Payment success" : "Payment failed"}</p>
        <h2>
          {result.success ? "Your payment has been completed" : "This payment could not be completed"}
        </h2>
        <p>{result.message}</p>
        {result.payment && (
          <div className="receipt-grid">
            <span>Payment ID</span>
            <strong>{result.payment.id}</strong>
            <span>Method</span>
            <strong>{result.payment.method || "-"}</strong>
            <span>Amount</span>
            <strong>{formatAmount(result.payment.displayAmount || total)}</strong>
            <span>Status</span>
            <strong>{result.payment.status || result.orderStatus || "-"}</strong>
          </div>
        )}
        <button className="pay-button compact" onClick={onReset} type="button">
          {result.success ? <Plus size={18} /> : <RefreshCw size={18} />}
          {result.success ? "New payment" : "Try again"}
        </button>
      </div>
    </section>
  );
}

export function CheckoutPanel({
  products,
  selectedIds,
  customer,
  checkoutHighlights,
  formatAmount,
  onProductToggle,
  onCustomerChange
}) {
  return (
    <div className="checkout-panel" id="checkout">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Merchant order</p>
          <h2>Configure subscription</h2>
        </div>
        <span className="secure-pill">
          <ShieldCheck size={16} /> Test mode
        </span>
      </div>

      <div className="product-grid">
        {products.map((product) => (
          <button
            className={`product-card ${selectedIds.includes(product.id) ? "selected" : ""}`}
            key={product.id}
            onClick={() => onProductToggle(product.id)}
            type="button"
          >
            <img src={product.image} alt="" />
            <span className="product-check">
              <BadgeCheck size={16} />
            </span>
            <strong>{product.name}</strong>
            <small>{product.subtitle}</small>
            <span className="price">{formatAmount(product.price)}</span>
          </button>
        ))}
      </div>

      <div className="customer-grid">
        <label>
          Name
          <input value={customer.name} onChange={(event) => onCustomerChange("name", event.target.value)} />
        </label>
        <label>
          Email
          <input
            type="email"
            value={customer.email}
            onChange={(event) => onCustomerChange("email", event.target.value)}
          />
        </label>
        <label>
          Mobile
          <input value={customer.phone} onChange={(event) => onCustomerChange("phone", event.target.value)} />
        </label>
      </div>

      <div className="method-tabs" id="methods" aria-label="Razorpay payment methods">
        {checkoutHighlights.map((entry) => {
          const Icon = entry.icon;
          return (
            <span key={entry.label}>
              <Icon size={18} />
              {entry.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function PaymentCard({
  subtotal,
  platformFee,
  tax,
  total,
  isLoading,
  checkoutStage,
  result,
  formatAmount,
  onPay,
  onReset
}) {
  return (
    <aside className="payment-card">
      <div className="razorpay-card">
        <div>
          <span className="razorpay-dot" />
          <strong>Razorpay Checkout</strong>
        </div>
        <p>Order is created on the backend, then paid in Razorpay's hosted modal.</p>
        <div className="gateway-row">
          <span>Order API</span>
          <BadgeCheck size={18} />
        </div>
        <div className="gateway-row">
          <span>HMAC verify</span>
          <ShieldCheck size={18} />
        </div>
      </div>

      <div className="summary-block">
        <div className="summary-title">
          <div>
            <p className="eyebrow">Payable now</p>
            <h2>{formatAmount(total)}</h2>
          </div>
          <IndianRupee size={30} />
        </div>

        <dl className="price-lines">
          <div>
            <dt>Subtotal</dt>
            <dd>{formatAmount(subtotal)}</dd>
          </div>
          <div>
            <dt>Gateway fee</dt>
            <dd>{formatAmount(platformFee)}</dd>
          </div>
          <div>
            <dt>GST</dt>
            <dd>{formatAmount(tax)}</dd>
          </div>
        </dl>

        {result?.success ? (
          <div className="success-state">
            <BadgeCheck size={38} />
            <div>
              <strong>Payment completed</strong>
              <span>{result.payment?.id || result.payment?.orderId}</span>
            </div>
            <button className="secondary-button" onClick={onReset} type="button">
              <Plus size={17} /> New payment
            </button>
          </div>
        ) : (
          <button className="pay-button" onClick={onPay} disabled={isLoading} type="button">
            {isLoading ? <RefreshCw className="spin" size={19} /> : <CreditCard size={19} />}
            {isLoading ? checkoutStage || "Opening Razorpay" : `Pay ${formatAmount(total)}`}
            <ChevronRight size={18} />
          </button>
        )}

        {result && (
          <div className={`result ${result.success ? "success" : "error"}`}>
            {result.success ? <BadgeCheck size={20} /> : <ShieldCheck size={20} />}
            <span>{result.message}</span>
          </div>
        )}
      </div>
    </aside>
  );
}

export function Metrics({ paidOrders, lastPayment, formatAmount }) {
  return (
    <section className="insights-grid">
      <article className="metric-card">
        <span>
          <Building2 size={20} /> Provider
        </span>
        <strong>Razorpay</strong>
        <small>Standard Checkout SDK with backend order creation.</small>
      </article>
      <article className="metric-card">
        <span>
          <ShieldCheck size={20} /> Verified
        </span>
        <strong>{paidOrders}</strong>
        <small>Payments verified by server-side signature check.</small>
      </article>
      <article className="metric-card">
        <span>
          <ReceiptText size={20} /> Last payment
        </span>
        <strong>{lastPayment ? formatAmount(lastPayment.displayAmount) : "None"}</strong>
        <small>{lastPayment?.id || "Complete a Razorpay test payment to update this."}</small>
      </article>
    </section>
  );
}

export function Ledger({ history, paymentByOrderId, formatAmount }) {
  return (
    <section className="ledger-panel" id="ledger">
      <div className="panel-header">
        <div>
          <p className="eyebrow">JSON database</p>
          <h2>Razorpay activity</h2>
        </div>
        <span>{history.orders.length} orders</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Status</th>
              <th>Amount</th>
              <th>Method</th>
              <th>Provider</th>
            </tr>
          </thead>
          <tbody>
            {history.orders.length === 0 ? (
              <tr>
                <td colSpan="6">No Razorpay orders yet.</td>
              </tr>
            ) : (
              history.orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>{order.customer?.name || "Guest"}</td>
                  <td>
                    <span className={`status ${order.status}`}>{order.status}</span>
                  </td>
                  <td>{formatAmount(order.displayAmount)}</td>
                  <td>{paymentByOrderId[order.id]?.method || "-"}</td>
                  <td>{order.provider}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
