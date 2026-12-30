/** Name the variable beside a sample of its value. */
export function TokenName({ name, value }: { name: string; value: string }) {
  return (
    <div className="token-name">
      <code className="aq-identifier">{name}</code> <bdi>{value}</bdi>
    </div>
  );
}
