"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  loginAction,
  registerAction,
  type AuthActionState,
} from "@/server/actions/auth";

const INITIAL_AUTH_STATE: AuthActionState = { ok: false };

export function LoginForm({ t, nextPath }: { t: Dictionary; nextPath?: string }) {
  const [state, action, pending] = useActionState(
    loginAction,
    INITIAL_AUTH_STATE,
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="space-y-4">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      <div className="space-y-1.5">
        <label htmlFor="login-email" className="block text-sm font-medium text-navy">
          {t.auth.identifierLabel} <span className="text-red-600">*</span>
        </label>
        <input
          id="login-email"
          name="email"
          type="text"
          autoComplete="username"
          required
          disabled={pending}
          className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 py-2.5 text-base text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime sm:text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="login-password"
          className="block text-sm font-medium text-navy"
        >
          {t.auth.passwordLabel} <span className="text-red-600">*</span>
        </label>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            disabled={pending}
            className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 pe-11 py-2.5 text-base text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime sm:text-sm"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-navy/60 hover:text-navy"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {state.error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="min-h-[48px] w-full font-bold"
        disabled={pending}
      >
        {pending ? t.common.loading : t.auth.loginBtn}
      </Button>
    </form>
  );
}

export function RegisterForm({ t, nextPath }: { t: Dictionary; nextPath?: string }) {
  const [state, action, pending] = useActionState(
    registerAction,
    INITIAL_AUTH_STATE,
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="space-y-4">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      <div className="space-y-1.5">
        <label htmlFor="reg-name" className="block text-sm font-medium text-navy">
          {t.auth.nameLabel} <span className="text-red-600">*</span>
        </label>
        <input
          id="reg-name"
          name="name"
          type="text"
          autoComplete="name"
          minLength={2}
          required
          disabled={pending}
          className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 py-2.5 text-base text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime sm:text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="reg-email" className="block text-sm font-medium text-navy">
          {t.auth.emailLabel} <span className="text-red-600">*</span>
        </label>
        <input
          id="reg-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          disabled={pending}
          dir="ltr"
          className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 py-2.5 text-base text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime sm:text-sm"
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
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          disabled={pending}
          className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 py-2.5 text-base text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime sm:text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="reg-password"
          className="block text-sm font-medium text-navy"
        >
          {t.auth.passwordLabel} <span className="text-red-600">*</span>
        </label>
        <div className="relative">
          <input
            id="reg-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            minLength={8}
            required
            disabled={pending}
            className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 pe-11 py-2.5 text-base text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime sm:text-sm"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-navy/60 hover:text-navy"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {state.error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="min-h-[48px] w-full font-bold"
        disabled={pending}
      >
        {pending ? t.common.loading : t.auth.registerBtn}
      </Button>
    </form>
  );
}
