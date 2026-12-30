/**
 * Find controls that show no box at rest, reach past the content edge of their card, and would draw their hover box
 * against its edge. Four pixels have to stay free on each side.
 */
export async function auditBoxes(page) {
  const close = await page.evaluate(() => {
    const clear = (color) => /^transparent$|, 0\)$|\/ 0\)$/.test(color);
    const edged = (style) => parseFloat(style.borderLeftWidth) > 0 && !clear(style.borderLeftColor);
    const found = [];
    for (const control of document.querySelectorAll("button, a, summary, [role=button]")) {
      const style = getComputedStyle(control);
      const box = control.getBoundingClientRect();
      if (!box.width || !clear(style.backgroundColor) || edged(style)) continue;
      let card = control.parentElement;
      while (card !== document.body && !edged(getComputedStyle(card)) && clear(getComputedStyle(card).backgroundColor))
        card = card.parentElement;
      const { borderLeftWidth, borderRightWidth, paddingLeft, paddingRight } = getComputedStyle(card);
      const edge = card.getBoundingClientRect();
      const left = box.left - edge.left - parseFloat(borderLeftWidth);
      const right = edge.right - parseFloat(borderRightWidth) - box.right;
      const reaches = (space, padding) => space < parseFloat(padding) - 1 && space < 4;
      if (reaches(left, paddingLeft) || reaches(right, paddingRight))
        found.push(`${control.textContent.trim().slice(0, 40)} (${left.toFixed(1)} and ${right.toFixed(1)}px free)`);
    }
    return found;
  });
  if (close.length) throw new Error("hover box at the edge of its card: " + close.join(", "));
}
