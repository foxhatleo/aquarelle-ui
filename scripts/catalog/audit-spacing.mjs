// The sizes that each kind of surface can have. A Paper or Card can also take the compact 12px. The items of a menu have
// a padding of their own, so only its edge counts.
const surfaces = {
  "fieldset.aq-paper, .plate": [16],
  ".aq-paper, .mantine-Card-root": [16, 12],
  ".aq-alert, .aq-callout, .aq-message, .aq-choice-card, .aq-notices > li:not(.aq-notices-empty)": [12],
  ".aq-menu:not([data-menu-dropdown], .aq-options-panel, .aq-calendar-panel)": [12],
  ".aq-menu[data-menu-dropdown]": [4],
};
const dialogs = "[role=dialog] section, section[role=dialog], section[role=alertdialog]";
// These lay out a page or are drawn as one thing, so they have distances of their own.
const regions =
  "svg, table, [data-menu-dropdown], .aq-prose, .aq-fields, .aq-options, .aq-chat, .mantine-Slider-root, .mantine-Timeline-root";

/**
 * Find surfaces whose padding differs between sides or leaves the system, and parts of one that are as far from each
 * other as from its edge.
 */
export async function auditSpacing(page) {
  const found = await page.evaluate(
    ([sizes, modal, skipped]) => {
      const known = Object.keys(sizes).join();
      const px = (value) => Math.round(parseFloat(value) || 0);
      const name = (el) =>
        [el.localName, ...[...el.classList].filter((part) => !/^(m|__m__)[-_]/.test(part))].join(".");
      const flows = (el) => el.checkVisibility() && !/absolute|fixed|sticky/.test(getComputedStyle(el).position);
      const titles = "h1, h2, h3, h4";
      const problems = [];
      for (const box of document.querySelectorAll(known + "," + modal)) {
        if (!box.checkVisibility()) continue;
        const style = getComputedStyle(box);
        const sides = [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(px);
        const allowed = Object.entries(sizes).find(([selector]) => box.matches(selector))?.[1];
        if (allowed && (!allowed.includes(sides[0]) || sides.some((side) => side !== sides[0])))
          problems.push(`${name(box)} has a padding of ${sides.join(" ")}`);
        // The header, body and footer of a dialog hold its padding.
        const limit = allowed ? sides[0] : 16;
        for (const parent of [box, ...box.querySelectorAll("*")]) {
          if (parent.closest(skipped) || parent.closest(known + "," + modal) !== box) continue;
          const parts = [...parent.children]
            .filter(flows)
            .map((el) => ({ el, rect: el.getBoundingClientRect() }))
            .filter(({ rect }) => rect.width > 1 && rect.height > 1);
          for (const [i, { el, rect }] of parts.entries()) {
            const above = parts[i - 1];
            // Below a picture that fills the width of a Card, the padding starts again.
            if (!above || above.el.matches(".mantine-Card-section")) continue;
            if (rect.left >= above.rect.right || rect.right <= above.rect.left) continue;
            const gap = rect.top - above.rect.bottom;
            // A panel can hold a page with headed parts, which stand further apart. A FormSection is one too.
            const heading = el.matches(titles) ? el : el.querySelector(titles);
            const starts = heading && heading.getBoundingClientRect().top - rect.top < 1;
            const headed = limit === 16 && (starts || above.el.matches(".aq-fields"));
            if (gap > (headed ? 24.5 : limit - 0.5))
              problems.push(`${px(gap)}px from ${name(above.el)} to ${name(el)} in ${name(box)}`);
          }
        }
      }
      return [...new Set(problems)];
    },
    [surfaces, dialogs, regions],
  );
  if (found.length) throw new Error("spacing: " + found.join("; "));
}
