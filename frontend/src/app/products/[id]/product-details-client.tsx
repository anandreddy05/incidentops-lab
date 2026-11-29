
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Minus, Plus, ShoppingBag } from "lucide-react";

type Product = {
  id: string;
  name: string;
  description: string | null;
  sku: string;
  price: string | number;
  stock_quantity: number;
  category: string;
  image_url: string | null;
  is_active: boolean;
};

export default function ProductDetailsPage({
  productId,
}: {
  productId: string;
}) {
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProduct() {
      try {
        const response = await fetch(
          `/api/lab/products/${productId}`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "This product could not be found."
              : "Unable to load this product."
          );
        }

        const data: Product = await response.json();
        setProduct(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    if (productId) {
      loadProduct();
    }
  }, [productId]);

  async function addToCart() {
    if (!product) return;

    setError("");
    setMessage("");

    const token = localStorage.getItem("incidentops_access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setAdding(true);

    try {
      const response = await fetch("/api/lab/cart/items", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          product_id: product.id,
          quantity,
        }),
      });

      const responseText = await response.text();
      let data: { detail?: string } = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        // Handle non-JSON server responses below.
      }

      if (response.status === 401) {
        localStorage.removeItem("incidentops_access_token");
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not add this product to your cart."
        );
      }

      setMessage("Added to your bag.");
      window.dispatchEvent(new Event("cart-updated"));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return (
      <main className="product-detail-page">
        <p className="product-state">Loading product...</p>
      </main>
    );
  }

  if (error && !product) {
    return (
      <main className="product-detail-page">
        <p className="product-state">{error}</p>
        <Link href="/" className="product-back-link">
          <ArrowLeft size={16} /> Back to shop
        </Link>
      </main>
    );
  }

  if (!product) return null;

  const outOfStock = product.stock_quantity <= 0;

  return (
    <main className="product-detail-page">
      <div className="product-detail-container">
        <Link href="/" className="product-back-link">
          <ArrowLeft size={16} />
          Back to shop
        </Link>

        <div className="product-detail-grid">
          <div className="product-detail-image">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
              />
            ) : (
              <div className="product-image-placeholder">
                Maison Lab
              </div>
            )}
          </div>

          <section className="product-detail-info">
            <p className="product-detail-category">
              {product.category}
            </p>

            <h1>{product.name}</h1>

            <p className="product-detail-price">
              ₹{Number(product.price).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>

            <p className="product-detail-description">
              {product.description ||
                "A considered addition to your everyday essentials."}
            </p>

            <div className="product-detail-meta">
              <p>
                <span>SKU</span>
                <span>{product.sku}</span>
              </p>
              <p>
                <span>Availability</span>
                <span>
                  {outOfStock
                    ? "Out of stock"
                    : `${product.stock_quantity} available`}
                </span>
              </p>
            </div>

            {!outOfStock && (
              <div className="product-quantity-row">
                <span>Quantity</span>

                <div className="product-quantity-control">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1}
                    onClick={() =>
                      setQuantity((current) => Math.max(1, current - 1))
                    }
                  >
                    <Minus size={15} />
                  </button>

                  <span>{quantity}</span>

                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= product.stock_quantity}
                    onClick={() =>
                      setQuantity((current) =>
                        Math.min(product.stock_quantity, current + 1)
                      )
                    }
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              className="product-add-button"
              disabled={outOfStock || adding}
              onClick={addToCart}
            >
              <ShoppingBag size={18} />
              {outOfStock
                ? "Out of stock"
                : adding
                  ? "Adding..."
                  : "Add to bag"}
            </button>

            {message && (
              <p className="product-success-message">{message}</p>
            )}

            {error && (
              <p className="product-error-message">{error}</p>
            )}

            <p className="product-detail-note">
              Thoughtfully selected. Made for everyday living.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
