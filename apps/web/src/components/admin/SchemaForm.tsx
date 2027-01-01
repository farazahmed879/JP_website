"use client";

import { createContext, useContext, useId, useRef, useState } from "react";
import { isLucideSrc, lucideEntryFromSrc } from "@/components/ui/LucideIcon";
import { Select } from "@/components/ui/Select";
import { cx } from "@/lib/cx";
import { ImageThumb } from "./ImageThumb";
import {
  MediaPicker,
  type MediaPickerKind,
  type MediaPickerTab,
  type PickedImage,
} from "./MediaPicker";
import { LucideIconColors } from "./page-builder/LucideIconColors";
import { NumericInput } from "./page-builder/NumericInput";
import { Button, confirmDialog } from "./ui";

/**
 * A form generated from a JSON Schema (made on the server from the shared Zod schemas with
 * z.toJSONSchema). One renderer covers every section type, the menus and the collections, so a new
 * field in a schema shows up in the admin without writing form code. The API validates on save and
 * its errors ("sections.3.heading": "...") are shown next to the matching field.
 */

export type JsonSchema = {
  type?: string | string[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  oneOf?: JsonSchema[];
  anyOf?: JsonSchema[];
  enum?: (string | number | null)[];
  const?: unknown;
  default?: unknown;
  pattern?: string;
  /** From .describe() in @jp/schemas: shown under the field as help text. */
  description?: string;
  minimum?: number;
  maximum?: number;
  /** From themeImage*() in @jp/schemas: the theme picture shown while the field is empty. */
  themeDefault?: string;
  themeDefaultField?: string;
  themeDefaults?: Record<string, string>;
  themeDefaultList?: string[];
  /** From `multiline` in @jp/schemas: "\n" becomes a line break on the site. */
  multiline?: boolean;
  /** From `rich` in @jp/schemas: supports **highlight**, *italic*, __underline__, and line breaks. */
  rich?: boolean;
};

type Value = unknown;
type Obj = Record<string, Value>;

// ---------- context: errors + image picker ----------

type PickImageOptions = {
  kind?: MediaPickerKind;
  replacing?: boolean;
  initialTab?: MediaPickerTab;
};

type PickerRequest = {
  done: (img: PickedImage) => void;
  kind: MediaPickerKind;
  replacing: boolean;
  initialTab?: MediaPickerTab;
};

type FormContext = {
  errors: Record<string, string>;
  pageColors: readonly string[];
  pickImage: (done: (img: PickedImage) => void, opts?: PickImageOptions) => void;
};
const Ctx = createContext<FormContext>({ errors: {}, pageColors: [], pickImage: () => {} });

export function SchemaFormProvider({
  errors,
  pageColors = [],
  children,
}: {
  errors: Record<string, string>;
  pageColors?: readonly string[];
  children: React.ReactNode;
}) {
  const [req, setReq] = useState<PickerRequest | null>(null);
  return (
    <Ctx.Provider
      value={{
        errors,
        pageColors,
        pickImage: (done, opts) =>
          setReq({
            done,
            kind: opts?.kind ?? "image",
            replacing: opts?.replacing ?? false,
            initialTab: opts?.initialTab,
          }),
      }}
    >
      {children}
      <MediaPicker
        open={req !== null}
        kind={req?.kind ?? "image"}
        replacing={req?.replacing ?? false}
        initialTab={req?.initialTab}
        onClose={() => setReq(null)}
        onPick={(img) => {
          req?.done(img);
          setReq(null);
        }}
      />
    </Ctx.Provider>
  );
}

// ---------- labels and helpers ----------

/** Fields that set layout/styling: kept under "Advanced" so editors rarely touch them. */
const ADVANCED = new Set([
  "variant",
  "className",
  "boxClass",
  "infoClass",
  "size",
  "column",
  "sectionHeight",
  "rowHeight",
  "itemTag",
  "wrapperClass",
  "alignCenter",
  "animate",
  "fullWidthText",
  "dark",
  "bold",
]);

const LABELS: Record<string, string> = {
  href: "Link",
  pdfUrl: "PDF link",
  eyebrow: "Small heading (above the title)",
  subheading: "Body copy",
  ogImage: "Social sharing image",
  seo: "Search & social",
  megaMenu: "Opens mega-menu",
  popup: "Opens popup form",
  mainNav: "Main menu",
  servicesMenu: "Services mega-menu",
  productsMenu: "Products mega-menu",
  copyrightName: "Copyright name",
  hidden: "Hidden on the site",
  slider: "Slider & logo size",
  background: "Background picture",
  photo: "Side picture",
  benefitIcon: "Benefit icon",
  itemIcon: "Checklist icon",
  secondsPerLogo: "Speed on desktop (seconds per logo)",
  mobileSecondsPerLogo: "Speed on phones (seconds per logo)",
  logoHeight: "Logo size on desktop (max height, px)",
  mobileLogoHeight: "Logo size on phones (max height, px)",
};

const HINTS: Record<string, string> = {
  href: "A page path like /services, an anchor like #contact, or a full https:// address.",
  pdfUrl: "A site path like /uploads/file.pdf or a full https:// address.",
  title: "",
  description: "",
};

export function humanize(key: string) {
  if (LABELS[key]) return LABELS[key];
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const plain = (s: string) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

/** Short text to name a list item: its title, heading, label... */
export function summarize(value: Value): string {
  if (typeof value === "string") return plain(value).slice(0, 70);
  if (Array.isArray(value)) return value.length ? summarize(value[0]) : "";
  if (value && typeof value === "object") {
    const o = value as Obj;
    for (const k of [
      "title",
      "question",
      "heading",
      "label",
      "name",
      "client",
      "text",
      "eyebrow",
      "value",
    ]) {
      if (typeof o[k] === "string" && o[k]) return plain(o[k] as string).slice(0, 70);
    }
    if (o.image && typeof o.image === "object") return summarize((o.image as Obj).alt ?? "");
  }
  return "";
}

const typeOf = (s: JsonSchema) => (Array.isArray(s.type) ? s.type[0] : s.type);

export function isImageSchema(s: JsonSchema) {
  const p = s.properties;
  return !!p && "src" in p && "width" in p && "height" in p;
}

/** A blank value that has the right shape for a schema (used when adding an item or section). */
export function defaultFor(s: JsonSchema): Value {
  if (s.const !== undefined) return s.const;
  if (s.default !== undefined) return structuredClone(s.default);
  const variants = s.oneOf ?? s.anyOf;
  if (variants) return defaultFor(variants[0]!);
  if (s.enum) return s.enum[0];
  switch (typeOf(s)) {
    case "object": {
      const out: Obj = {};
      for (const key of s.required ?? []) out[key] = defaultFor(s.properties![key]!);
      if (isImageSchema(s)) return { src: "", width: 1, height: 1 };
      return out;
    }
    case "array":
      return [];
    case "string":
      return "";
    case "boolean":
      return false;
    case "integer":
    case "number":
      return 0;
    default:
      return null;
  }
}

function errorsUnder(errors: Record<string, string>, path: string) {
  const prefix = path ? path + "." : "";
  return Object.keys(errors).filter((k) => k === path || k.startsWith(prefix)).length;
}

// ---------- the renderer ----------

type FieldProps = {
  schema: JsonSchema;
  value: Value;
  onChange: (value: Value) => void;
  /** Error path, e.g. "sections.3.slides.0.title". */
  path: string;
  name: string;
  label?: string;
  optional?: boolean;
  /** The object this field belongs to (a theme picture can depend on a sibling field). */
  parent?: Obj;
};

export function SchemaField(props: FieldProps) {
  const { schema } = props;
  const variants = schema.oneOf ?? schema.anyOf;
  if (variants) {
    const current = variants.find(
      (v) => v.properties?.type?.const === (props.value as Obj | undefined)?.type,
    );
    return current ? <SchemaField {...props} schema={current} /> : <JsonField {...props} />;
  }
  if (schema.const !== undefined) return null;
  if (isImageSchema(schema)) return <ImageField {...props} />;
  if (props.name === "paragraphs" && typeOf(schema) === "array") {
    return <ParagraphsField key={props.path} {...props} />;
  }
  switch (typeOf(schema)) {
    case "object":
      return <ObjectField {...props} />;
    case "array":
      return <ArrayField {...props} />;
    case "boolean":
      return <BooleanField {...props} />;
    case "integer":
    case "number":
      return <NumberField {...props} />;
    case "string":
      return schema.enum ? <EnumField {...props} /> : <StringField {...props} />;
    default:
      return <JsonField {...props} />;
  }
}

/** Fields of an object; `skip` hides keys the caller shows elsewhere (id, type, hidden). */
export function ObjectFields({
  schema,
  value,
  onChange,
  path,
  skip = [],
}: {
  schema: JsonSchema;
  value: Value;
  onChange: (value: Obj) => void;
  path: string;
  skip?: string[];
}) {
  const obj = (value && typeof value === "object" ? value : {}) as Obj;
  const required = new Set(schema.required ?? []);
  const keys = Object.keys(schema.properties ?? {}).filter(
    (k) => k !== "id" && !skip.includes(k) && schema.properties![k]!.const === undefined,
  );
  const set = (key: string, v: Value) => {
    const next = { ...obj };
    if (v === undefined) delete next[key];
    else next[key] = v;
    onChange(next);
  };
  const render = (key: string) => (
    <SchemaField
      key={key}
      schema={schema.properties![key]!}
      value={obj[key]}
      onChange={(v) => set(key, v)}
      path={path ? `${path}.${key}` : key}
      name={key}
      optional={!required.has(key)}
      parent={obj}
    />
  );
  const basic = keys.filter((k) => !ADVANCED.has(k));
  const advanced = keys.filter((k) => ADVANCED.has(k));
  return (
    <>
      {basic.map(render)}
      {advanced.length > 0 && (
        <details className="adm-advanced">
          <summary>Advanced (layout)</summary>
          <p className="adm-hint">
            These change how the section is laid out. Usually leave them as they are.
          </p>
          {advanced.map(render)}
        </details>
      )}
    </>
  );
}

function ObjectField({ schema, value, onChange, path, name, label }: FieldProps) {
  const { errors } = useContext(Ctx);
  const count = errorsUnder(errors, path);
  return (
    <fieldset className={cx("adm-group", count > 0 && "adm-group--error")}>
      <legend>{label ?? humanize(name)}</legend>
      <ObjectFields schema={schema} value={value} onChange={onChange} path={path} />
    </fieldset>
  );
}

function ArrayField({ schema, value, onChange, path, name, label }: FieldProps) {
  const { errors } = useContext(Ctx);
  const list = Array.isArray(value) ? value : [];
  const itemSchema = schema.items ?? {};
  const title = label ?? humanize(name);
  const simple = typeOf(itemSchema) === "string" && !itemSchema.enum;
  const [open, setOpen] = useState<Set<number>>(() => new Set(list.length <= 1 ? [0] : []));

  const update = (next: Value[]) => onChange(next);
  const move = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    update(next);
    setOpen((o) => swapIn(o, i, j));
  };
  const remove = async (i: number) => {
    const noun = simple ? "line" : "item";
    if (
      !(await confirmDialog({
        title: `Remove this ${noun}?`,
        confirmLabel: "Remove",
        tone: "danger",
      }))
    )
      return;
    update(list.filter((_, k) => k !== i));
    setOpen((o) => new Set([...o].filter((k) => k !== i).map((k) => (k > i ? k - 1 : k))));
  };
  const add = () => {
    update([...list, defaultFor(itemSchema)]);
    setOpen((o) => new Set(o).add(list.length));
  };
  const toggle = (i: number) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  const errorHere = errors[path];

  return (
    <fieldset
      className={cx("adm-group adm-list", errorsUnder(errors, path) > 0 && "adm-group--error")}
    >
      <legend>
        {title} <span className="adm-count">{list.length}</span>
      </legend>
      {errorHere && <small className="adm-error">{errorHere}</small>}
      {list.map((item, i) => {
        const itemPath = `${path}.${i}`;
        const itemErrors = errorsUnder(errors, itemPath);
        const controls = (
          <span className="adm-itemtools">
            <button
              type="button"
              onClick={() => move(i, -1)}
              disabled={i === 0}
              aria-label="Move up"
              title="Move up"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => move(i, 1)}
              disabled={i === list.length - 1}
              aria-label="Move down"
              title="Move down"
            >
              ↓
            </button>
            <button type="button" onClick={() => remove(i)} aria-label="Remove" title="Remove">
              ✕
            </button>
          </span>
        );
        if (simple) {
          return (
            <div key={i} className="adm-simpleitem">
              <SchemaField
                schema={itemSchema}
                value={item}
                onChange={(v) => update(list.map((x, k) => (k === i ? v : x)))}
                path={itemPath}
                name={name}
                label={`${title} ${i + 1}`}
              />
              <span className="adm-itemtools">
                <button type="button" onClick={() => remove(i)} aria-label="Remove" title="Remove">
                  ✕
                </button>
              </span>
            </div>
          );
        }
        const isOpen = open.has(i);
        return (
          <div
            key={i}
            className={cx("adm-item", isOpen && "is-open", itemErrors > 0 && "adm-item--error")}
          >
            <div className="adm-item__head">
              <button
                type="button"
                className="adm-item__toggle"
                onClick={() => toggle(i)}
                aria-expanded={isOpen}
              >
                <span className="adm-item__num">{i + 1}</span>
                <span className="adm-item__label">{summarize(item) || `${title} ${i + 1}`}</span>
                {itemErrors > 0 && (
                  <span className="adm-badge adm-badge--red">{itemErrors} to fix</span>
                )}
              </button>
              {controls}
            </div>
            {isOpen && (
              <div className="adm-item__body">
                {typeOf(itemSchema) === "object" && !isImageSchema(itemSchema) ? (
                  <ObjectFields
                    schema={itemSchema}
                    value={item}
                    onChange={(v) => update(list.map((x, k) => (k === i ? v : x)))}
                    path={itemPath}
                  />
                ) : (
                  <SchemaField
                    schema={itemSchema}
                    value={item}
                    onChange={(v) => update(list.map((x, k) => (k === i ? v : x)))}
                    path={itemPath}
                    name={name}
                    label={`${title} ${i + 1}`}
                  />
                )}
              </div>
            )}
          </div>
        );
      })}
      <Button size="sm" onClick={add}>
        + Add {simple ? "line" : "item"}
      </Button>
    </fieldset>
  );
}

function normalizeParagraphs(raw: string): string[] {
  return raw
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Renders a card's `paragraphs: string[]` field as one clean full-width Body textarea (matching
 * standard Heading + Body cards). Blank lines separate paragraphs; `**word**` highlights text.
 */
function ParagraphsField({ value, onChange, path, label }: FieldProps) {
  const { errors } = useContext(Ctx);
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const serverList = Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];
  const serverText = serverList.join("\n\n");
  const display =
    draft !== null && normalizeParagraphs(draft).join("\n\n") === serverText ? draft : serverText;
  const error = errors[path] ?? Object.entries(errors).find(([k]) => k.startsWith(`${path}.`))?.[1];
  const rows = Math.min(
    10,
    Math.max(4, display.split("\n").length + Math.floor(display.length / 72)),
  );

  return (
    <div className={cx("adm-field", error && "adm-field--error")}>
      <label htmlFor={id}>{label ?? "Body"}</label>
      <textarea
        id={id}
        className="adm-input"
        value={display}
        rows={rows}
        placeholder="Enter card body text…"
        onChange={(e) => {
          const next = e.target.value;
          setDraft(next);
          onChange(normalizeParagraphs(next));
        }}
        onBlur={() => setDraft(null)}
        aria-invalid={error ? true : undefined}
      />
      {!error && (
        <small className="adm-hint">
          Leave a blank line between paragraphs. Text between ** ** is highlighted.
        </small>
      )}
      {error && (
        <small className="adm-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}

function swapIn(set: Set<number>, i: number, j: number) {
  const n = new Set<number>();
  for (const k of set) n.add(k === i ? j : k === j ? i : k);
  return n;
}

const LONG_TEXT = new Set([
  "text",
  "summary",
  "description",
  "message",
  "quoteText",
  "note",
  "intro",
]);

function StringField({ schema, value, onChange, path, name, label, optional }: FieldProps) {
  const { errors, pickImage } = useContext(Ctx);
  const id = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const str = typeof value === "string" ? value : "";
  const isRich = !!schema.rich || name === "quoteText";
  const multiline = !!schema.multiline || isRich;
  const long = multiline || LONG_TEXT.has(name) || str.length > 90;
  const isImagePath = /image|background|icon|logo/i.test(name) && !!schema.pattern;
  const isIconPath = /icon/i.test(name);
  const error = errors[path];
  const set = (v: string) => {
    const clean = multiline ? v : v.replace(/\r?\n/g, " ");
    onChange(optional && clean === "" ? undefined : clean);
  };

  /** Wrap/unwrap the active textarea selection with markdown markers (`**`, `*`, `__`). */
  const wrapSelection = (marker: string, fallbackWord: string) => {
    const el = textareaRef.current;
    if (!el) {
      set(`${str}${str && !str.endsWith(" ") ? " " : ""}${marker}${fallbackWord}${marker}`);
      return;
    }
    const start = el.selectionStart ?? str.length;
    const end = el.selectionEnd ?? str.length;
    const selected = str.slice(start, end);
    const before = str.slice(0, start);
    const after = str.slice(end);
    const mLen = marker.length;

    let next: string;
    let nextStart: number;
    let nextEnd: number;
    if (selected.startsWith(marker) && selected.endsWith(marker) && selected.length > mLen * 2) {
      const inner = selected.slice(mLen, -mLen);
      next = `${before}${inner}${after}`;
      nextStart = start;
      nextEnd = start + inner.length;
    } else if (before.endsWith(marker) && after.startsWith(marker)) {
      next = `${before.slice(0, -mLen)}${selected}${after.slice(mLen)}`;
      nextStart = start - mLen;
      nextEnd = end - mLen;
    } else {
      const inner = selected || fallbackWord;
      next = `${before}${marker}${inner}${marker}${after}`;
      nextStart = start + mLen;
      nextEnd = nextStart + inner.length;
    }
    set(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextStart, nextEnd);
    });
  };

  const insertLineBreak = () => {
    const el = textareaRef.current;
    if (!el) {
      set(`${str}\n`);
      return;
    }
    const start = el.selectionStart ?? str.length;
    const end = el.selectionEnd ?? str.length;
    const next = `${str.slice(0, start)}\n${str.slice(end)}`;
    set(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + 1, start + 1);
    });
  };

  const hint = [
    HINTS[name],
    isRich
      ? "Select text and click Highlight / Italic / Underline, or press Enter for a line break."
      : multiline
        ? "Press Enter for a line break."
        : "",
    !isRich && str.includes("**") ? "Text between ** ** is highlighted." : "",
  ]
    .filter(Boolean)
    .join(" ");

  const resolvedLabel =
    label ??
    (name === "title" && /\.(boxes|halfBoxes)\.\d+\.title$/.test(path)
      ? "Heading"
      : humanize(name));

  return (
    <div className={cx("adm-field", error && "adm-field--error")}>
      <label htmlFor={id}>
        {resolvedLabel}
        {optional && <span className="adm-optional"> (optional)</span>}
      </label>
      {isRich && (
        <div className="adm-richtoolbar" role="toolbar" aria-label="Text formatting">
          <button
            type="button"
            className="adm-richtoolbtn adm-richtoolbtn--hl"
            onClick={() => wrapSelection("**", "highlighted text")}
            title="Highlight selected text (**text**)"
          >
            ✦ Highlight
          </button>
          <button
            type="button"
            className="adm-richtoolbtn"
            onClick={() => wrapSelection("*", "italic text")}
            title="Italicize selected text (*text*)"
          >
            <em>I</em>
          </button>
          <button
            type="button"
            className="adm-richtoolbtn"
            onClick={() => wrapSelection("__", "underlined text")}
            title="Underline selected text (__text__)"
          >
            <u>U</u>
          </button>
          <button
            type="button"
            className="adm-richtoolbtn"
            onClick={insertLineBreak}
            title="Insert line break (Enter)"
          >
            ↵ Break
          </button>
        </div>
      )}
      <div className={cx(isImagePath && "adm-inline")}>
        {isImagePath && /^(\/(?!\/)|https:\/\/)\S+\.(png|jpe?g|webp|gif|svg|avif)$/i.test(str) && (
          <div className="adm-paththumb">
            <ImageThumb src={str} title={label ?? humanize(name)} />
          </div>
        )}
        {long ? (
          <textarea
            ref={textareaRef}
            id={id}
            className="adm-input"
            value={str}
            rows={Math.min(8, Math.max(3, str.split("\n").length + Math.floor(str.length / 64)))}
            onChange={(e) => set(e.target.value)}
            aria-invalid={error ? true : undefined}
          />
        ) : (
          <input
            id={id}
            className="adm-input"
            value={str}
            onChange={(e) => set(e.target.value)}
            aria-invalid={error ? true : undefined}
          />
        )}
        {isImagePath && (
          <Button
            size="sm"
            onClick={() =>
              pickImage((img) => set(img.src), {
                kind: isIconPath ? "icon" : "image",
                replacing: Boolean(str),
              })
            }
          >
            {isIconPath ? (str ? "Change icon…" : "Choose icon…") : "Choose…"}
          </Button>
        )}
      </div>
      {hint && !error && <small className="adm-hint">{hint}</small>}
      {error && <small className="adm-error">{error}</small>}
    </div>
  );
}

function EnumField({ schema, value, onChange, path, name, label, optional }: FieldProps) {
  const { errors } = useContext(Ctx);
  const id = useId();
  const options = schema.enum ?? [];
  return (
    <div className={cx("adm-field", errors[path] && "adm-field--error")}>
      <label htmlFor={id}>{label ?? humanize(name)}</label>
      <Select
        id={id}
        className="adm-input"
        aria-invalid={Boolean(errors[path])}
        wide
        value={value === undefined ? "__none" : String(value)}
        onChange={(v) => onChange(v === "__none" ? undefined : v)}
        options={[
          ...(optional ? [{ value: "__none", label: "— None —" }] : []),
          ...options.map((o) => ({
            value: String(o),
            label: o === "" ? "Default" : humanize(String(o)),
          })),
        ]}
      />
      {errors[path] && <small className="adm-error">{errors[path]}</small>}
    </div>
  );
}

function BooleanField({ value, onChange, path, name, label }: FieldProps) {
  const { errors } = useContext(Ctx);
  return (
    <div className="adm-field adm-check">
      <label>
        <input
          type="checkbox"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
        />{" "}
        {label ?? humanize(name)}
      </label>
      {errors[path] && <small className="adm-error">{errors[path]}</small>}
    </div>
  );
}

function NumberField({ schema, value, onChange, path, name, label, optional }: FieldProps) {
  const { errors } = useContext(Ctx);
  const id = useId();
  const fallback = typeof schema.default === "number" ? schema.default : undefined;
  const hint = [schema.description, fallback !== undefined && `Leave empty for ${fallback}.`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cx("adm-field", errors[path] && "adm-field--error")}>
      <label htmlFor={id}>{label ?? humanize(name)}</label>
      <NumericInput
        id={id}
        className="adm-input adm-input--short"
        value={typeof value === "number" ? value : undefined}
        computed={fallback}
        placeholder={fallback !== undefined ? String(fallback) : undefined}
        min={schema.minimum}
        max={schema.maximum}
        allowDecimal={typeOf(schema) !== "integer"}
        allowEmpty={optional || fallback !== undefined}
        fallback={fallback ?? 0}
        aria-describedby={hint && !errors[path] ? `${id}-hint` : undefined}
        onChange={(next) =>
          onChange(next === undefined ? (optional || fallback !== undefined ? undefined : 0) : next)
        }
      />
      {errors[path] ? (
        <small className="adm-error">{errors[path]}</small>
      ) : (
        hint && (
          <small className="adm-hint" id={`${id}-hint`}>
            {hint}
          </small>
        )
      )}
    </div>
  );
}

/** The theme picture an empty field stands for (see themeImage*() in @jp/schemas). */
function themePicture(schema: JsonSchema, parent: Obj | undefined, path: string) {
  if (schema.themeDefault) return schema.themeDefault;
  if (schema.themeDefaultField && schema.themeDefaults) {
    const key = parent?.[schema.themeDefaultField];
    return schema.themeDefaults[typeof key === "string" ? key : ""] ?? schema.themeDefaults[""];
  }
  if (schema.themeDefaultList?.length) {
    const i = Number(/\.(\d+)\.[^.]+$/.exec(path)?.[1] ?? 0);
    return schema.themeDefaultList[i] ?? schema.themeDefaultList[0];
  }
  return undefined;
}

function ImageField({ schema, value, onChange, path, name, label, optional, parent }: FieldProps) {
  const { errors, pageColors, pickImage } = useContext(Ctx);
  const id = useId();
  const img = (value && typeof value === "object" ? value : null) as {
    src: string;
    width: number;
    height: number;
    alt?: string;
    iconColor?: string;
    iconBgColor?: string;
  } | null;
  const hasError = errorsUnder(errors, path) > 0;
  const theme = themePicture(schema, parent, path);
  const isLucide = isLucideSrc(img?.src);
  const lucideEntry = isLucide && img?.src ? lucideEntryFromSrc(img.src) : undefined;
  const isIcon = /icon/i.test(name) || isLucide;

  const applyPicked = (p: PickedImage) => {
    const pickedIsLucide = isLucideSrc(p.src);
    const nextColor = pickedIsLucide ? (img?.iconColor ?? p.iconColor ?? "#1e1e1e") : undefined;
    const nextBg = pickedIsLucide ? (img?.iconBgColor ?? p.iconBgColor) : undefined;
    onChange({
      src: p.src,
      width: p.width,
      height: p.height,
      ...(img?.alt || p.alt ? { alt: img?.alt || p.alt } : {}),
      ...(nextColor ? { iconColor: nextColor } : {}),
      ...(nextBg ? { iconBgColor: nextBg } : {}),
    });
  };

  return (
    <div className={cx("adm-field adm-image", hasError && "adm-field--error")}>
      <span className="adm-label">
        {label ?? humanize(name)}
        {optional && !theme && <span className="adm-optional"> (optional)</span>}
      </span>
      <div className="adm-image__row">
        <div className="adm-image__thumb">
          {img?.src ? (
            <ImageThumb
              src={img.src}
              title={img.alt || lucideEntry?.label || undefined}
              width={img.width}
              height={img.height}
              iconColor={img.iconColor}
              iconBgColor={img.iconBgColor}
            />
          ) : theme ? (
            <ImageThumb src={theme} title={`${label ?? humanize(name)} (theme picture)`} />
          ) : (
            <span>{isIcon ? "No icon" : "No image"}</span>
          )}
        </div>
        <div className="adm-image__info">
          {img?.src ? (
            <code title={img.src}>
              {isLucide
                ? `Lucide · ${lucideEntry?.label ?? img.src.split("/").pop()}`
                : `${img.src.split("/").pop()} · ${img.width}×${img.height}`}
            </code>
          ) : (
            theme && (
              <code title={theme}>
                {theme.split("/").pop()} · <span className="adm-theme-tag">theme picture</span>
              </code>
            )
          )}
          <div className="adm-inline">
            <Button
              size="sm"
              onClick={() =>
                pickImage(applyPicked, {
                  kind: isIcon ? "icon" : "image",
                  replacing: Boolean(img?.src || theme),
                })
              }
            >
              {isIcon
                ? img?.src
                  ? "Change icon…"
                  : theme
                    ? "Replace icon…"
                    : "Choose icon…"
                : img?.src
                  ? "Change image…"
                  : theme
                    ? "Replace image…"
                    : "Choose image…"}
            </Button>
            {optional && img && (
              <Button size="sm" variant="ghost" onClick={() => onChange(undefined)}>
                {theme ? "Use theme picture again" : "Remove"}
              </Button>
            )}
          </div>
          {theme && (
            <small className="adm-hint">
              {img
                ? "Your picture replaces the theme picture on the site."
                : "This is the picture the site shows now. Replace it to show a different one."}
            </small>
          )}
          {img && !theme && (
            <>
              <label htmlFor={id} className="adm-sublabel">
                Alt text (describes the {isIcon ? "icon" : "image"} for screen readers and search
                engines)
              </label>
              <input
                id={id}
                className="adm-input"
                value={img.alt ?? ""}
                onChange={(e) => {
                  const { alt: _alt, ...rest } = img;
                  onChange(e.target.value ? { ...rest, alt: e.target.value } : rest);
                }}
              />
            </>
          )}
        </div>
      </div>
      {img && isLucide && (
        <LucideIconColors
          src={img.src}
          iconColor={img.iconColor}
          iconBgColor={img.iconBgColor}
          pageColors={pageColors}
          onChange={({ iconColor, iconBgColor }) => {
            const { iconColor: _c, iconBgColor: _b, ...rest } = img;
            onChange({
              ...rest,
              ...(iconColor ? { iconColor } : {}),
              ...(iconBgColor ? { iconBgColor } : {}),
            });
          }}
        />
      )}
      {hasError && (
        <small className="adm-error">
          {img?.src
            ? Object.entries(errors).find(([k]) => k.startsWith(path))?.[1]
            : isIcon
              ? "Choose an icon"
              : "Choose an image"}
        </small>
      )}
    </div>
  );
}

/** Fallback for shapes the form does not know: edit as JSON. */
function JsonField({ value, onChange, path, name, label }: FieldProps) {
  const { errors } = useContext(Ctx);
  const [text, setText] = useState(() => JSON.stringify(value ?? null, null, 2));
  const [bad, setBad] = useState(false);
  return (
    <div className={cx("adm-field", (bad || errors[path]) && "adm-field--error")}>
      <label>{label ?? humanize(name)} (JSON)</label>
      <textarea
        className="adm-input adm-mono"
        rows={6}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          try {
            onChange(JSON.parse(e.target.value));
            setBad(false);
          } catch {
            setBad(true);
          }
        }}
      />
      {bad && <small className="adm-error">Not valid JSON</small>}
    </div>
  );
}
