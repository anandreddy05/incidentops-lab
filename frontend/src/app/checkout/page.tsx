
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ShoppingBag } from "lucide-react";

type CartItem = {
  id: string;
  product: {
    id: string;
    name: string;
    sku: string;
    price: string | number;
    image_url: string | null;
  };
  quantity: number;
  subtotal: string | number;
};

type Cart = {
  items: CartItem[];
  total_items: number;
  total_price: string | number;
};

type Order = {
  id: string;
  status: string;
  payment_status: string;
  total_amount: string | number;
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

async function readResponse(response: Response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

export default function CheckoutPage() {
  const router = useRouter();

  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");

  const loadCart = useCallback(async () => {
    const token = localStorage.getItem("incidentops_access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const response = await fetch("/api/lab/cart", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const data = await readResponse(response);

      if (response.status === 401) {
        localStorage.removeItem("incidentops_access_token");
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load cart.");
      }

      setCart(data as Cart);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load cart."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  async function placeOrder() {
    const token = localStorage.getItem("incidentops_access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setPlacingOrder(true);
    setError("");

    try {
      const response = await fetch("/api/lab/orders/checkout", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await readResponse(response);

      if (response.status === 401) {
        localStorage.removeItem("incidentops_access_token");
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.detail || "Checkout failed.");
      }

      const order = data as Order;

      window.dispatchEvent(new Event("cart-updated"));

      router.push(`/orders/${order.id}?placed=1`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Checkout failed."
      );
    } finally {
      setPlacingOrder(false);
    }
  }

  if (loading) {
    return (
      <main className="checkout-page">
        <p className="cart-state">Loading checkout...</p>
      </main>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <main className="checkout-page">
        <div className="checkout-empty">
          <ShoppingBag size={30} />
          <h1>Your bag is empty</h1>
          <Link href="/">Return to shop</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="checkout-container">
        <Link href="/cart" className="cart-back-link">
          <ArrowLeft size={16} />
          Back to bag
        </Link>

        <div className="checkout-heading">
          <p className="cart-eyebrow">MAISON LAB</p>
          <h1>Review your order</h1>
          <p>
            Check your items before placing your demo order.
          </p>
        </div>

        <div className="checkout-layout">
          <section className="checkout-items">
            {cart.items.map((item) => (
              <article className="checkout-item" key={item.id}>
                <div className="checkout-item-image">
                  {item.product.image_url ? (
                    <img
                      src={item.product.image_url}
                      alt={item.product.name}
                    />
                  ) : (
                    <span>Maison Lab</span>
                  )}
                </div>

                <div className="checkout-item-info">
                  <h2>{item.product.name}</h2>
                  <p>{item.product.sku}</p>
                  <p>Quantity: {item.quantity}</p>
                </div>

                <span className="checkout-item-price">
                  {formatPrice(item.subtotal)}
                </span>
              </article>
            ))}
          </section>

          <aside className="cart-summary">
            <h2>Order summary</h2>

            <div className="cart-summary-row">
              <span>Items</span>
              <span>{cart.total_items}</span>
            </div>

            <div className="cart-summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(cart.total_price)}</span>
            </div>

            <div className="cart-summary-row">
              <span>Shipping</span>
              <span>Not charged in demo</span>
            </div>

            <div className="cart-summary-total">
              <span>Total</span>
              <span>{formatPrice(cart.total_price)}</span>
            </div>

            <button
              className="cart-checkout-button checkout-place-button"
              disabled={placingOrder}
              onClick={placeOrder}
            >
              {placingOrder ? "Placing order..." : "Place demo order"}
              {!placingOrder && <ArrowRight size={17} />}
            </button>

            <p className="cart-summary-note">
              Demo checkout uses simulated payment. No real payment
              will be collected.
            </p>

            {error && <p className="cart-error-message">{error}</p>}
          </aside>
        </div>
      </div>
    </main>
  );
}
