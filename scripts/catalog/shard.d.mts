export interface Visit {
  id: string;
  dark: boolean;
  alternate: boolean;
}
export function shard<T>(list: readonly T[], option: string | undefined): { part: T[]; first: boolean };
export function visits(ids: readonly string[]): Visit[];
