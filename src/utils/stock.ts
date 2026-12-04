/**
 * Determine whether a product, dish, medicine, or variant is out of stock
 * across all verticals (Ecommerce, Grocery, Food, Pharmacy, Services).
 */
export function isProductOutOfStock(item: any): boolean {
  if (!item || typeof item !== 'object') return false;

  if (
    item.outOfStock === true ||
    item.isOutOfStock === true ||
    item.inStock === false ||
    item.available === false ||
    item.isAvailable === false
  ) {
    return true;
  }

  const numericStockKeys = ['availableStock', 'stock', 'stockQty', 'stockQuantity'];
  for (const key of numericStockKeys) {
    if (typeof item[key] === 'number' && item[key] <= 0) {
      return true;
    }
  }

  if (
    typeof item.status === 'string' &&
    /out\s*of\s*stock|stock\s*out|unavailable/i.test(item.status)
  ) {
    return true;
  }

  if (item.rawItem && typeof item.rawItem === 'object') {
    return isProductOutOfStock(item.rawItem);
  }

  return false;
}
