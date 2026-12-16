/** Joins class names, skipping empty/false values: cx("a", cond && "b") -> "a b". */
export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
