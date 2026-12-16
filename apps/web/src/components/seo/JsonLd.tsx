/**
 * Structured data for search engines and AI answer engines. A JSON data block is never executed,
 * so the Content-Security-Policy does not apply to it; "<" is escaped so content can never close
 * the tag.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
