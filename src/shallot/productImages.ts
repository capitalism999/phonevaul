/**
 * Фото товаров: файлы из src/assets/shallot/products/ подхватываются автоматически.
 * У товара в data.ts указывается `image: 'kukri'` → ищется kukri.png / .jpg / .webp.
 * Если файла нет — показывается заглушка.
 */
const files = import.meta.glob('../assets/shallot/products/*.{png,jpg,jpeg,webp}', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const byName: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) {
  const name = path.split('/').pop()!.replace(/\.[^.]+$/, '');
  byName[name] = url;
}

export function productImage(key?: string): string | undefined {
  if (!key) return undefined;
  // загруженная продавцом картинка хранится как data URL
  if (key.startsWith('data:') || key.includes('/')) return key;
  return byName[key];
}
