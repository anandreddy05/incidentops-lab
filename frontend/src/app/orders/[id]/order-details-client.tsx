
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

type Order = {
  id: string;
  status: string;
  payment_status: string;
  total_amount: string | number;
  created_at: string;
  items: {
    id: string;
    product_name: string;
    sku: string;
    unit_price: string | number;
    quantity: number;
    subtotal: string | number;
  }[];
};

function formatPrice(value: string | number) {
  return `₹${Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function OrderDetailsClient({
  orderId,
}: {
  orderId: string;
}) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrder() {
      const token = localStorage.getItem("incidentops_access_token");

      if (!token) {
        window.location.href = "/login";
        return;
      }

      try {
        const response = await fetch(`/api/lab/orders/${orderId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const text = await response.text();
        let data: any = {};

        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          data = { detail: text };
        }

        if (response.status === 401) {
          localStorage.removeItem("incidentops_access_token");
          window.location.href = "/login";
          return;
        }

        if (!response.ok) {
          throw new Error(data.detail || "Unable to load order.");
        }

        setOrder(data as Order);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load order."
        );
      } finally {
        setLoading(false);
      }
    }

    loadOrder();
  }, [orderId]);

  if (loading) {
    return (
      <main className="checkout-page">
        <p className="cart-state">Loading order...</p>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="checkout-page">
        <p className="cart-state">{error || "Order not found."}</p>
        <Link href="/orders">View your orders</Link>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="order-confirmation">
        <CheckCircle2 size={46} strokeWidth={1.3} />

        <p className="cart-eyebrow">ORDER DETAILS</p>

        <h1>
          {order.status.toLowerCase() === "confirmed"
            ? "Thank you for your order."
            : "Your order"}
        </h1>

        <p className="order-confirmation-description">
          Order status: {order.status.toLowerCase()}.
          Payment status: {order.payment_status.toLowerCase()}.
        </p>

        <p className="order-confirmation-number">
          Order ID: {order.id}
        </p>

        <div className="order-confirmation-items">
          {order.items.map((item) => (
            <div className="order-confirmation-item" key={item.id}>
              <div>
                <h2>{item.product_name}</h2>
                <p>
                  {item.sku} · Qty {item.quantity}
                </p>
              </div>
              <span>{formatPrice(item.subtotal)}</span>
            </div>
          ))}
        </div>

        <div className="cart-summary-total order-confirmation-total">
          <span>Total</span>
          <span>{formatPrice(order.total_amount)}</span>
        </div>

        <div className="order-confirmation-links">
          <Link href="/orders">
            View all orders
            <ArrowRight size={16} />
          </Link>

          <Link href="/">Continue shopping</Link>
        </div>
      </div>
    </main>
  );
}
