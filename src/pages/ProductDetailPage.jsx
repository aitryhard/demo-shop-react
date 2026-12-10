import { useState } from "react";
import { enrichProduct, formatPrice, getOrderTotal } from "../utils/catalogLogic";

export default function ProductDetailPage({
  product,
  categories,
  orders,
  user,
  draftItems,
  onAddToDraft,
  onRemoveDraftItem,
  onConfirmOrder,
  onCancelOrder,
  onGoLogin,
  onBack,
}) {
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [fieldError, setFieldError] = useState("");

  if (!product) {
    return (
      <section className="panel">
        <div className="page-bar">
          <h1>Карточка товара</h1>
          <button type="button" className="btn" onClick={onBack}>
            ← Назад
          </button>
        </div>
        <p>Товар не найден. Вернитесь в каталог и выберите модель заново.</p>
      </section>
    );
  }

  const view = enrichProduct(product, categories, orders);
  const selectedVariant = product.variants.find((variant) => variant.id === selectedVariantId) ?? null;
  const draftTotal = getOrderTotal({ items: draftItems });

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  const handleSelectVariant = (variant) => {
    if (variant.quantity === 0) {
      return;
    }
    setSelectedVariantId(variant.id);
    setQuantity("1");
    setFieldError("");
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;

    if (!/^\d*$/.test(raw)) {
      setFieldError("Введите целое положительное число.");
      return;
    }

    if (raw === "") {
      setFieldError("Укажите количество.");
      setQuantity(raw);
      return;
    }

    const parsed = Number(raw);

    if (parsed === 0) {
      setFieldError("Количество должно быть больше нуля.");
      setQuantity(raw);
      return;
    }

    if (selectedVariant && parsed > selectedVariant.quantity) {
      setFieldError(`Доступно не более ${selectedVariant.quantity} шт.`);
      setQuantity(raw);
      return;
    }

    setFieldError("");
    setQuantity(raw);
  };

  const handleAddToDraft = () => {
    if (!user) {
      onGoLogin();
      return;
    }

    if (!selectedVariant) {
      setFieldError("Сначала выберите размер.");
      return;
    }

    const parsed = Number(quantity);

    if (quantity === "" || Number.isNaN(parsed) || parsed <= 0) {
      setFieldError("Количество должно быть целым числом больше нуля.");
      return;
    }

    if (parsed > selectedVariant.quantity) {
      setFieldError(`Доступно не более ${selectedVariant.quantity} шт.`);
      return;
    }

    setFieldError("");
    onAddToDraft({
      variant_id: selectedVariant.id,
      product_id: product.id,
      product_name: product.name,
      manufacturer_name: product.manufacturer_name,
      size: selectedVariant.size,
      quantity: parsed,
      unit_price: view.finalPrice,
    });
  };

  return (
    <section className="panel">
      <div className="page-bar">
        <h1>Карточка товара</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      <div className="detail-grid">
        <div>
          <img
            className="detail-image"
            src={view.imageSrc}
            alt={product.name}
            onError={handleImageError}
          />
        </div>

        <div>
          <h2 className="product-title">
            {product.manufacturer_name} | {product.name}
          </h2>
          <div className="product-meta">
            <span>Категория: {view.categoryName}</span>
            <span>
              Количество на складе: {view.stockLabel} (всего {view.totalStock} шт.)
            </span>
            <span>Состав: {product.composition}</span>
            <span>Описание: {product.description}</span>
          </div>

          <div className="detail-price">
            {view.discountPercent > 0 && (
              <span className="price-old">{formatPrice(view.basePrice)}</span>
            )}
            <span className="price-current">{formatPrice(view.finalPrice)}</span>
            {view.discountPercent > 0 ? (
              <span className="discount-badge">Скидка −{view.discountPercent}%</span>
            ) : (
              <span className="field-hint">Скидка не действует: были заказы в прошлом месяце</span>
            )}
          </div>

          {user ? (
            <div className="order-form">
              <p className="field-hint">Выберите размер (недоступные позиции заблокированы):</p>
              <div className="size-buttons">
                {product.variants.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    className={`size-btn${selectedVariantId === variant.id ? " active" : ""}`}
                    disabled={variant.quantity === 0}
                    onClick={() => handleSelectVariant(variant)}
                    title={variant.quantity === 0 ? "Нет в наличии" : `Остаток: ${variant.quantity}`}
                  >
                    {variant.size}
                    {variant.quantity === 0 ? " — нет" : ` · ${variant.quantity} шт.`}
                  </button>
                ))}
              </div>

              <label htmlFor="quantity-input">
                <strong>Количество</strong>
              </label>
              <input
                id="quantity-input"
                className="input"
                inputMode="numeric"
                value={quantity}
                onChange={handleQuantityChange}
                placeholder="Например: 1"
              />
              {fieldError && <p className="field-error">{fieldError}</p>}

              <div className="form-actions">
                <button type="button" className="btn btn-primary" onClick={handleAddToDraft}>
                  Добавить в заказ
                </button>
              </div>
            </div>
          ) : (
            <div className="panel guest-hint">
              Чтобы выбрать размер и оформить заказ, <strong>войдите в систему</strong>.
              <div className="form-actions">
                <button type="button" className="btn btn-primary" onClick={onGoLogin}>
                  Войти
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="draft-box">
        <h2 className="draft-title">Черновик заказа</h2>

        {draftItems.length === 0 ? (
          <p className="field-hint">Пока пусто. Добавьте позиции из карточки товара.</p>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th>Товар</th>
                  <th>Размер</th>
                  <th>Кол-во</th>
                  <th>Цена</th>
                  <th>Сумма</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {draftItems.map((item) => (
                  <tr key={item.variant_id}>
                    <td>
                      {item.manufacturer_name} | {item.product_name}
                    </td>
                    <td>{item.size}</td>
                    <td>{item.quantity}</td>
                    <td>{formatPrice(item.unit_price)}</td>
                    <td>{formatPrice(item.unit_price * item.quantity)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => onRemoveDraftItem(item.variant_id)}
                      >
                        Убрать
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="draft-total">Итого: {formatPrice(draftTotal)}</p>

            <div className="form-actions">
              <button type="button" className="btn" onClick={onCancelOrder}>
                Отменить заказ
              </button>
              <button type="button" className="btn btn-primary" onClick={onConfirmOrder}>
                Оформить заказ
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
