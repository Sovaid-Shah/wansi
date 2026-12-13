/**
 * Renders structured data. JSON.stringify leaves "<" alone, so a product title containing
 * "</script>" would end the tag early and run what follows. Escaping "<" closes that.
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
