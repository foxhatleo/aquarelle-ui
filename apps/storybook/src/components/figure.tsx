import { Figure } from "@aquarelle-ui/react/editorial";

export const defaults = { caption: "The Aquarelle wordmark.", credit: "Survey team" };
export function Example(props: Partial<Parameters<typeof Figure>[0]> = {}) {
  return (
    <Figure {...defaults} {...props}>
      <div
        style={{
          width: "fit-content",
          maxWidth: "100%",
          padding: "var(--aq-space-sm)",
          backgroundColor: "var(--mantine-color-white)",
          borderRadius: "var(--aq-radius-sm)",
        }}
      >
        <img src="./aquarelle.svg" alt="Aquarelle" width="166" height="36" />
      </div>
    </Figure>
  );
}
