export interface ProductVariantOption {
  id: string;
  label: string;
  price?: number;
  oldPrice?: number;
  size?: string;
  color?: string;
  weight?: string;
}

const parsePriceNum = (val: any): number | undefined => {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'number') return Number.isFinite(val) ? val : undefined;
  const parsed = parseFloat(String(val).replace(/[^0-9.]/g, ''));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

export function extractProductVariants(product: any): ProductVariantOption[] {
  if (!product || typeof product !== 'object') return [];

  const options: ProductVariantOption[] = [];
  const seenLabels = new Set<string>();

  const pushOption = (opt: ProductVariantOption) => {
    const cleanLabel = String(opt.label || '').trim();
    if (!cleanLabel) return;
    const key = cleanLabel.toLowerCase();
    if (seenLabels.has(key)) return;
    seenLabels.add(key);
    options.push({ ...opt, label: cleanLabel });
  };

  if (Array.isArray(product.variants) && product.variants.length > 0) {
    product.variants.forEach((v: any, idx: number) => {
      if (!v) return;
      if (typeof v === 'string') {
        pushOption({ id: `var-${idx}`, label: v, weight: v });
        return;
      }
      const sizeStr = v.size ? String(v.size).trim() : '';
      const colorStr = v.color ? String(v.color).trim() : '';
      const weightStr = v.weight ? String(v.weight).trim() : '';
      const label =
        v.label ||
        v.name ||
        v.title ||
        [sizeStr, colorStr, weightStr].filter(Boolean).join(' / ') ||
        v.sku ||
        `Option ${idx + 1}`;
      pushOption({
        id: String(v.id || v._id || `var-${idx}`),
        label: String(label),
        price: parsePriceNum(v.salesPrice ?? v.price),
        oldPrice: parsePriceNum(v.oldPrice ?? v.prevPrice ?? v.regularPrice),
        size: sizeStr || undefined,
        color: colorStr || undefined,
        weight: weightStr || undefined,
      });
    });
  }

  if (options.length === 0 && Array.isArray(product.sizes) && product.sizes.length > 0) {
    product.sizes.forEach((s: any, idx: number) => {
      if (!s) return;
      if (typeof s === 'string') {
        pushOption({ id: `sz-${idx}`, label: s, size: s });
        return;
      }
      const label = s.label || s.name || s.size || s.weight || `Size ${idx + 1}`;
      pushOption({
        id: String(s.id || `sz-${idx}`),
        label: String(label),
        price: parsePriceNum(s.salesPrice ?? s.price),
        oldPrice: parsePriceNum(s.oldPrice ?? s.prevPrice),
        size: String(s.size || label),
      });
    });
  }

  if (options.length === 0 && Array.isArray(product.colors) && product.colors.length > 0) {
    product.colors.forEach((c: any, idx: number) => {
      if (!c) return;
      if (typeof c === 'string') {
        pushOption({ id: `col-${idx}`, label: c, color: c });
        return;
      }
      const label = c.label || c.name || c.color || `Color ${idx + 1}`;
      pushOption({
        id: String(c.id || `col-${idx}`),
        label: String(label),
        price: parsePriceNum(c.salesPrice ?? c.price),
        oldPrice: parsePriceNum(c.oldPrice ?? c.prevPrice),
        color: String(c.color || label),
      });
    });
  }

  return options;
}

export function hasSelectableVariants(product: any): boolean {
  return extractProductVariants(product).length > 1;
}
