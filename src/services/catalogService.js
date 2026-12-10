import { getDiscountedPrice } from '../utils/formatters';

export function filterAndSortProducts(products, options = {}) {
  const {
    query = '',
    categorySlug = '',
    minPrice = '',
    maxPrice = '',
    inStockOnly = false,
    onSaleOnly = false,
    sortBy = 'featured',
  } = options;

  const normalizedQuery = query.trim().toLowerCase();
  const minVal = minPrice !== '' && !Number.isNaN(Number(minPrice)) ? Number(minPrice) : null;
  const maxVal = maxPrice !== '' && !Number.isNaN(Number(maxPrice)) ? Number(maxPrice) : null;

  const filtered = products.filter((product) => {
    if (!product.isActive) return false;

    if (categorySlug && categorySlug !== 'all' && product.categorySlug !== categorySlug) {
      return false;
    }

    if (normalizedQuery) {
      const haystack = `${product.name} ${product.brand} ${product.categoryName} ${product.subcategory} ${product.sku} ${product.description}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }

    const effectivePrice = getDiscountedPrice(product.price, product.discountPercent);
    if (minVal !== null && effectivePrice < minVal) return false;
    if (maxVal !== null && effectivePrice > maxVal) return false;
    if (inStockOnly && product.stock <= 0) return false;
    if (onSaleOnly && (!product.discountPercent || product.discountPercent <= 0)) return false;

    return true;
  });

  const sorted = [...filtered];
  switch (sortBy) {
    case 'price-asc':
      sorted.sort(
        (a, b) =>
          getDiscountedPrice(a.price, a.discountPercent) -
          getDiscountedPrice(b.price, b.discountPercent)
      );
      break;
    case 'price-desc':
      sorted.sort(
        (a, b) =>
          getDiscountedPrice(b.price, b.discountPercent) -
          getDiscountedPrice(a.price, a.discountPercent)
      );
      break;
    case 'popular':
      sorted.sort((a, b) => b.reviewCount * b.rating - a.reviewCount * a.rating);
      break;
    case 'newest':
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
      break;
  }

  return sorted;
}

export function getRelatedProducts(products, currentProduct, count = 4) {
  if (!currentProduct) return [];
  const sameCategory = products.filter(
    (p) => p.isActive && p.id !== currentProduct.id && p.categorySlug === currentProduct.categorySlug
  );
  const others = products.filter(
    (p) => p.isActive && p.id !== currentProduct.id && p.categorySlug !== currentProduct.categorySlug
  );
  return [...sameCategory, ...others].slice(0, count);
}
