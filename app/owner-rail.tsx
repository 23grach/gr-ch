"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function OwnerRail() {
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    void fetch("/api/auth/session")
      .then(async (response) => {
        if (!response.ok) {
          return;
        }
        const body = (await response.json()) as { authenticated?: boolean };
        setAuthenticated(Boolean(body.authenticated));
      })
      .catch(() => {
        setAuthenticated(false);
      });
  }, []);

  if (!authenticated) {
    return null;
  }

  return (
    <button
      type="button"
      className="gr-button-quiet"
      onClick={() => {
        void fetch("/api/auth/logout", { method: "POST" }).then(() => {
          setAuthenticated(false);
          window.dispatchEvent(new Event("grch-session"));
          router.refresh();
        });
      }}
    >
      Log out
    </button>
  );
}
