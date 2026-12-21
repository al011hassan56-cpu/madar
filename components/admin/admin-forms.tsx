"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ImagePlus, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  createOrderAction,
  createStageAction,
  removeOrderImageAction,
  updateOrderImageAction,
} from "@/server/actions/admin";
import type { FormActionState } from "@/server/actions/orders";

const INITIAL_STATE: FormActionState = { ok: false };

function ModelImagePicker({
  id,
  label,
  hint,
  pickLabel,
  changeLabel,
  removeLabel,
  disabled,
  resetKey,
}: {
  id: string;
  label: string;
  hint: string;
  pickLabel: string;
  changeLabel: string;
  removeLabel: string;
  disabled?: boolean;
  resetKey?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState<{ name: string; sizeKb: number } | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (resetKey && resetKey > 0) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setFileInfo(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }, [resetKey]);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setFileInfo(null);
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setFileInfo({
      name: file.name,
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
    });
  }

  function handleClear() {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFileInfo(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-navy">
        {label}
      </label>

      <input
        ref={inputRef}
        id={id}
        name="modelImage"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={disabled}
        onChange={handleChange}
        className="sr-only"
      />

      {previewUrl ? (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-navy/15 bg-mist/40 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={fileInfo?.name ?? label}
            className="h-24 w-24 rounded-lg border border-navy/10 bg-white object-cover"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-sm font-semibold text-navy">
              {fileInfo?.name}
            </p>
            <p className="text-xs text-muted-foreground" dir="ltr">
              {fileInfo?.sizeKb} KB
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{changeLabel}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={handleClear}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{removeLabel}</span>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-navy/25 bg-mist/30 px-4 py-6 text-center transition-colors hover:border-navy hover:bg-mist/60 disabled:opacity-50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-navy/10 text-navy">
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold text-navy">{pickLabel}</span>
          <span className="text-xs text-muted-foreground">{hint}</span>
        </button>
      )}
    </div>
  );
}

export function CreateOrderForm({ t }: { t: Dictionary }) {
  const [state, action, pending] = useActionState(
    createOrderAction,
    INITIAL_STATE,
  );
  const [resetCount, setResetCount] = useState(0);

  useEffect(() => {
    if (state.ok && state.success) {
      setResetCount((c) => c + 1);
    }
  }, [state]);

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="ord-code" className="block text-xs font-semibold text-navy">
            {t.admin.codeLabel}
          </label>
          <input
            id="ord-code"
            name="code"
            required
            placeholder="MDR-2026-01"
            disabled={pending}
            className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ord-factory" className="block text-xs font-semibold text-navy">
            {t.admin.factoryLabel}
          </label>
          <input
            id="ord-factory"
            name="factoryName"
            required
            disabled={pending}
            className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ord-city" className="block text-xs font-semibold text-navy">
            {t.admin.cityLabel}
          </label>
          <input
            id="ord-city"
            name="city"
            required
            disabled={pending}
            className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ord-title-ar" className="block text-xs font-semibold text-navy">
            {t.admin.titleArLabel}
          </label>
          <input
            id="ord-title-ar"
            name="titleAr"
            required
            disabled={pending}
            className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ord-title-en" className="block text-xs font-semibold text-navy">
            {t.admin.titleEnLabel}
          </label>
          <input
            id="ord-title-en"
            name="titleEn"
            required
            disabled={pending}
            className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="ord-qty" className="block text-xs font-semibold text-navy">
              {t.admin.qtyLabel}
            </label>
            <input
              id="ord-qty"
              name="targetQuantity"
              type="number"
              min={1}
              step={1}
              required
              disabled={pending}
              className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ord-price" className="block text-xs font-semibold text-navy">
              {t.admin.unitPriceLabel}
            </label>
            <input
              id="ord-price"
              name="unitPrice"
              type="text"
              inputMode="decimal"
              placeholder="150.00"
              required
              disabled={pending}
              className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="ord-desc-ar" className="block text-xs font-semibold text-navy">
            {t.admin.descArLabel}
          </label>
          <textarea
            id="ord-desc-ar"
            name="descriptionAr"
            rows={2}
            required
            disabled={pending}
            className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ord-desc-en" className="block text-xs font-semibold text-navy">
            {t.admin.descEnLabel}
          </label>
          <textarea
            id="ord-desc-en"
            name="descriptionEn"
            rows={2}
            required
            disabled={pending}
            className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
          />
        </div>
      </div>

      <ModelImagePicker
        id="ord-model-image"
        label={t.admin.modelImageLabel}
        hint={t.admin.modelImageHint}
        pickLabel={t.admin.modelImagePick}
        changeLabel={t.admin.modelImageChange}
        removeLabel={t.admin.modelImageRemove}
        disabled={pending}
        resetKey={resetCount}
      />

      {state.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}
      {state.ok && state.success ? (
        <p className="rounded-lg border border-lime bg-lime/20 px-3 py-2 text-xs font-semibold text-navy">
          {t.admin.createOrderSuccess}
        </p>
      ) : null}

      <Button type="submit" variant="primary" disabled={pending}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>{pending ? t.common.loading : t.admin.createOrderBtn}</span>
      </Button>
    </form>
  );
}

export function OrderImageManager({
  orderId,
  imageUrl,
  alt,
  t,
}: {
  orderId: string;
  imageUrl: string | null;
  alt: string;
  t: Dictionary;
}) {
  const [state, action, pending] = useActionState(
    updateOrderImageAction,
    INITIAL_STATE,
  );
  const [resetCount, setResetCount] = useState(0);

  useEffect(() => {
    if (state.ok && state.success) {
      setResetCount((c) => c + 1);
    }
  }, [state]);

  return (
    <div className="space-y-4">
      {imageUrl ? (
        <div className="flex flex-wrap items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={alt}
            className="h-36 w-48 rounded-xl border border-navy/10 bg-mist object-cover"
          />
          <form action={removeOrderImageAction}>
            <input type="hidden" name="orderId" value={orderId} />
            <Button type="submit" variant="outline" size="sm">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.admin.modelImageRemove}</span>
            </Button>
          </form>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t.admin.modelImageEmpty}
        </p>
      )}

      <form action={action} className="space-y-3">
        <input type="hidden" name="orderId" value={orderId} />
        <ModelImagePicker
          id="edit-ord-model-image"
          label={t.admin.modelImageLabel}
          hint={t.admin.modelImageHint}
          pickLabel={imageUrl ? t.admin.modelImageChange : t.admin.modelImagePick}
          changeLabel={t.admin.modelImageChange}
          removeLabel={t.admin.modelImageRemove}
          disabled={pending}
          resetKey={resetCount}
        />
        {state.error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
            {state.error}
          </p>
        ) : null}
        {state.ok && state.success ? (
          <p className="rounded-lg border border-lime bg-lime/20 px-3 py-2 text-xs font-semibold text-navy">
            {state.success}
          </p>
        ) : null}
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{pending ? t.common.loading : t.admin.modelImageSave}</span>
        </Button>
      </form>
    </div>
  );
}

export function CreateStageForm({
  orderId,
  nextSortOrder,
  t,
}: {
  orderId: string;
  nextSortOrder: number;
  t: Dictionary;
}) {
  const [state, action, pending] = useActionState(
    createStageAction,
    INITIAL_STATE,
  );

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          name="sortOrder"
          type="number"
          min={1}
          defaultValue={nextSortOrder}
          required
          aria-label={t.admin.sortOrderLabel}
          className="rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
        <input
          name="titleAr"
          placeholder={t.admin.titleArLabel}
          required
          className="rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
        <input
          name="titleEn"
          placeholder={t.admin.titleEnLabel}
          required
          className="rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          name="descriptionAr"
          placeholder={t.admin.descArLabel}
          required
          className="rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
        <input
          name="descriptionEn"
          placeholder={t.admin.descEnLabel}
          required
          className="rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      {state.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}
      {state.ok && state.success ? (
        <p className="rounded-lg border border-lime bg-lime/20 px-3 py-2 text-xs font-semibold text-navy">
          {state.success}
        </p>
      ) : null}

      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>{pending ? t.common.loading : t.admin.addStageBtn}</span>
      </Button>
    </form>
  );
}
