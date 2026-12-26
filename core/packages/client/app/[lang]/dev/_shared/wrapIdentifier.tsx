import { Fragment } from 'react';

// Add discretionary breaks without inserting characters into copied identifiers.
export function wrapIdentifier(text: string) {
  const parts = text.match(/[\s\S]*?(?:[_/]|[a-z0-9](?=[A-Z][a-z])|$)/g)?.filter(Boolean);
  if (!parts || parts.length < 2) return text;
  return parts.map((part, index) => <Fragment key={index}>{index > 0 && <wbr />}{part}</Fragment>);
}
