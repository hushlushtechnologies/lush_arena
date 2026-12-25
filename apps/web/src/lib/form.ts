"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, type DefaultValues, type FieldValues, type Path } from "react-hook-form";
import type { z } from "zod";
import { ApiFailure, useErrorText } from "./api";

/**
 * Forms share the API's own validation rules. Errors appear after a field is left or the form is sent,
 * clear as soon as they are fixed, and focus moves to the first problem.
 */
export function useZodForm<S extends z.ZodType<FieldValues, FieldValues>>(schema: S, defaultValues: DefaultValues<z.input<S>>) {
  const v = useTranslations("validation");
  const text = useErrorText();
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  // zod 4 and the resolver disagree on a generic that has no runtime effect.
  const form = useForm<z.input<S>, unknown, z.output<S>>({ resolver: zodResolver(schema as never) as never, defaultValues, mode: "onTouched" });
  const err = (name: Path<z.input<S>>) => { const m = form.getFieldState(name, form.formState).error?.message; return m ? (v.has(m as never) ? v(m as never) : v("invalid")) : null; };
  const submit = (fn: (d: z.output<S>) => Promise<void>) => form.handleSubmit(async (d) => {
    setFailure(null);
    try { await fn(d); } catch (e) {
      const f = e as ApiFailure;
      const fields = Object.entries(f.fields ?? {});
      fields.forEach(([k, m], i) => form.setError(k as Path<z.input<S>>, { message: m }, { shouldFocus: i === 0 }));
      if (!fields.length) setFailure(f);
    }
  });
  return { ...form, err, submit, failure, failureText: failure ? text(failure) : null, busy: form.formState.isSubmitting };
}
