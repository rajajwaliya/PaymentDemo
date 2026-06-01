import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Building2, CreditCard, Landmark, Smartphone, WalletCards } from "lucide-react";
import {
  CheckoutPanel,
  Ledger,
  Metrics,
  PaymentCard,
  Sidebar,
  StatusPage,
  Topbar
} from "./components.jsx";
import "./styles.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:9044";

const products = [
  {
    id: "starter",
    name: "Gateway Starter",
    subtitle: "Hosted checkout, payment links, and UPI",
    price: 499,
    image:
      "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=900&q=80"
  },
  {
    id: "risk",
    name: "Risk Shield",
    subtitle: "Fraud checks and smart routing rules",
    price: 799,
    image:
      "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=900&q=80"
  },
  {
    id: "settlements",
    name: "Settlement Suite",
    subtitle: "Ledger, refunds, payouts, and reports",
    price: 999,
    image:
      "https://images.unsplash.com/photo-1554224154-26032ffc0d07?auto=format&fit=crop&w=900&q=80"
  }
];

const checkoutHighlights = [
  { label: "Cards", icon: CreditCard },
  { label: "UPI", icon: Smartphone },
  { label: "Wallets", icon: WalletCards },
  { label: "Netbanking", icon: Landmark },
  { label: "Pay Later", icon: Building2 }
];

const formatAmount = (amount) => `Rs ${Number(amount).toLocaleString("en-IN")}`;

const loadRazorpaySdk = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Unable to load Razorpay Checkout SDK."));
    document.body.appendChild(script);
  });

function App() {
  const [selectedIds, setSelectedIds] = useState(["starter", "risk"]);
  const [isLoading, setIsLoading] = useState(false);
  const [checkoutStage, setCheckoutStage] = useState("");
  const [result, setResult] = useState(null);
  const [view, setView] = useState("checkout");
  const [history, setHistory] = useState({ orders: [], payments: [] });
  const [customer, setCustomer] = useState({
    name: "Raj Merchant",
    email: "raj@example.com",
    phone: "9876543210"
  });

  const selectedProducts = products.filter((product) => selectedIds.includes(product.id));
  const subtotal = selectedProducts.reduce((sum, product) => sum + product.price, 0);
  const platformFee = Math.round(subtotal * 0.02);
  const tax = Math.round((subtotal + platformFee) * 0.18);
  const total = subtotal + platformFee + tax;

  const lastPayment = history.payments[0];
  const paymentByOrderId = useMemo(
    () =>
      history.payments.reduce((map, payment) => {
        map[payment.orderId] = payment;
        return map;
      }, {}),
    [history.payments]
  );
  const paidOrders = useMemo(
    () =>
      history.orders.filter((order) =>
        ["paid", "captured", "authorized"].includes(order.status)
      ).length,
    [history.orders]
  );

  const loadHistory = async () => {
    const response = await fetch(`${API_URL}/api/payments`);
    if (!response.ok) throw new Error("Unable to load payment history.");
    const data = await response.json();
    setHistory(data);
  };

  useEffect(() => {
    loadHistory().catch(() => setHistory({ orders: [], payments: [] }));
  }, []);

  const moveToView = (nextView) => {
    setView(nextView);
    const path = nextView === "success" ? "/payment/success" : (nextView === "failed" ? "/payment/failed" : "/");
    window.history.pushState({ paymentView: nextView }, "", path);
  };

  const updateCustomer = (field, value) => {
    setCustomer((current) => ({ ...current, [field]: value }));
  };

  const toggleProduct = (id) => {
    setResult(null);
    moveToView("checkout");
    setSelectedIds((current) => {
      if (current.includes(id) && current.length === 1) return current;
      return current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id];
    });
  };

  const startPayment = async () => {
    setIsLoading(true);
    setCheckoutStage("Preparing order");
    setResult(null);

    try {
      await loadRazorpaySdk();

      setCheckoutStage("Creating Razorpay order");
      const orderResponse = await fetch(`${API_URL}/api/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: total,
          currency: "INR",
          customer,
          cartItems: selectedProducts
        })
      });

      const orderPayload = await orderResponse.json();
      if (!orderResponse.ok) {
        throw new Error(orderPayload.message || "Order creation failed.");
      }

      const { order, checkout } = orderPayload;

      setCheckoutStage("Waiting for payment");
      const checkoutResult = await new Promise((resolve) => {
        let isSettled = false;
        let lastFailure = null;
        const razorpay = new window.Razorpay({
          key: checkout.key,
          amount: order.amount,
          currency: order.currency,
          name: checkout.name,
          description: checkout.description,
          image: "https://razorpay.com/favicon.png",
          order_id: order.id,
          prefill: {
            name: customer.name,
            email: customer.email,
            contact: customer.phone
          },
          notes: {
            receipt: order.receipt,
            source: "NexaPay React demo"
          },
          theme: checkout.theme,
          handler: (response) => {
            isSettled = true;
            resolve({ type: "success", response });
          },
          modal: {
            ondismiss: () => {
              if (!isSettled) {
                isSettled = true;
                resolve(lastFailure || { type: "dismissed" });
              }
            }
          }
        });

        razorpay.on("payment.failed", (response) => {
          if (!isSettled) {
            lastFailure = { type: "failed", response };
          }
        });

        razorpay.open();
      });

      if (checkoutResult.type !== "success") {
        const message =
          checkoutResult.response?.error?.description ||
          (checkoutResult.type === "dismissed"
            ? "Razorpay checkout was closed before payment completed."
            : "Razorpay payment failed.");

        throw new Error(message);
      }

      setCheckoutStage("Verifying payment");
      const verifyResponse = await fetch(`${API_URL}/api/verify-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...checkoutResult.response,
          customer
        })
      });

      const verified = await verifyResponse.json();
      if (!verifyResponse.ok) {
        throw new Error(
          verified.error
            ? `${verified.message} ${verified.error}`
            : verified.message || "Payment verification failed."
        );
      }

      setResult(verified);
      moveToView("success");
      await loadHistory();
    } catch (error) {
      setResult({ success: false, message: error.message });
      moveToView("failed");
    } finally {
      setIsLoading(false);
      setCheckoutStage("");
    }
  };

  const resetPayment = () => {
    setResult(null);
    moveToView("checkout");
    setCheckoutStage("");
  };

  return (
    <main className="app-shell">
      <Sidebar />

      <section className="workspace">
        <Topbar />

        {view !== "checkout" && result ? (
          <StatusPage result={result} total={total} formatAmount={formatAmount} onReset={resetPayment} />
        ) : (
          <section className="hero-grid">
            <CheckoutPanel
              products={products}
              selectedIds={selectedIds}
              customer={customer}
              checkoutHighlights={checkoutHighlights}
              formatAmount={formatAmount}
              onProductToggle={toggleProduct}
              onCustomerChange={updateCustomer}
            />
            <PaymentCard
              subtotal={subtotal}
              platformFee={platformFee}
              tax={tax}
              total={total}
              isLoading={isLoading}
              checkoutStage={checkoutStage}
              result={result}
              formatAmount={formatAmount}
              onPay={startPayment}
              onReset={resetPayment}
            />
          </section>
        )}

        <Metrics paidOrders={paidOrders} lastPayment={lastPayment} formatAmount={formatAmount} />
        <Ledger history={history} paymentByOrderId={paymentByOrderId} formatAmount={formatAmount} />
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
