
"use client";
import CartCount from "./components/cart-count";
import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
} from "lucide-react";


type Product = {
  id: string;
  name: string;
  description: string | null;
  price: string | number;
  category: string;
  image_url: string | null;
  stock_quantity: number;
};

type ProductResponse = {
  items: Product[];
  total: number;
};

const categories = [
  {
    name: "Everyday Objects",
    label: "Made for daily rituals",
    image:
      "https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Personal Essentials",
    label: "The little things",
    image:
      "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Living Spaces",
    label: "A place to slow down",
    image:
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85",
  },
];

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch("/api/lab/products?limit=100");
        if (!response.ok) throw new Error("Product request failed");

        const data: ProductResponse = await response.json();
        setProducts(data.items);
      } catch {
        // Keep the editorial homepage visible if the API is unavailable.
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.description ?? ""} ${product.category}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <main className="storefront">
      <div className="announcement">
        A little more thoughtful. A little more everyday.
        <ArrowRight size={13} />
      </div>

      <header className="site-header">
        <button className="icon-button mobile-menu" aria-label="Open menu">
          <Menu size={21} />
        </button>

        <nav className="header-links">
          <a href="#shop">Shop</a>
          <a href="#categories">Collections</a>
          <a href="#story">Our story</a>
        </nav>

        <a href="/" className="wordmark">
          maison<span>.</span>lab
        </a>

        <div className="header-actions">
          <label className="header-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                document.getElementById("shop")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              placeholder="Search"
              aria-label="Search products"
            />
          </label>

          <a href="/account" className="account-link">
            Account
          </a>

          <a href="/cart" className="bag-link" aria-label="Shopping bag">
            <ShoppingBag size={19} />
            <span>Bag</span>
            <CartCount />
          </a>
        </div>
      </header>

      <section className="hero">
        <div className="hero-image">
          <div className="hero-image-overlay" />
          <div className="hero-content">
            <p className="eyebrow hero-eyebrow">
              <Sparkles size={13} />
              The art of everyday
            </p>

            <h1>
              Find joy in
              <br />
              the <em>little things.</em>
            </h1>

            <p className="hero-description">
              Objects with purpose. Pieces with personality.
              A collection made to bring a little more meaning
              to the everyday.
            </p>

            <a href="#shop" className="hero-button">
              Explore the collection
              <ArrowRight size={16} />
            </a>
          </div>

          <div className="hero-bottom">
            <span>Thoughtfully selected · 01 / 03</span>
            <a href="#categories">
              Discover more <ArrowDown size={14} />
            </a>
          </div>
        </div>

        <div className="hero-note">
          <span>01</span>
          <p>Less, but better.</p>
        </div>
      </section>

      <section className="intro-section">
        <p className="eyebrow">A considered collection</p>
        <h2>
          Good things don’t need
          <br />
          to be <em>complicated.</em>
        </h2>
        <p className="intro-copy">
          We believe the things you live with should make
          life feel a little more beautiful. Simple forms,
          honest materials, and details worth noticing.
        </p>
      </section>

      <section id="categories" className="category-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Explore by feeling</p>
            <h2>Find your <em>everyday.</em></h2>
          </div>
          <a href="#shop" className="text-link">
            View all collections <ArrowUpRight size={15} />
          </a>
        </div>

        <div className="category-grid">
          {categories.map((category, index) => (
            <a
              href="#shop"
              className={`category-card category-card-${index + 1}`}
              key={category.name}
            >
              <img src={category.image} alt={category.name} />
              <div className="category-shade" />
              <div className="category-info">
                <span>{category.label}</span>
                <h3>{category.name}</h3>
                <span className="category-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section id="shop" className="products-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">The good stuff</p>
            <h2>
              Things we <em>love.</em>
            </h2>
          </div>
          <span className="product-count">
            {loading ? "Finding your favorites..." : `${products.length} pieces`}
          </span>
        </div>

        {loading ? (
          <div className="product-empty">
            <div className="loading-dot" />
            <p>Curating the collection...</p>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <a
                  href={`/products/${product.id}`}
                  className="product-image"
                >
                  {product.image_url ? (
                    <img src={product.image_url} alt={product.name} />
                  ) : (
                    <div className="product-placeholder">
                      <ShoppingBag size={35} />
                    </div>
                  )}
                  <span className="product-category">{product.category}</span>
                  <button
                    className="product-heart"
                    aria-label={`Save ${product.name}`}
                    onClick={(event) => event.preventDefault()}
                  >
                    <Heart size={17} />
                  </button>
                </a>

                <div className="product-details">
                  <div>
                    <h3>{product.name}</h3>
                    <p>{product.description}</p>
                  </div>
                  <strong>₹{Number(product.price).toFixed(2)}</strong>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="product-empty">
            <span className="empty-symbol">✳</span>
            <p className="eyebrow">A little patience</p>
            <h3>
              Something lovely
              <br />
              is on its way.
            </h3>
            <p>
              {search
                ? "Nothing matches your search just yet. Try another word."
                : "We're putting the finishing touches on our first collection."}
            </p>
            {search && (
              <button className="text-link" onClick={() => setSearch("")}>
                Clear search <ArrowRight size={15} />
              </button>
            )}
          </div>
        )}
      </section>

      <section id="story" className="story-section">
        <div className="story-image">
          <img
            src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=85"
            alt="A thoughtfully designed living space"
          />
        </div>

        <div className="story-content">
          <p className="eyebrow">A slower kind of shopping</p>
          <h2>
            Keep what
            <br />
            <em>matters.</em>
          </h2>
          <p>
            In a world that moves quickly, we make room for
            things that last. We look for thoughtful design,
            everyday usefulness, and the quiet pleasure of
            something made well.
          </p>
          <a href="#categories" className="text-link">
            Get to know us <ArrowRight size={15} />
          </a>
        </div>
      </section>

      <section className="newsletter-section">
        <p className="eyebrow">A note from us</p>
        <h2>
          Good things,
          <br />
          <em>occasionally.</em>
        </h2>
        <p>
          New finds, thoughtful ideas, and little things
          worth sharing. No noise.
        </p>
        <form
          className="newsletter-form"
          onSubmit={(event) => event.preventDefault()}
        >
          <input type="email" placeholder="Your email address" />
          <button type="submit" aria-label="Subscribe">
            <ArrowRight size={18} />
          </button>
        </form>
        <span className="newsletter-note">
          By subscribing, you agree to receive occasional updates.
        </span>
      </section>

      <footer className="site-footer">
        <div className="footer-top">
          <a href="/" className="wordmark footer-wordmark">
            maison<span>.</span>lab
          </a>
          <p>Make room for the good things.</p>
          <a href="#top" className="back-to-top">
            Back to top <ArrowUpRight size={15} />
          </a>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Maison Lab · IncidentOps demo store</span>
          <div>
            <a href="/orders">Orders</a>
            <a href="/account">Account</a>
            <a href="#story">About</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
