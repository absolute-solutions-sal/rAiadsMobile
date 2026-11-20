// Display only: the servers send every number already worked out.
export function formatPoints(value: string | number): string {
  const n = Number(value);
  return `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${n === 1 ? 'pt' : 'pts'}`;
}

export const formatUsd = (value: string | number) => `$${Number(value).toFixed(2)}`;

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export const formatSeconds = (s: number) => `0:${String(s).padStart(2, '0')}`;
