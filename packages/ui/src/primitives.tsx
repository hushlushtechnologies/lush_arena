"use client";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertTriangle, Check, ChevronDown, Inbox, Loader2, Monitor, Moon, Sun, X, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { Direction, Checkbox as RCheckbox, Dialog as RDialog, DropdownMenu as RMenu, Popover as RPopover, Slot, Switch as RSwitch, Tabs as RTabs, Tooltip as RTooltip } from "radix-ui";
import { createContext, useContext, useId, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { cn } from "./cn";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-[background,border-color,color,transform,opacity] active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0 [&_svg]:size-4",
  { variants: {
    variant: { primary: "gold-fill font-semibold hover:brightness-108", secondary: "border border-transparent bg-elevated text-ink hover:bg-line", onyx: "bg-[#14100a] font-semibold text-champagne hover:bg-black", ghost: "text-muted hover:bg-elevated hover:text-ink", danger: "bg-bad-soft text-bad hover:bg-bad hover:text-bg", link: "h-auto! px-0! text-accent underline-offset-4 hover:underline" },
    size: { sm: "h-9 px-3 text-sm", md: "h-11 px-4 text-[15px]", lg: "h-12 px-6 text-base", icon: "size-11", "icon-md": "size-10", "icon-sm": "size-9" },
  }, defaultVariants: { variant: "primary", size: "md" } },
);
export type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; loading?: boolean };
export function Button({ className, variant, size, asChild, loading, children, disabled, type, ...p }: ButtonProps) {
  if (asChild) return <Slot.Root className={cn(buttonVariants({ variant, size }), className)} {...p}>{children}</Slot.Root>;
  return <button type={type ?? "button"} className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...p}>{loading && <Loader2 className="animate-spin" aria-hidden />}{children}</button>;
}

const control = "w-full rounded-md border border-field bg-card px-3 text-base text-ink placeholder:text-muted transition-colors hover:border-accent-line focus-visible:border-accent focus-visible:outline-offset-0 aria-invalid:border-bad disabled:opacity-60";
const FieldCtx = createContext<{ id: string; describedBy?: string; invalid: boolean } | null>(null);
export function Field({ label, hint, error, children, className }: { label: ReactNode; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <FieldCtx.Provider value={{ id, invalid: Boolean(error), describedBy: error || hint ? `${id}-d` : undefined }}>
      <div className={cn("grid content-start gap-1.5", className)}>
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {children}
        {(error || hint) && <p id={`${id}-d`} role={error ? "alert" : undefined} className={cn("text-[13px]", error ? "text-bad" : "text-muted")}>{error || hint}</p>}
      </div>
    </FieldCtx.Provider>
  );
}
const useField = () => { const f = useContext(FieldCtx); return f ? { id: f.id, "aria-describedby": f.describedBy, "aria-invalid": f.invalid || undefined } : {}; };
export const Input = ({ className, ...p }: ComponentProps<"input">) => <input {...useField()} className={cn(control, "h-11", className)} {...p} />;
export const Textarea = ({ className, ...p }: ComponentProps<"textarea">) => <textarea rows={4} {...useField()} className={cn(control, "py-2.5", className)} {...p} />;
export const Select = ({ className, children, ...p }: ComponentProps<"select">) => (
  <span className={cn("relative block", className)}><select {...useField()} className={cn(control, "h-11 appearance-none pe-9")} {...p}>{children}</select><ChevronDown aria-hidden className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" /></span>
);
export const Switch = (p: ComponentProps<typeof RSwitch.Root>) => (
  <RSwitch.Root {...useField()} {...p} className="inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-field bg-elevated p-0.5 transition-colors data-[state=checked]:border-accent data-[state=checked]:bg-accent">
    <RSwitch.Thumb className="block size-4.5 rounded-full bg-ink transition-transform data-[state=checked]:translate-x-5 data-[state=checked]:bg-bg rtl:data-[state=checked]:-translate-x-5" />
  </RSwitch.Root>
);
export const Checkbox = (p: ComponentProps<typeof RCheckbox.Root>) => (
  <RCheckbox.Root {...p} className={cn("grid size-5 shrink-0 place-items-center rounded-sm border border-field bg-card data-[state=checked]:border-accent data-[state=checked]:bg-accent data-[state=indeterminate]:border-accent data-[state=indeterminate]:bg-accent aria-invalid:border-bad", p.className)}>
    <RCheckbox.Indicator><Check className="size-3.5 text-bg" strokeWidth={3} /></RCheckbox.Indicator>
  </RCheckbox.Root>
);

export const Card = ({ className, ...p }: ComponentProps<"div">) => <div className={cn("rounded-lg border bg-card shadow-card", className)} {...p} />;
const badge = cva("inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-1.5 py-0.5 text-xs font-medium [&_svg]:size-3", { variants: { tone: { neutral: "bg-elevated text-muted", accent: "bg-accent-soft text-accent", gold: "gold-fill font-semibold", ok: "bg-ok-soft text-ok", bad: "bg-bad-soft text-bad", warn: "bg-warn-soft text-warn", info: "bg-info-soft text-info", lacquer: "bg-lacquer/85 text-champagne" } }, defaultVariants: { tone: "neutral" } });
export type Tone = NonNullable<VariantProps<typeof badge>["tone"]>;
export const Badge = ({ className, tone, ...p }: ComponentProps<"span"> & { tone?: Tone }) => <span className={cn(badge({ tone }), className)} {...p} />;
export const Skeleton = ({ className, ...p }: ComponentProps<"div">) => <div aria-hidden className={cn("animate-pulse-soft rounded-md bg-elevated", className)} {...p} />;
export const Progress = ({ value, label, className }: { value: number; label: string; className?: string }) => <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className={cn("h-1.5 overflow-hidden rounded-full bg-elevated", className)}><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>;

export function Empty({ icon: I = Inbox, title, children, action, className }: { icon?: LucideIcon; title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return <div className={cn("grid place-items-center gap-3 rounded-lg border border-dashed border-line-strong px-6 py-14 text-center", className)}><I className="size-7 text-accent" strokeWidth={1.5} aria-hidden /><div className="max-w-sm"><p className="font-display text-lg font-semibold">{title}</p>{children && <p className="mt-1 text-sm text-muted">{children}</p>}</div>{action}</div>;
}
export function Failure({ title, message, retry, retryLabel }: { title: string; message?: string; retry?: () => void; retryLabel?: string }) {
  return <div role="alert" className="grid place-items-center gap-3 rounded-lg border border-bad/40 bg-bad-soft px-6 py-10 text-center"><AlertTriangle className="size-7 text-bad" strokeWidth={1.5} aria-hidden /><div><p className="font-display text-lg font-semibold">{title}</p>{message && <p className="mt-1 text-sm text-muted">{message}</p>}</div>{retry && <Button variant="secondary" size="sm" onClick={retry}>{retryLabel}</Button>}</div>;
}

export const Tabs = RTabs.Root;
export const TabsContent = (p: ComponentProps<typeof RTabs.Content>) => <RTabs.Content {...p} className={cn("mt-5 outline-none", p.className)} />;
export const TabsList = ({ items, label }: { items: { value: string; label: ReactNode }[]; label: string }) => (
  <RTabs.List aria-label={label} className="scroll-none flex gap-1 overflow-x-auto border-b">
    {items.map((t) => <RTabs.Trigger key={t.value} value={t.value} className="-mb-px shrink-0 border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-muted hover:text-ink focus-visible:outline-offset-[-3px] data-[state=active]:border-accent data-[state=active]:text-ink">{t.label}</RTabs.Trigger>)}
  </RTabs.List>
);
/** Single-choice pills, exposed as radio buttons to assistive technology. */
export function Segmented<T extends string>({ value, onChange, items, label, size = "md" }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode; disabled?: boolean }[]; label: string; size?: "sm" | "md" }) {
  const name = useId();
  return <div role="radiogroup" aria-label={label} className="scroll-none inline-flex max-w-full gap-0.5 overflow-x-auto rounded-md border bg-elevated p-0.5">{items.map((i) => (
    <label key={i.value} className={cn("cursor-pointer whitespace-nowrap rounded-[5px] font-medium text-muted transition-colors has-checked:bg-card has-checked:text-accent has-checked:shadow-card has-focus-visible:outline-2 has-focus-visible:outline-accent has-disabled:cursor-not-allowed has-disabled:opacity-45", size === "sm" ? "px-2.5 py-1.5 text-[13px]" : "px-3.5 py-2 text-sm")}>
      <input type="radio" className="sr-only" name={name} checked={value === i.value} disabled={i.disabled} onChange={() => onChange(i.value)} />{i.label}</label>))}</div>;
}

export const Dialog = RDialog.Root; export const DialogTrigger = RDialog.Trigger; export const DialogClose = RDialog.Close;
/** The cursor starts at whatever is marked data-autofocus. On touch screens text fields are left out, so the keyboard does not cover the dialog. */
const startAt = (e: Event) => {
  const mark = (e.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-autofocus]");
  const to = mark?.matches("form") ? mark.querySelector<HTMLElement>("input, textarea, select") : mark;
  if (!to || (to.matches("input, textarea, select") && matchMedia("(pointer: coarse)").matches)) return;
  e.preventDefault(); to.focus();
};
/** `tools` sit beside the close button and `footer` stays in view while the content scrolls. */
export function DialogContent({ title, description, children, className, side, closeLabel = "Close", tools, footer }: { title: string; description?: ReactNode; children: ReactNode; className?: string; side?: "start" | "end"; closeLabel?: string; tools?: ReactNode; footer?: ReactNode }) {
  return (
    <RDialog.Portal>
      <RDialog.Overlay className="fixed inset-0 z-50 animate-fade bg-[var(--scrim)] backdrop-blur-[2px]" />
      <RDialog.Content onOpenAutoFocus={startAt} {...(description ? {} : { "aria-describedby": undefined })} className={cn("fixed z-50 flex flex-col border bg-card shadow-pop outline-none", side ? cn("inset-y-0 w-[min(94vw,34rem)] animate-fade", side === "end" ? "end-0 border-y-0 border-e-0" : "start-0 w-[min(86vw,20rem)] border-y-0 border-s-0") : "inset-x-3 bottom-3 mx-auto max-h-[88dvh] max-w-lg animate-in rounded-xl sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2", className)}>
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
          <div className="min-w-0"><RDialog.Title className="break-words font-display text-lg font-semibold">{title}</RDialog.Title>{description && <RDialog.Description className="mt-0.5 text-sm text-muted">{description}</RDialog.Description>}</div>
          <div className="-me-2 -mt-1 flex shrink-0 items-center gap-1">{tools}<RDialog.Close asChild><Button variant="ghost" size="icon-sm" aria-label={closeLabel}><X /></Button></RDialog.Close></div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="border-t px-5 py-3.5">{footer}</div>}
      </RDialog.Content>
    </RDialog.Portal>
  );
}
export const Menu = RMenu.Root; export const MenuTrigger = RMenu.Trigger;
export const MenuContent = ({ className, ...p }: ComponentProps<typeof RMenu.Content>) => <RMenu.Portal><RMenu.Content align="end" sideOffset={8} collisionPadding={12} {...p} className={cn("z-50 min-w-48 animate-fade rounded-lg border bg-card p-1 shadow-pop", className)} /></RMenu.Portal>;
export const MenuItem = ({ className, ...p }: ComponentProps<typeof RMenu.Item>) => <RMenu.Item {...p} className={cn("flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm outline-none data-disabled:opacity-50 data-highlighted:bg-elevated data-highlighted:text-accent [&_svg]:size-4 [&_svg]:text-muted", className)} />;
export const MenuCheck = ({ children, ...p }: ComponentProps<typeof RMenu.CheckboxItem>) => <RMenu.CheckboxItem {...p} onSelect={(e) => e.preventDefault()} className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-elevated"><span className="grid size-4 place-items-center rounded-sm border border-line-strong"><RMenu.ItemIndicator><Check className="size-3 text-accent" strokeWidth={3} /></RMenu.ItemIndicator></span>{children}</RMenu.CheckboxItem>;
export const MenuLabel = (p: ComponentProps<typeof RMenu.Label>) => <RMenu.Label {...p} className={cn("px-2.5 py-2 text-xs text-muted", p.className)} />;
export const MenuSeparator = () => <RMenu.Separator className="my-1 h-px bg-line" />;
export const Popover = RPopover.Root; export const PopoverTrigger = RPopover.Trigger;
export const PopoverContent = ({ className, ...p }: ComponentProps<typeof RPopover.Content>) => <RPopover.Portal><RPopover.Content align="start" sideOffset={6} collisionPadding={12} {...p} className={cn("z-50 animate-fade rounded-lg border bg-card p-3 shadow-pop outline-none", className)} /></RPopover.Portal>;
export const TooltipProvider = RTooltip.Provider;
export const Tip = ({ label, children, side = "bottom", className }: { label: ReactNode; children: ReactNode; side?: "top" | "bottom" | "left" | "right"; className?: string }) => <RTooltip.Root><RTooltip.Trigger asChild>{children}</RTooltip.Trigger><RTooltip.Portal><RTooltip.Content side={side} sideOffset={6} className={cn("z-[60] animate-fade rounded-md bg-ink px-2 py-1 text-xs font-medium text-bg", className)}>{label}</RTooltip.Content></RTooltip.Portal></RTooltip.Root>;

const none = () => () => {};
/** False on the server and during hydration, true afterwards. */
export const useMounted = () => useSyncExternalStore(none, () => true, () => false);
export function ThemeMenu({ labels, className }: { labels: { title: string; light: string; dark: string; system: string }; className?: string }) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  return (
    <Menu><MenuTrigger asChild><Button variant="ghost" size="icon" aria-label={labels.title} className={cn("size-10", className)}><Sun className="size-5! dark:hidden" /><Moon className="hidden size-5! dark:block" /></Button></MenuTrigger>
      <MenuContent>{([["light", labels.light, Sun], ["dark", labels.dark, Moon], ["system", labels.system, Monitor]] as const).map(([v, l, I]) => <MenuItem key={v} onSelect={() => setTheme(v)} aria-current={mounted && theme === v ? "true" : undefined}><I />{l}{mounted && theme === v && <Check className="ms-auto text-accent!" />}</MenuItem>)}</MenuContent></Menu>
  );
}
/** Small, safe Markdown subset for managed content: headings, lists, bold. Never renders HTML. */
export function Prose({ text }: { text: string }) {
  const bold = (s: string) => s.split(/(\*\*[^*]+\*\*)/).map((p, i) => (p.startsWith("**") ? <strong key={i} className="font-semibold text-ink">{p.slice(2, -2)}</strong> : p));
  return <div className="max-w-[68ch] space-y-4 text-ink/85">{text.split(/\n\n+/).map((b, i) => {
    const lines = b.split("\n");
    const head = lines[0]!.startsWith("## ") ? lines.shift()!.slice(3) : null;
    const list = lines.length > 0 && lines.every((l) => l.startsWith("- "));
    return <div key={i}>{head && <h2 className="mb-2 mt-8 text-xl text-ink">{head}</h2>}{list ? <ul className="list-disc space-y-1.5 ps-5 marker:text-accent">{lines.map((l, j) => <li key={j}>{bold(l.slice(2))}</li>)}</ul> : lines.length > 0 && <p>{lines.map((l, j) => <span key={j}>{j > 0 && <br />}{bold(l)}</span>)}</p>}</div>;
  })}</div>;
}

/** Tells menus, tabs and dialogs which way the page reads. */
export const DirectionProvider = Direction.Provider;
