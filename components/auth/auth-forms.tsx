"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  loginAction,
  registerAction,
  type AuthActionState,
} from "@/server/actions/auth";

const INITIAL_AUTH_STATE: AuthActionState = { ok: false };

export function LoginForm({ t }: { t: Dictionary }) {
  const [state, action, pending] = useActionState(
    loginAction,
    INITIAL_AUTH_STATE,
  );

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="login-email" className="block text-sm font-medium text-navy">
          {t.auth.identifierLabel}
        </label>
        <input
          id="login-email"
          name="email"
          type="text"
          autoComplete="username"
          required
          disabled={pending}
          className="w-full rounded-lg border border-navy/20 bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="login-password"
          className="block text-sm font-medium text-navy"
        >
          {t.auth.passwordLabel}
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={pending}
          className="w-full rounded-lg border border-navy/20 bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      {state.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
        {pending ? t.common.loading : t.auth.loginBtn}
      </Button>
    </form>
  );
}

export function RegisterForm({ t }: { t: Dictionary }) {
  const [state, action, pending] = useActionState(
    registerAction,
    INITIAL_AUTH_STATE,
  );

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="reg-name" className="block text-sm font-medium text-navy">
          {t.auth.nameLabel}
        </label>
        <input
          id="reg-name"
          name="name"
          type="text"
          autoComplete="name"
          minLength={2}
          required
          disabled={pending}
          className="w-full rounded-lg border border-navy/20 bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="reg-email" className="block text-sm font-medium text-navy">
          {t.auth.emailLabel}
        </label>
        <input
          id="reg-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={pending}
          className="w-full rounded-lg border border-navy/20 bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="reg-phone" className="block text-sm font-medium text-navy">
          {t.auth.phoneLabel}
        </label>
        <input
          id="reg-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          disabled={pending}
          className="w-full rounded-lg border border-navy/20 bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="reg-password"
          className="block text-sm font-medium text-navy"
        >
          {t.auth.passwordLabel}
        </label>
        <input
          id="reg-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          disabled={pending}
          className="w-full rounded-lg border border-navy/20 bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      {state.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
        {pending ? t.common.loading : t.auth.registerBtn}
      </Button>
    </form>
  );
}
