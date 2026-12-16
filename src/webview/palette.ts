// VS Code supplies opaque theme colors as hex. Leave non-sRGB and translucent surfaces to the host.
function rgb(value: string): number[] | undefined {
  if (/^#[\da-f]{6}$/i.test(value)) return value.slice(1).match(/../g)!.map(pair => parseInt(pair, 16));
  if (/^#[\da-f]{3}$/i.test(value)) return [...value.slice(1)].map(n => parseInt(n + n, 16));
  if (/^rgb\(\d+, *\d+, *\d+\)$/.test(value)) return value.match(/\d+/g)!.map(Number);
}

function luminance(channels: number[]): number {
  const [r, g, b] = channels.map(n => {
    const c = n / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
  return .2126 * r! + .7152 * g! + .0722 * b!;
}

function adjust(foreground: string, paper: number): string | undefined {
  const original = rgb(foreground);
  if (!original) return;
  const readable = (color: number[]) => {
    const ink = luminance(color);
    return (Math.max(paper, ink) + .05) / (Math.min(paper, ink) + .05) >= 4.5;
  };
  if (readable(original)) return;
  const end = paper > .179 ? 0 : 255;
  for (let step = 1; step <= 20; step++) {
    const tint = original.map(n => Math.round(n + (end - n) * step / 20));
    if (readable(tint)) return "rgb(" + tint.join(", ") + ")";
  }
}

/** Correct only low contrast text in the editor palette. Keep the original paper and readable colors. */
export function syncPalette(): void {
  const style = document.body.style;
  const theme = getComputedStyle(document.documentElement);
  const background = rgb(theme.getPropertyValue("--surface").trim());
  for (const property of ["--ink", "--muted", "--accent"]) {
    const value = background && document.body.dataset.theme === "auto"
      ? adjust(theme.getPropertyValue(property).trim(), luminance(background)) : undefined;
    if (value) style.setProperty(property, value);
    else style.removeProperty(property);
  }
}
