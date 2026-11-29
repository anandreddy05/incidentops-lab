
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Package,
  ShoppingBag,
  UserRound,
  LogOut,
} from "lucide-react";

type User = {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
};

export default function AccountPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAccount() {
      const token = localStorage.getItem("incidentops_access_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch("/api/lab/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        if (response.status === 401) {
          localStorage.removeItem("incidentops_access_token");
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load account.");
        }

        const data = await response.json();
        setUser(data as User);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    loadAccount();
  }, [router]);

  function logout() {
    localStorage.removeItem("incidentops_access_token");
    window.dispatchEvent(new Event("cart-updated"));
    router.push("/login");
  }

  if (loading) {
    return (
      <main className="account-page">
        <p className="cart-state">Loading your account...</p>
      </main>
    );
  }

  return (
    <main className="account-page">
      <div className="account-container">
        <Link href="/" className="cart-back-link">
          <ArrowLeft size={16} />
          Continue shopping
        </Link>

        <div className="account-heading">
          <p className="cart-eyebrow">MAISON LAB</p>
          <h1>Your account</h1>
          <p>Manage your account and purchases.</p>
        </div>

        {user ? (
          <section className="account-profile">
            <div className="account-profile-icon">
              <UserRound size={25} strokeWidth={1.3} />
            </div>

            <div>
              <h2>{user.full_name}</h2>
              <p>{user.email}</p>
            </div>
          </section>
        ) : (
          <p className="account-error">
            We couldn't load your account details.
          </p>
        )}

        <div className="account-links">
          <Link href="/orders" className="account-link-card">
            <div className="account-link-icon">
              <Package size={22} strokeWidth={1.3} />
            </div>

            <div className="account-link-content">
              <h2>My Orders</h2>
              <p>View your order history and purchase details.</p>
            </div>

            <ArrowRight size={18} />
          </Link>

          <Link href="/cart" className="account-link-card">
            <div className="account-link-icon">
              <ShoppingBag size={22} strokeWidth={1.3} />
            </div>

            <div className="account-link-content">
              <h2>My Bag</h2>
              <p>Review the items in your shopping bag.</p>
            </div>

            <ArrowRight size={18} />
          </Link>
        </div>

        <button
          type="button"
          className="account-logout-button"
          onClick={logout}
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </main>
  );
}
