/** Swaps the narrow and thin spaces Intl puts in times and ranges for plain ones. */
export const plainSpaces = (text) => text.replace(/\s/g, ' ');

/** Returns the inner HTML of each `<tag>` in the markup, in order. */
export function contentsOf(html, tag) {
  const pattern = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g');
  return [...html.matchAll(pattern)].map((match) => plainSpaces(match[1].trim()));
}

/** Returns the inner HTML of each element with the class, in order. */
export function contentsOfClass(html, className) {
  const pattern = new RegExp(`<(\\w+) class="${className}"[^>]*>([\\s\\S]*?)</\\1>`, 'g');
  return [...html.matchAll(pattern)].map((match) => plainSpaces(match[2].trim()));
}

/** Returns the attributes of each `<tag>` in the markup, in order. A bare attribute's value is ''. */
export function attributesOf(html, tag) {
  const pattern = new RegExp(`<${tag}(\\s[^>]*)?>`, 'g');
  return [...html.matchAll(pattern)].map(([, attributes = '']) =>
    Object.fromEntries(
      [...attributes.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(([, name, value = '']) => [name, value]),
    ),
  );
}
