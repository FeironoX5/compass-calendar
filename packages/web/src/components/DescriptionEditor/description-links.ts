import DOMPurify from "dompurify";

export type DescriptionReference =
  | {
      href: string;
      id: string;
      kind: "todoist-task";
    }
  | {
      href: string;
      id: string;
      kind: "github-issue" | "github-pull-request";
      owner: string;
      repository: string;
    };

const TODOIST_TASK_PATH = /^\/app\/task\/([A-Za-z0-9_-]+)\/?$/u;
const GITHUB_REFERENCE_PATH =
  /^\/([^/]+)\/([^/]+)\/(issues|pull)\/([1-9]\d*)(?:\/.*)?$/u;
const TEXT_URL_PATTERN = /\bhttps?:\/\/[^\s<>"']+/giu;

// Google's description HTML is untrusted input. Keep only the formatting the
// editor supports before placing it in a temporary DOM for link detection.
function sanitizeDescriptionHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["p", "br", "b", "strong", "i", "em", "ul", "ol", "li", "a"],
    ALLOWED_ATTR: ["href"],
  });
}

function trimTrailingPunctuation(candidate: string): string {
  let href = candidate.replace(/[.,;:!?]+$/u, "");
  const pairs = [
    ["(", ")"],
    ["[", "]"],
    ["{", "}"],
  ] as const;

  for (const [opening, closing] of pairs) {
    while (
      href.endsWith(closing) &&
      href.split(opening).length < href.split(closing).length
    ) {
      href = href.slice(0, -1);
    }
  }

  return href;
}

function isHttpUrl(href: string): boolean {
  try {
    const url = new URL(href);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function linkifyTextNode(textNode: Text): void {
  const text = textNode.data;
  const matches = [...text.matchAll(TEXT_URL_PATTERN)];
  if (matches.length === 0) return;

  const fragment = document.createDocumentFragment();
  let cursor = 0;

  for (const match of matches) {
    const start = match.index;
    const candidate = match[0];
    const href = trimTrailingPunctuation(candidate);
    if (!isHttpUrl(href)) continue;

    fragment.append(text.slice(cursor, start));

    const link = document.createElement("a");
    link.href = href;
    link.textContent = href;
    fragment.append(link, candidate.slice(href.length));

    cursor = start + candidate.length;
  }

  if (cursor === 0) return;

  fragment.append(text.slice(cursor));
  textNode.replaceWith(fragment);
}

/** Sanitizes description HTML and turns plain HTTP(S) URLs into links. */
export function prepareDescriptionHtml(html: string): string {
  const container = document.createElement("div");
  container.innerHTML = sanitizeDescriptionHtml(html);

  const textNodes: Text[] = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();

  while (current) {
    const parent = current.parentElement;
    if (!parent?.closest("a")) textNodes.push(current as Text);
    current = walker.nextNode();
  }

  for (const textNode of textNodes) linkifyTextNode(textNode);

  return container.innerHTML;
}

/** Returns provider metadata for links with a meaningful copyable task ID. */
export function parseDescriptionReference(
  href: string,
): DescriptionReference | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  if (url.hostname === "app.todoist.com") {
    const match = url.pathname.match(TODOIST_TASK_PATH);
    if (!match) return null;

    return { href, id: match[1], kind: "todoist-task" };
  }

  if (url.hostname !== "github.com") return null;

  const match = url.pathname.match(GITHUB_REFERENCE_PATH);
  if (!match) return null;

  const [, owner, repository, referenceKind, id] = match;
  return {
    href,
    id,
    kind: referenceKind === "issues" ? "github-issue" : "github-pull-request",
    owner,
    repository,
  };
}

function getReferenceKey(reference: DescriptionReference): string {
  if (reference.kind === "todoist-task")
    return `${reference.kind}:${reference.id}`;

  return [
    reference.kind,
    reference.owner.toLowerCase(),
    reference.repository.toLowerCase(),
    reference.id,
  ].join(":");
}

/** Extracts unique recognized references from prepared description HTML. */
export function extractDescriptionReferences(
  html: string,
): DescriptionReference[] {
  const container = document.createElement("div");
  container.innerHTML = html;
  const references: DescriptionReference[] = [];
  const seen = new Set<string>();

  for (const link of container.querySelectorAll("a[href]")) {
    const reference = parseDescriptionReference(
      link.getAttribute("href") ?? "",
    );
    if (!reference) continue;

    const key = getReferenceKey(reference);
    if (seen.has(key)) continue;

    seen.add(key);
    references.push(reference);
  }

  return references;
}
