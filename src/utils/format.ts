/** 0x7f3a9b…c91e → «0x7f3a....c91e» (как в макете) */
export function shortAddress(address: string, head = 6, tail = 4): string {
  if (address.length <= head + tail) return address;
  return `${address.slice(0, head)}....${address.slice(-tail)}`;
}

/** 10000000 → «10,000,000» — формат баланса */
export function formatBalance(value: number): string {
  return Math.trunc(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 3580 → «3 580» — формат лимитов */
export function formatSpaced(value: number): string {
  return Math.trunc(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** Копирование с фолбэком: в CEF (FiveM) navigator.clipboard часто недоступен */
/** Возвращает false, если копирование не удалось */
export function copyToClipboard(text: string): boolean {
  const el = document.createElement('textarea');
  el.value = text;
  el.setAttribute('readonly', '');
  el.style.position = 'fixed';
  el.style.opacity = '0';
  document.body.appendChild(el);
  el.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    document.body.removeChild(el);
  }
}
