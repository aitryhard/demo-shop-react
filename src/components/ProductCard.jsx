import { formatPrice } from "../utils/catalogLogic";

export default function ProductCard({ product, onSelect }) {
  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  const cardClass = product.isLowStock ? "product-card low-stock" : "product-card";

  return (
    <article
      className={cardClass}
      onClick={() => onSelect(product.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          onSelect(product.id);
        }
      }}
    >
      <img
        className="product-thumb"
        src={product.imageSrc}
        alt={product.name}
        onError={handleImageError}
      />

      <div>
        <h3 className="product-title">
          {product.manufacturer} | {product.name}
        </h3>
        <div className="product-meta">
          <span>Категория: {product.categoryName}</span>
          <span>Количество: {product.stockLabel}</span>
          <span>Состав: {product.composition}</span>
        </div>
      </div>

      <div className="product-price-col">
        {product.discountPercent > 0 && (
          <span className="price-old">{formatPrice(product.basePrice)}</span>
        )}
        <span className="price-current">{formatPrice(product.finalPrice)}</span>
        {product.discountPercent > 0 ? (
          <span className="discount-badge">Скидка −{product.discountPercent}%</span>
        ) : (
          <span className="product-meta">Без скидки</span>
        )}
      </div>
    </article>
  );
}
