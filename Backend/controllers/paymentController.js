import crypto from "node:crypto";
import express from "express";
import fs from "node:fs/promises";
import { nanoid } from "nanoid";

export const createPaymentRouter = ({ dbPath }) => {
    const router = express.Router();

    // Razorpay calls /api/razorpay/webhook
    //      ↓
    // Backend verifies webhook signature
    //      ↓
    // Backend updates DB
    router.post("/razorpay/webhook", express.raw({ type: "application/json" }), async (req, res) => {
        try {
            if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
                return res.status(500).json({ message: "RAZORPAY_WEBHOOK_SECRET is not configured." });
            }

            const signature = req.get("x-razorpay-signature");
            const rawBody = req.body.toString("utf8");
            const generatedSignature = crypto
                .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
                .update(rawBody)
                .digest("hex");

            const received = Buffer.from(signature || "");
            const expected = Buffer.from(generatedSignature);

            if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
                return res.status(400).json({ message: "Invalid Razorpay webhook signature." });
            }

            const event = JSON.parse(rawBody);
            const payment = event.payload?.payment?.entity;
            const db = JSON.parse(await fs.readFile(dbPath, "utf8"));
            db.orders ||= [];
            db.payments ||= [];
            db.webhookEvents ||= [];

            const eventId = req.get("x-razorpay-event-id") || event.id || `${event.event}_${event.created_at}`;
            if (db.webhookEvents.some((entry) => entry.id === eventId)) {
                return res.json({ ok: true, duplicate: true });
            }

            if (payment?.id) {
                const now = new Date().toISOString();
                const order = db.orders.find((entry) => entry.id === payment.order_id);
                const isCaptured = payment.status === "captured";
                const isAuthorized = payment.status === "authorized";
                const isFailed = payment.status === "failed";

                if (order) {
                    order.status = isCaptured ? "paid" : payment.status;
                    order.razorpayPaymentId = payment.id;
                    order.razorpayPaymentStatus = payment.status;
                    order.updatedAt = now;

                    if (isCaptured) {
                        order.paidAt = order.paidAt || now;
                    }
                }

                const savedPayment = {
                    id: payment.id,
                    orderId: payment.order_id,
                    provider: "razorpay",
                    amount: payment.amount,
                    displayAmount: payment.amount / 100,
                    currency: payment.currency,
                    method: payment.method || "razorpay_webhook",
                    status: payment.status,
                    customer: order?.customer,
                    email: payment.email,
                    contact: payment.contact,
                    fee: payment.fee,
                    tax: payment.tax,
                    errorCode: payment.error_code,
                    errorDescription: payment.error_description,
                    capturedAt: isCaptured ? now : undefined,
                    authorizedAt: isAuthorized ? now : undefined,
                    failedAt: isFailed ? now : undefined,
                    razorpayPayment: payment,
                    updatedAt: now
                };

                const existingPaymentIndex = db.payments.findIndex((entry) => entry.id === payment.id);
                if (existingPaymentIndex >= 0) {
                    db.payments[existingPaymentIndex] = {
                        ...db.payments[existingPaymentIndex],
                        ...savedPayment
                    };
                } else {
                    db.payments.push(savedPayment);
                }
            }

            db.webhookEvents.push({
                id: eventId,
                event: event.event,
                accountId: event.account_id,
                receivedAt: new Date().toISOString(),
                paymentId: payment?.id,
                orderId: payment?.order_id
            });

            await fs.writeFile(dbPath, `${JSON.stringify(db, null, 2)}\n`, "utf8");
            res.json({ ok: true });
        } catch (error) {
            res.status(500).json({ message: "Unable to process Razorpay webhook.", error: error.message });
        }
    });

    router.use(express.json());

    router.get("/health", (_req, res) => {
        res.json({
            ok: true,
            provider: "razorpay",
            storage: "json-file",
            razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
            webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET)
        });
    });


    // payment.authorized
    // payment.captured
    // payment.failed
    // order.paid
    // refund.created
    // refund.processed

    // 1
    // GET /api/payments 200 2.694 ms - 13443
    // List down the payments
    router.get("/payments", async (_req, res) => {
        try {
            const db = JSON.parse(await fs.readFile(dbPath, "utf8"));
            db.orders ||= [];
            db.payments ||= [];
            db.webhookEvents ||= [];

            res.json({
                orders: db.orders.slice(-8).reverse(),
                payments: db.payments.slice(-8).reverse(),
                webhookEvents: db.webhookEvents.slice(-8).reverse()
            });
        } catch (error) {
            res.status(500).json({ message: "Unable to read payment history.", error: error.message });
        }
    });

    // 2
    // POST /api/create-order 201 1065.176 ms - 1172
    // Create order when click on buy now
    router.post("/create-order", async (req, res) => {
        try {
            const { amount, currency = "INR", customer, cartItems = [] } = req.body;

            if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
                return res.status(500).json({
                    message: "Razorpay keys are missing. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Backend/.env."
                });
            }

            if (!amount || Number(amount) <= 0) {
                return res.status(400).json({ message: "Amount must be greater than zero." });
            }

            const razorpayAmount = Math.round(Number(amount) * 100);
            const receipt = `rcpt_${nanoid(12)}`;
            const credentials = Buffer.from(
                `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
            ).toString("base64");

            const razorpayResponse = await fetch("https://api.razorpay.com/v1/orders", {
                method: "POST",
                headers: {
                    Authorization: `Basic ${credentials}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    amount: razorpayAmount,
                    currency,
                    receipt,
                    notes: {
                        customerName: customer?.name || "Guest",
                        customerEmail: customer?.email || "",
                        app: "NexaPay demo"
                    }
                })
            });

            const razorpayOrder = await razorpayResponse.json().catch(() => ({}));

            if (!razorpayResponse.ok) {
                return res.status(razorpayResponse.status).json({
                    message: "Unable to create Razorpay order.",
                    error:
                        razorpayOrder?.error?.description ||
                        razorpayOrder?.error?.reason ||
                        `Razorpay order API failed with HTTP ${razorpayResponse.status}`,
                    razorpayError: razorpayOrder.error
                });
            }

            const db = JSON.parse(await fs.readFile(dbPath, "utf8"));
            db.orders ||= [];
            db.payments ||= [];
            db.webhookEvents ||= [];

            const order = {
                id: razorpayOrder.id,
                provider: "razorpay",
                amount: razorpayOrder.amount,
                displayAmount: Number(amount),
                currency: razorpayOrder.currency,
                receipt,
                status: razorpayOrder.status || "created",
                customer,
                cartItems,
                razorpayOrder,
                createdAt: new Date().toISOString()
            };

            db.orders.push(order);
            await fs.writeFile(dbPath, `${JSON.stringify(db, null, 2)}\n`, "utf8");

            res.status(201).json({
                order,
                checkout: {
                    key: process.env.RAZORPAY_KEY_ID,
                    name: "NexaPay Checkout",
                    description: "Razorpay test payment",
                    theme: { color: "#0f766e" }
                }
            });
        } catch (error) {
            res.status(500).json({
                message: "Unable to create Razorpay order.",
                error: error.cause?.message || error.message
            });
        }
    });

    // 3
    // POST /api/verify-payment 200 727.963 ms - 1405
    // verify payment when front done the payment
    router.post("/verify-payment", async (req, res) => {
        try {
            const {
                razorpay_order_id,
                razorpay_payment_id,
                razorpay_signature,
                customer,
                method = "razorpay_checkout"
            } = req.body;

            if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
                return res.status(500).json({ message: "Razorpay keys are missing." });
            }

            if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
                return res.status(400).json({ message: "Missing Razorpay payment verification fields." });
            }

            const generatedSignature = crypto
                .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
                .update(`${razorpay_order_id}|${razorpay_payment_id}`)
                .digest("hex");
            const received = Buffer.from(razorpay_signature);
            const expected = Buffer.from(generatedSignature);

            if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
                return res.status(400).json({ success: false, message: "Invalid Razorpay payment signature." });
            }

            const db = JSON.parse(await fs.readFile(dbPath, "utf8"));
            db.orders ||= [];
            db.payments ||= [];
            db.webhookEvents ||= [];

            const order = db.orders.find((entry) => entry.id === razorpay_order_id);
            if (!order) {
                return res.status(404).json({ message: "Order not found." });
            }

            const credentials = Buffer.from(
                `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
            ).toString("base64");
            const paymentResponse = await fetch(`https://api.razorpay.com/v1/payments/${razorpay_payment_id}`, {
                headers: {
                    Authorization: `Basic ${credentials}`,
                    "Content-Type": "application/json"
                }
            });
            const razorpayPayment = await paymentResponse.json().catch(() => ({}));

            if (!paymentResponse.ok) {
                return res.status(paymentResponse.status).json({
                    message: "Unable to verify Razorpay payment.",
                    error:
                        razorpayPayment?.error?.description ||
                        razorpayPayment?.error?.reason ||
                        `Razorpay payment API failed with HTTP ${paymentResponse.status}`,
                    razorpayError: razorpayPayment.error
                });
            }

            if (razorpayPayment.order_id !== razorpay_order_id) {
                return res.status(400).json({ success: false, message: "Razorpay payment does not belong to this order." });
            }

            if (razorpayPayment.amount !== order.amount || razorpayPayment.currency !== order.currency) {
                return res.status(400).json({ success: false, message: "Razorpay payment amount does not match this order." });
            }

            if (!["authorized", "captured"].includes(razorpayPayment.status)) {
                return res.status(402).json({
                    success: false,
                    message: `Razorpay payment is ${razorpayPayment.status}.`,
                    payment: razorpayPayment
                });
            }

            const now = new Date().toISOString();
            const isCaptured = razorpayPayment.status === "captured";
            const isAuthorized = razorpayPayment.status === "authorized";

            order.status = isCaptured ? "paid" : "authorized";
            order.razorpayPaymentId = razorpayPayment.id;
            order.razorpayPaymentStatus = razorpayPayment.status;
            order.updatedAt = now;

            if (isCaptured) {
                order.paidAt = order.paidAt || now;
            }

            const payment = {
                id: razorpayPayment.id,
                orderId: razorpayPayment.order_id,
                provider: "razorpay",
                amount: razorpayPayment.amount,
                displayAmount: razorpayPayment.amount / 100,
                currency: razorpayPayment.currency,
                method: razorpayPayment.method || method,
                status: razorpayPayment.status,
                customer: customer || order.customer,
                email: razorpayPayment.email,
                contact: razorpayPayment.contact,
                fee: razorpayPayment.fee,
                tax: razorpayPayment.tax,
                errorCode: razorpayPayment.error_code,
                errorDescription: razorpayPayment.error_description,
                capturedAt: isCaptured ? now : undefined,
                authorizedAt: isAuthorized ? now : undefined,
                razorpaySignature: razorpay_signature,
                razorpayPayment,
                updatedAt: now
            };

            const paymentIndex = db.payments.findIndex((entry) => entry.id === payment.id);
            if (paymentIndex >= 0) {
                db.payments[paymentIndex] = { ...db.payments[paymentIndex], ...payment };
            } else {
                db.payments.push(payment);
            }

            await fs.writeFile(dbPath, `${JSON.stringify(db, null, 2)}\n`, "utf8");

            res.json({
                success: true,
                message: isCaptured
                    ? "Razorpay payment captured and verified successfully."
                    : "Razorpay payment authorized and verified successfully.",
                orderStatus: order.status,
                payment
            });
        } catch (error) {
            res.status(500).json({
                message: "Unable to verify Razorpay payment.",
                error: error.cause?.message || error.message
            });
        }
    });

    return router;
};
