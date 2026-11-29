
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";

type CartProduct = {
  id: string;
  name: string;
  sku: string;
  price: string | number;
  image_url: string | null;
};

type CartItem = {
  id: string;
  product: CartProduct;
  quantity: number;
  subtotal: string | number;
};

type Cart = {
  id: string;
  items: CartItem[];
  total_items: number;
  total_price: string | number;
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
    return { detail: text || "Unexpected server response." };
  }
}

export default function CartPage() {
  const router = useRouter();

  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingItem, setUpdatingItem] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadCart = useCallback(async () => {
    const token = localStorage.getItem("incidentops_access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setLoading(true);
    setError("");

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
        throw new Error(
          data.detail || "Unable to load your cart."
        );
      }

      setCart(data as Cart);
      window.dispatchEvent(new Event("cart-updated"));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  async function updateQuantity(itemId: string, quantity: number) {
    if (quantity < 1) {
      await removeItem(itemId);
      return;
    }

    const token = localStorage.getItem("incidentops_access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setUpdatingItem(itemId);
    setError("");

    try {
      const response = await fetch(
        `/api/lab/cart/items/${itemId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ quantity }),
        }
      );

      const data = await readResponse(response);

      if (response.status === 401) {
        localStorage.removeItem("incidentops_access_token");
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to update item quantity."
        );
      }

      setCart(data as Cart);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setUpdatingItem(null);
    }
  }

  async function removeItem(itemId: string) {
    const token = localStorage.getItem("incidentops_access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setUpdatingItem(itemId);
    setError("");

    try {
      const response = await fetch(
        `/api/lab/cart/items/${itemId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        localStorage.removeItem("incidentops_access_token");
        router.push("/login");
        return;
      }

      if (!response.ok) {
        const data = await readResponse(response);
        throw new Error(
          data.detail || "Unable to remove this item."
        );
      }
      window.dispatchEvent(new Event("cart-updated"));
      await loadCart();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setUpdatingItem(null);
    }
  }

  if (loading) {
    return (
      <main className="cart-page">
        <p className="cart-state">Loading your bag...</p>
      </main>
    );
  }

  if (!cart) {
    return (
      <main className="cart-page">
        <p className="cart-state">
          {error || "Your cart could not be loaded."}
        </p>
        <button className="cart-retry-button" onClick={loadCart}>
          Try again
        </button>
      </main>
    );
  }

  const isEmpty = cart.items.length === 0;

  return (
    <main className="cart-page">
      <div className="cart-container">
        <Link href="/" className="cart-back-link">
          <ArrowLeft size={16} />
          Continue shopping
        </Link>

        <div className="cart-heading">
          <div>
            <p className="cart-eyebrow">MAISON LAB</p>
            <h1>Your bag</h1>
          </div>

          <p className="cart-item-count">
            {cart.total_items}{" "}
            {cart.total_items === 1 ? "item" : "items"}
          </p>
        </div>

        {error && (
          <p className="cart-error-message">{error}</p>
        )}

        {isEmpty ? (
          <section className="cart-empty">
            <ShoppingBag size={32} strokeWidth={1.2} />
            <h2>Your bag is currently empty</h2>
            <p>Discover something thoughtful for your everyday.</p>
            <Link href="/" className="cart-shop-button">
              Explore the collection
              <ArrowRight size={16} />
            </Link>
          </section>
        ) : (
          <div className="cart-layout">
            <section className="cart-items">
              {cart.items.map((item) => {
                const busy = updatingItem === item.id;

                return (
                  <article className="cart-item" key={item.id}>
                    <div className="cart-item-image">
                      {item.product.image_url ? (
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                        />
                      ) : (
                        <span>Maison Lab</span>
                      )}
                    </div>

                    <div className="cart-item-details">
                      <div className="cart-item-top">
                        <div>
                          <p className="cart-item-sku">
                            {item.product.sku}
                          </p>
                          <h2>{item.product.name}</h2>
                        </div>

                        <p className="cart-item-price">
                          {formatPrice(item.subtotal)}
                        </p>
                      </div>

                      <p className="cart-item-unit-price">
                        {formatPrice(item.product.price)} each
                      </p>

                      <div className="cart-item-actions">
                        <div className="cart-quantity-control">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={busy}
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                          >
                            <Minus size={14} />
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={busy}
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="cart-remove-button"
                          disabled={busy}
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>

                        {busy && (
                          <span className="cart-updating">
                            Updating...
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="cart-summary">
              <h2>Order summary</h2>

              <div className="cart-summary-row">
                <span>Subtotal</span>
                <span>{formatPrice(cart.total_price)}</span>
              </div>

              <div className="cart-summary-row">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="cart-summary-total">
                <span>Total</span>
                <span>{formatPrice(cart.total_price)}</span>
              </div>

              <Link href="/checkout" className="cart-checkout-button">
                Proceed to checkout
                <ArrowRight size={17} />
              </Link>

              <p className="cart-summary-note">
                Shipping and final order details will be confirmed
                during checkout.
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
