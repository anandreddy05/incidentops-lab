
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

type Order = {
  id: string;
  status: string;
  payment_status: string;
  total_amount: string | number;
  created_at: string;
  items: {
    id: string;
    product_name: string;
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

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadOrders() {
      const token = localStorage.getItem("incidentops_access_token");

      if (!token) {
        window.location.href = "/login";
        return;
      }

      try {
        const response = await fetch("/api/lab/orders", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const text = await response.text();
        let data: any = [];

        try {
          data = text ? JSON.parse(text) : [];
        } catch {
          data = { detail: text };
        }

        if (response.status === 401) {
          localStorage.removeItem("incidentops_access_token");
          window.location.href = "/login";
          return;
        }

        if (!response.ok) {
          throw new Error(data.detail || "Unable to load orders.");
        }

        setOrders(data as Order[]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load orders."
        );
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, []);

  return (
    <main className="checkout-page">
      <div className="orders-container">
        <Link href="/" className="cart-back-link">
          <ArrowLeft size={16} />
          Continue shopping
        </Link>

        <div className="checkout-heading">
          <p className="cart-eyebrow">MAISON LAB</p>
          <h1>Your orders</h1>
          <p>Your purchase history.</p>
        </div>

        {loading && <p className="cart-state">Loading orders...</p>}

        {!loading && error && (
          <p className="cart-error-message">{error}</p>
        )}

        {!loading && !error && orders.length === 0 && (
          <div className="cart-empty">
            <h2>No orders yet</h2>
            <p>Your completed purchases will appear here.</p>
            <Link href="/" className="cart-shop-button">
              Explore the collection
              <ArrowRight size={16} />
            </Link>
          </div>
        )}

        {!loading && !error && orders.length > 0 && (
          <div className="orders-list">
            {orders.map((order) => (
              <Link
                href={`/orders/${order.id}`}
                className="order-history-card"
                key={order.id}
              >
                <div className="order-history-top">
                  <div>
                    <p className="order-history-label">ORDER</p>
                    <h2>{order.id.slice(0, 8).toUpperCase()}</h2>
                  </div>

                  <span className="order-history-status">
                    {order.status.toLowerCase()}
                  </span>
                </div>

                <p className="order-history-date">
                  {new Date(order.created_at).toLocaleDateString("en-IN", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>

                <div className="order-history-bottom">
                  <span>
                    {order.items.length}{" "}
                    {order.items.length === 1 ? "product" : "products"}
                  </span>

                  <strong>{formatPrice(order.total_amount)}</strong>

                  <ArrowRight size={16} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
