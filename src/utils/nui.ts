/**
 * Мини-обёртка для общения с клиентским скриптом FiveM.
 * В браузере (dev) запросы не отправляются, а просто логируются.
 */
declare global {
  interface Window {
    GetParentResourceName?: () => string;
  }
}

export const isEnvBrowser = (): boolean => !window.GetParentResourceName;

export async function fetchNui<T = unknown>(event: string, data?: unknown): Promise<T | undefined> {
  if (isEnvBrowser()) {
    console.info('[nui:mock]', event, data);
    return undefined;
  }
  const resource = window.GetParentResourceName!();
  const res = await fetch(`https://${resource}/${event}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(data ?? {}),
  });
  return (await res.json()) as T;
}
