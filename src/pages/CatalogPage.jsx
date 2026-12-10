import { useMemo, useState } from "react";
import ProductCard from "../components/ProductCard.jsx";
import { enrichProduct } from "../utils/catalogLogic";

export default function CatalogPage({ products, orders, categories, user, onOpenProduct }) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sortOrder, setSortOrder] = useState("");

  const enrichedProducts = useMemo(
    () => products.map((product) => enrichProduct(product, categories, orders)),
    [products, categories, orders]
  );

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = enrichedProducts.filter((product) => {
      if (categoryId && String(product.category_id) !== categoryId) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query)
      );
    });

    if (sortOrder === "price_asc") {
      return [...filtered].sort((a, b) => a.finalPrice - b.finalPrice);
    }

    if (sortOrder === "price_desc") {
      return [...filtered].sort((a, b) => b.finalPrice - a.finalPrice);
    }

    return filtered;
  }, [enrichedProducts, search, categoryId, sortOrder]);

  return (
    <section>
      <div className="page-bar">
        <h1>Каталог товаров</h1>
        <span className="field-hint">
          Найдено моделей: {visibleProducts.length} из {products.length}
        </span>
      </div>

      {user ? (
        <div className="filters-bar">
          <input
            className="input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск по названию и описанию..."
            aria-label="Поиск по названию и описанию"
          />

          <select
            className="select"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            aria-label="Фильтр по категории"
          >
            <option value="">Все категории</option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            aria-label="Сортировка по цене"
          >
            <option value="">Без сортировки</option>
            <option value="price_asc">Цена: по возрастанию</option>
            <option value="price_desc">Цена: по убыванию</option>
          </select>
        </div>
      ) : (
        <div className="panel guest-hint">
          Вы просматриваете каталог как гость. <strong>Войдите</strong>, чтобы пользоваться
          поиском, фильтрами, сортировкой и оформлять заказы.
        </div>
      )}

      {visibleProducts.length === 0 ? (
        <div className="panel">По вашему запросу ничего не найдено. Измените фильтры.</div>
      ) : (
        <div className="catalog-list">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} onSelect={onOpenProduct} />
          ))}
        </div>
      )}
    </section>
  );
}
