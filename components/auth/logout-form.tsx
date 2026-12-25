"use client";

import type { ReactNode } from "react";
import { clearPrivateOfflineData } from "@/lib/offline/store";

type LogoutFormProps = {
  action: () => Promise<void>;
  className?: string;
  children: ReactNode;
};

/**
 * Wraps the server logoutAction so private local offline drafts and non-static
 * Service Worker caches are purged before the session ends.
 */
export function LogoutForm({ action, className, children }: LogoutFormProps) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={() => {
        void clearPrivateOfflineData();
      }}
    >
      {children}
    </form>
  );
}
