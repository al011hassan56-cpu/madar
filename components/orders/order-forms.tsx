"use client";

import { useActionState } from "react";
import { CalendarCheck, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  createParticipationAction,
  type FormActionState,
} from "@/server/actions/orders";
import { createAttendanceRequestAction } from "@/server/actions/attendance";

const INITIAL_STATE: FormActionState = { ok: false };

export function ParticipationForm({
  orderId,
  t,
  disabled = false,
}: {
  orderId: string;
  t: Dictionary;
  disabled?: boolean;
}) {
  const [state, action, pending] = useActionState(
    createParticipationAction,
    INITIAL_STATE,
  );

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orderId" value={orderId} />

      <div className="space-y-1.5">
        <label
          htmlFor="part-qty"
          className="block text-sm font-medium text-navy"
        >
          {t.orders.quantityLabel}
        </label>
        <input
          id="part-qty"
          name="quantity"
          type="number"
          min={1}
          step={1}
          required
          disabled={disabled || pending}
          className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="part-notes"
          className="block text-sm font-medium text-navy"
        >
          {t.orders.notesLabel}
        </label>
        <textarea
          id="part-notes"
          name="notes"
          rows={2}
          maxLength={500}
          disabled={disabled || pending}
          className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      {state.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      {state.ok && state.success ? (
        <p className="rounded-lg border border-lime bg-lime/20 px-3 py-2 text-xs font-semibold text-navy">
          {t.orders.participateSuccess}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        className="w-full"
        disabled={disabled || pending}
      >
        <Layers className="h-4 w-4" aria-hidden="true" />
        <span>{pending ? t.common.loading : t.orders.participateBtn}</span>
      </Button>
    </form>
  );
}

export function AttendanceRequestForm({
  orderId,
  t,
}: {
  orderId: string;
  t: Dictionary;
}) {
  const [state, action, pending] = useActionState(
    createAttendanceRequestAction,
    INITIAL_STATE,
  );

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orderId" value={orderId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="att-date"
            className="block text-sm font-medium text-navy"
          >
            {t.orders.attendanceDateLabel}
          </label>
          <input
            id="att-date"
            name="requestedDate"
            type="date"
            required
            disabled={pending}
            className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="att-count"
            className="block text-sm font-medium text-navy"
          >
            {t.orders.attendeesCountLabel}
          </label>
          <input
            id="att-count"
            name="attendeesCount"
            type="number"
            min={1}
            max={20}
            defaultValue={1}
            required
            disabled={pending}
            className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="att-purpose"
          className="block text-sm font-medium text-navy"
        >
          {t.orders.attendancePurposeLabel}
        </label>
        <textarea
          id="att-purpose"
          name="purpose"
          rows={2}
          minLength={5}
          maxLength={500}
          required
          disabled={pending}
          className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      {state.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      {state.ok && state.success ? (
        <p className="rounded-lg border border-lime bg-lime/20 px-3 py-2 text-xs font-semibold text-navy">
          {t.orders.attendanceSuccess}
        </p>
      ) : null}

      <Button type="submit" variant="accent" className="w-full" disabled={pending}>
        <CalendarCheck className="h-4 w-4" aria-hidden="true" />
        <span>{pending ? t.common.loading : t.orders.attendanceBtn}</span>
      </Button>
    </form>
  );
}
