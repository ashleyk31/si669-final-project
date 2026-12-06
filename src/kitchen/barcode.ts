// Barcode lookup: built-in demo products first (works offline), then Open Food Facts.
// Keep free of runtime imports so `node --test` can load it.

export type BarcodeProduct = {
  barcode: string;
  name: string;
  quantity?: string;
  foodType?: string;
  source: 'demo' | 'openfoodfacts';
};

// Presenter: add the real barcode of the can you scan on stage here,
// so the live demo works even without Wi-Fi.
export const DEMO_BARCODES: Record<string, Omit<BarcodeProduct, 'barcode' | 'source'>> = {
  '0000000000017': { name: 'Black beans', quantity: '1 can (15 oz)', foodType: 'Canned' },
  '0000000000024': { name: 'Crushed tomatoes', quantity: '1 can (28 oz)', foodType: 'Canned (acidic)' },
};

const LOOKUP_TIMEOUT_MS = 6000;

/**
 * The camera reports the same barcode many times a second. The gate lets the first scan through;
 * it stays closed until `release()` (only call that if the screen stays open, e.g. after an error).
 */
export function createScanGate() {
  let open = true;
  return {
    tryEnter() {
      if (!open) return false;
      open = false;
      return true;
    },
    release() { open = true; },
  };
}

export function isPlausibleBarcode(code: string): boolean {
  return /^(\d{8}|\d{12}|\d{13})$/.test(code.trim());
}

export async function lookupBarcode(code: string, fetchImpl: typeof fetch = fetch): Promise<BarcodeProduct | null> {
  const barcode = code.trim();
  // iOS reports UPC-A codes as EAN-13 with a leading 0; Android reports 12 digits. Treat them as the same product.
  const demo = DEMO_BARCODES[barcode] ?? DEMO_BARCODES[`0${barcode}`] ?? (barcode.startsWith('0') ? DEMO_BARCODES[barcode.slice(1)] : undefined);
  if (demo) return { barcode, ...demo, source: 'demo' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const response = await fetchImpl(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=product_name,quantity`,
      { headers: { 'User-Agent': 'PantryShare-ClassPrototype/1.0' }, signal: controller.signal },
    );
    if (!response.ok) return null;
    const json = await response.json();
    // Open Food Facts answers 200 even for unknown products; `status` tells us if it was found.
    const name = typeof json?.product?.product_name === 'string' ? json.product.product_name.trim() : '';
    if (json?.status !== 1 || !name) return null;
    const quantity = typeof json.product.quantity === 'string' && json.product.quantity.trim() ? json.product.quantity.trim() : undefined;
    return { barcode, name, ...(quantity ? { quantity } : {}), source: 'openfoodfacts' };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
