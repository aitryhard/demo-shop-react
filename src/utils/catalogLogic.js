// Чистые функции расчётов: остатки, скидка 25%, суммы заказа.

export const DISCOUNT_PERCENT = 25;
export const DISCOUNT_THRESHOLD = 5;
export const LOW_STOCK_THRESHOLD = 3;

export function getTotalStock(product) {
  return product.variants.reduce((sum, variant) => sum + variant.quantity, 0);
}

// Скидка действует, если по товару НЕ было заказов в прошлом календарном месяце.
// new Date(year, month - 1, 1) корректно обрабатывает январь (месяц -1 = декабрь).
export function hasOrdersInPreviousMonth(productId, orders, today = new Date()) {
  const previousMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const targetYear = previousMonth.getFullYear();
  const targetMonth = previousMonth.getMonth();

  return orders.some((order) => {
    const orderDate = new Date(order.order_date);
    const isSameMonth =
      orderDate.getFullYear() === targetYear && orderDate.getMonth() === targetMonth;

    if (!isSameMonth) {
      return false;
    }

    return order.items.some((item) => item.product_id === productId);
  });
}

export function enrichProduct(product, categories, orders, today = new Date()) {
  const totalStock = getTotalStock(product);
  const hasRecentOrders = hasOrdersInPreviousMonth(product.id, orders, today);
  const discountPercent = hasRecentOrders ? 0 : DISCOUNT_PERCENT;
  const basePrice = product.base_price;
  const finalPrice = Math.round(basePrice * (1 - discountPercent / 100));
  const category = categories.find((item) => item.id === product.category_id);

  return {
    ...product,
    categoryName: category ? category.name : "Без категории",
    manufacturer: product.manufacturer_name,
    totalStock,
    stockLabel: totalStock > DISCOUNT_THRESHOLD ? "много" : "мало",
    isLowStock: totalStock <= LOW_STOCK_THRESHOLD,
    discountPercent,
    basePrice,
    finalPrice,
    imageSrc: product.image && product.image.trim() !== "" ? product.image : "/picture.png",
  };
}

export function getOrderTotal(order) {
  return order.items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
}

// Иммутабельное изменение остатков: direction = -1 списывает, +1 возвращает.
export function changeStock(products, items, direction) {
  return products.map((product) => {
    const relatedItems = items.filter((item) => item.product_id === product.id);

    if (relatedItems.length === 0) {
      return product;
    }

    return {
      ...product,
      variants: product.variants.map((variant) => {
        const related = relatedItems.find((item) => item.variant_id === variant.id);

        if (!related) {
          return variant;
        }

        const nextQuantity = Math.max(0, variant.quantity + direction * related.quantity);
        return { ...variant, quantity: nextQuantity };
      }),
    };
  });
}

export function getNextOrderId(orders) {
  if (orders.length === 0) {
    return 1;
  }

  return Math.max(...orders.map((order) => order.id)) + 1;
}

export function formatPrice(value) {
  return `${new Intl.NumberFormat("ru-RU").format(value)} ₽`;
}

export function formatDate(isoDate) {
  if (!isoDate) {
    return "—";
  }

  const [year, month, day] = isoDate.split("-");
  return `${day}.${month}.${year}`;
}

export function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}
