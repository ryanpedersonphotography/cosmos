export type ClassValue = string | number | undefined | null | false;

export function cx(...values: ClassValue[]): string {
  return values.filter((v): v is string | number => Boolean(v)).join(' ');
}
