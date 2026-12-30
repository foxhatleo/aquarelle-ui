// WCAG relative luminance for opaque sRGB. Reject unresolved colors instead of treating them as black.
export function luminance(hex: string) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) throw new Error(`Expected opaque sRGB, received ${hex}`);
  function channel(offset: number) {
    const encoded = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return encoded <= 0.04045 ? encoded / 12.92 : ((encoded + 0.055) / 1.055) ** 2.4;
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrast(a: string, b: string) {
  const first = luminance(a),
    second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}
