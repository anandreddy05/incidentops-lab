
"use client";

import { useCallback, useEffect, useState } from "react";

export default function CartCount() {
  const [count, setCount] = useState(0);

  const refreshCount = useCallback(async () => {
    const token = localStorage.getItem("incidentops_access_token");

    if (!token) {
      setCount(0);
      return;
    }

    try {
      const response = await fetch("/api/lab/cart", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (response.status === 401) {
        localStorage.removeItem("incidentops_access_token");
        setCount(0);
        return;
      }

      if (!response.ok) return;

      const data = await response.json();
      setCount(Number(data.total_items) || 0);
    } catch {
      // Keep the last displayed count if the request fails.
    }
  }, []);

  useEffect(() => {
    refreshCount();

    window.addEventListener("cart-updated", refreshCount);

    return () => {
      window.removeEventListener("cart-updated", refreshCount);
    };
  }, [refreshCount]);

  return <span className="bag-count">{count}</span>;
}
