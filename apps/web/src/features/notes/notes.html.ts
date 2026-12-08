const ALLOWED_TAGS = new Set([
  "p",
  "div",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
  "code",
  "pre",
  "span",
]);

const REMOVED_TAGS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "template",
  "noscript",
  "svg",
  "math",
  "img",
  "video",
  "audio",
  "form",
  "input",
  "button",
  "textarea",
  "select",
]);

const SAFE_URL = /^(https?:|mailto:|tel:)/i;

function isSafeUrl(value: string): boolean {
  return SAFE_URL.test(value.trim());
}

function sanitizeChildren(parent: ParentNode): void {
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === Node.COMMENT_NODE) {
      node.remove();
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) continue;

    const element = node as HTMLElement;
    const tag = element.tagName.toLowerCase();

    sanitizeChildren(element);

    if (REMOVED_TAGS.has(tag)) {
      element.remove();
      continue;
    }

    if (!ALLOWED_TAGS.has(tag)) {
      while (element.firstChild) {
        parent.insertBefore(element.firstChild, element);
      }
      element.remove();
      continue;
    }

    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      const isLinkAttribute =
        tag === "a" && ["href", "title", "target", "rel"].includes(name);
      const isListAttribute = tag === "ol" && name === "start";
      if (!isLinkAttribute && !isListAttribute) {
        element.removeAttribute(attribute.name);
      }
    }

    if (tag === "a") {
      const href = element.getAttribute("href")?.trim() ?? "";
      if (!href || !isSafeUrl(href)) {
        element.removeAttribute("href");
      }
      element.setAttribute("rel", "noopener noreferrer");
      element.setAttribute("target", "_blank");
    }
  }
}

/**
 * Client-side defence in depth. The API already sanitizes every write, but
 * content is re-sanitized before it is injected into the DOM.
 */
export function sanitizeNoteHtml(html: string): string {
  if (!html.trim() || typeof document === "undefined") return "";
  const template = document.createElement("template");
  template.innerHTML = html;
  sanitizeChildren(template.content);
  return template.innerHTML.trim();
}

export function noteHtmlToText(html: string): string {
  if (typeof document === "undefined") {
    return html
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;|&#160;/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  const template = document.createElement("template");
  template.innerHTML = html;
  return (template.content.textContent ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isNoteHtmlEmpty(html: string): boolean {
  return noteHtmlToText(html).length === 0;
}

export function normalizeLinkHref(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  if (isSafeUrl(value)) return value;
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(value)) {
    return `https://${value}`;
  }
  return null;
}
