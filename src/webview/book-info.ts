import type { BookInfo } from "../model";
import type { Label } from "./strings";

function languageName(tag: string): string {
  try {
    return new Intl.DisplayNames(document.documentElement.lang, { type: "language" }).of(tag) ?? tag;
  } catch {
    // Some publishers use a free-form name instead of a language tag.
    return tag;
  }
}

export function renderBookInfo(book: BookInfo, t: (label: Label) => string): void {
  const title = document.getElementById("book-info-title")!;
  title.textContent = book.title;
  title.dir = book.titleDirection ?? "auto";
  const authors = document.getElementById("book-info-authors")!;
  authors.replaceChildren();
  for (const [index, name] of book.authors.entries()) {
    const author = document.createElement("bdi");
    author.dir = book.authorDirections?.[index] ?? "auto";
    author.textContent = name;
    if (index) authors.append(", ");
    authors.append(author);
  }

  const fields = document.getElementById("book-info-fields")!;
  fields.replaceChildren();
  function add(key: Label, value?: string): void {
    if (!value) return;
    const row = document.createElement("div");
    const label = document.createElement("dt");
    label.textContent = t(key);
    const text = document.createElement("dd");
    text.dir = "auto";
    text.textContent = value;
    row.append(label, text);
    fields.append(row);
  }
  if (book.language) add("bookLanguage", languageName(book.language));
  add("bookChapters", String(book.sections.filter(section => section.linear).length));
  add("bookPublisher", book.publisher);
  add("published", book.publicationDate);
  add("epubVersion", book.epubVersion);
  add("identifier", book.identifier);
}
