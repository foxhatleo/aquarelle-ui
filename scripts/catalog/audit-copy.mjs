import assert from "node:assert/strict";

// Include collapsed prop descriptions and accessible labels in the built guide.
export async function auditCopy(root, id) {
  const matches = await root.evaluate((element) => {
    const copy = [element.textContent];
    for (const attribute of ["aria-label", "title", "alt", "placeholder"]) {
      for (const node of element.querySelectorAll("[" + attribute + "]")) copy.push(node.getAttribute(attribute));
    }
    return copy.join("\n").match(/.{0,35}[\u2014\u00b7].{0,35}/g) ?? [];
  });
  assert.deepEqual(matches, [], id + " contains an em dash or middle dot: " + matches.join(", "));
}
