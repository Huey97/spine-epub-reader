export const passageSpacingElements = new Set("article aside section header footer main table tr ul ol dl br hr".split(" "));

export function collapseSearchSpacing(value: string): string {
  return value.replace(/\u00ad/g, "").replace(/\s+/gu, " ");
}
