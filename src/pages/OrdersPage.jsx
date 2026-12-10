import { useMemo, useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import {
  enrichProduct,
  formatDate,
  formatPrice,
  getOrderTotal,
} from "../utils/catalogLogic";

export default function OrdersPage({
  orders,
  products,
  categories,
  user,
  isAdmin,
  clients,
  onCreateOrder,
  onDeleteOrder,
  onUpdateOrderDate,
  onDeleteOrderItem,
  onBack,
}) {
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [pickProductId, setPickProductId] = useState(null);
  const [pickVariantId, setPickVariantId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [quantityError, setQuantityError] = useState("");
  const [creatorItems, setCreatorItems] = useState([]);
  const [expandedOrders, setExpandedOrders] = useState([]);
  const [dateDrafts, setDateDrafts] = useState({});
  const [dialog, setDialog] = useState(null);

  const enrichedProducts = useMemo(
    () => products.map((product) => enrichProduct(product, categories, orders)),
    [products, categories, orders]
  );

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return enrichedProducts;
    }

    return enrichedProducts.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        product.manufacturer.toLowerCase().includes(query)
    );
  }, [enrichedProducts, search]);

  const pickedProduct = products.find((product) => product.id === pickProductId) ?? null;
  const pickedVariant =
    pickedProduct?.variants.find((variant) => variant.id === pickVariantId) ?? null;

  const toggleOrder = (orderId) => {
    setExpandedOrders((previous) =>
      previous.includes(orderId)
        ? previous.filter((id) => id !== orderId)
        : [...previous, orderId]
    );
  };

  const resetCreator = () => {
    setCreatorOpen(false);
    setClientId(clients[0]?.id ?? "");
    setSearch("");
    setPickProductId(null);
    setPickVariantId(null);
    setQuantity("1");
    setQuantityError("");
    setCreatorItems([]);
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;

    if (!/^\d*$/.test(raw)) {
      setQuantityError("Введите целое положительное число.");
      return;
    }

    if (raw !== "" && Number(raw) === 0) {
      setQuantityError("Количество должно быть больше нуля.");
      setQuantity(raw);
      return;
    }

    if (pickedVariant && raw !== "" && Number(raw) > pickedVariant.quantity) {
      setQuantityError(`Доступно не более ${pickedVariant.quantity} шт.`);
      setQuantity(raw);
      return;
    }

    setQuantityError("");
    setQuantity(raw);
  };

  const handleAddCreatorItem = () => {
    if (!pickedProduct || !pickedVariant) {
      setQuantityError("Выберите модель и размер.");
      return;
    }

    const parsed = Number(quantity);

    if (quantity === "" || Number.isNaN(parsed) || parsed <= 0) {
      setQuantityError("Количество должно быть целым числом больше нуля.");
      return;
    }

    if (parsed > pickedVariant.quantity) {
      setQuantityError(`Доступно не более ${pickedVariant.quantity} шт.`);
      return;
    }

    const view = enrichProduct(pickedProduct, categories, orders);

    setCreatorItems((previous) => [
      ...previous,
      {
        variant_id: pickedVariant.id,
        product_id: pickedProduct.id,
        product_name: pickedProduct.name,
        manufacturer_name: pickedProduct.manufacturer_name,
        size: pickedVariant.size,
        quantity: parsed,
        unit_price: view.finalPrice,
      },
    ]);
    setPickProductId(null);
    setPickVariantId(null);
    setQuantity("1");
    setQuantityError("");
  };

  const handleSaveCreator = () => {
    const client = clients.find((entry) => entry.id === Number(clientId));

    if (!client) {
      setQuantityError("Выберите клиента.");
      return;
    }

    if (creatorItems.length === 0) {
      setQuantityError("Добавьте хотя бы одну позицию.");
      return;
    }

    onCreateOrder(client, creatorItems);
    resetCreator();
  };

  return (
    <section>
      <div className="page-bar">
        <div>
          <h1>Управление заказами</h1>
          <p className="field-hint">
            Вы вошли как {user.full_name} ({user.role_name}).
            {isAdmin
              ? " Доступны изменение даты и удаление отдельных позиций."
              : " Редактирование даты и состава заказа доступно администратору."}
          </p>
        </div>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      <div className="orders-toolbar">
        <button
          type="button"
          className={creatorOpen ? "btn" : "btn btn-primary"}
          onClick={() => (creatorOpen ? resetCreator() : setCreatorOpen(true))}
        >
          {creatorOpen ? "Свернуть форму" : "Добавить заказ"}
        </button>
        <span className="field-hint">Всего заказов: {orders.length}</span>
      </div>

      {creatorOpen && (
        <div className="panel creator">
          <h2 className="creator-title">Новый заказ</h2>

          <div className="creator-row">
            <label htmlFor="client-select">
              <strong>Клиент</strong>
            </label>
            <select
              id="client-select"
              className="select"
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
            >
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.full_name}
                </option>
              ))}
            </select>
          </div>

          <input
            className="input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск модели по названию или производителю..."
          />

          <div className="creator-products">
            {visibleProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                className={`creator-product${pickProductId === product.id ? " active" : ""}`}
                onClick={() => {
                  setPickProductId(product.id);
                  setPickVariantId(null);
                  setQuantity("1");
                  setQuantityError("");
                }}
              >
                <span className="creator-product-name">{product.name}</span>
                <span className="field-hint">
                  {product.manufacturer} · {formatPrice(product.finalPrice)}
                </span>
              </button>
            ))}
          </div>

          {pickedProduct && (
            <div className="creator-picker">
              <p className="field-hint">Выберите параметр:</p>
              <div className="size-buttons">
                {pickedProduct.variants.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    className={`size-btn${pickVariantId === variant.id ? " active" : ""}`}
                    disabled={variant.quantity === 0}
                    onClick={() => {
                      setPickVariantId(variant.id);
                      setQuantity("1");
                      setQuantityError("");
                    }}
                  >
                    {variant.size}
                    {variant.quantity === 0 ? " — нет" : ` · ${variant.quantity} шт.`}
                  </button>
                ))}
              </div>

              <div className="creator-row">
                <label htmlFor="creator-quantity">
                  <strong>Количество</strong>
                </label>
                <input
                  id="creator-quantity"
                  className="input"
                  inputMode="numeric"
                  value={quantity}
                  onChange={handleQuantityChange}
                />
                <button type="button" className="btn btn-primary" onClick={handleAddCreatorItem}>
                  Добавить позицию
                </button>
              </div>
            </div>
          )}

          {quantityError && <p className="field-error">{quantityError}</p>}

          {creatorItems.length > 0 && (
            <table className="table">
              <thead>
                <tr>
                  <th>Товар</th>
                  <th>Размер</th>
                  <th>Кол-во</th>
                  <th>Цена</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {creatorItems.map((item, index) => (
                  <tr key={`${item.variant_id}-${index}`}>
                    <td>
                      {item.manufacturer_name} | {item.product_name}
                    </td>
                    <td>{item.size}</td>
                    <td>{item.quantity}</td>
                    <td>{formatPrice(item.unit_price)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() =>
                          setCreatorItems((previous) =>
                            previous.filter((_, itemIndex) => itemIndex !== index)
                          )
                        }
                      >
                        Убрать
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="form-actions">
            <button type="button" className="btn" onClick={resetCreator}>
              Отмена
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSaveCreator}>
              Сохранить заказ
            </button>
          </div>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="panel">Заказов пока нет.</div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const isExpanded = expandedOrders.includes(order.id);
            const dateValue = dateDrafts[order.id] ?? order.order_date;

            return (
              <article key={order.id} className="panel order-card">
                <div className="order-head">
                  <div>
                    <div className="order-number">Заказ №{order.id}</div>
                    <div className="field-hint">
                      Клиент: {order.client_full_name} · позиций: {order.items.length}
                    </div>
                  </div>

                  <div className="order-date">
                    {isAdmin ? (
                      <>
                        <label htmlFor={`date-${order.id}`}>
                          <span className="field-hint">Дата заказа</span>
                        </label>
                        <input
                          id={`date-${order.id}`}
                          type="date"
                          className="input"
                          value={dateValue}
                          onChange={(event) =>
                            setDateDrafts((previous) => ({
                              ...previous,
                              [order.id]: event.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn"
                          onClick={() => onUpdateOrderDate(order.id, dateValue)}
                        >
                          Сохранить дату
                        </button>
                      </>
                    ) : (
                      <span className="order-date-text">{formatDate(order.order_date)}</span>
                    )}
                  </div>
                </div>

                <div className="order-sum">
                  Сумма заказа: <strong>{formatPrice(getOrderTotal(order))}</strong>
                </div>

                <div className="order-actions">
                  <button type="button" className="btn" onClick={() => toggleOrder(order.id)}>
                    {isExpanded ? "Скрыть состав" : `Показать состав (${order.items.length})`}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() =>
                      setDialog({
                        title: `Удалить заказ №${order.id}?`,
                        message:
                          "Заказ будет удалён без возможности восстановления, а товары вернутся в остатки.",
                        confirmLabel: "Удалить заказ",
                        action: () => onDeleteOrder(order.id),
                      })
                    }
                  >
                    Удалить заказ
                  </button>
                </div>

                {isExpanded && (
                  <table className="table order-items">
                    <thead>
                      <tr>
                        <th>Модель</th>
                        <th>Параметр</th>
                        <th>Кол-во</th>
                        <th>Цена</th>
                        <th>Сумма</th>
                        {isAdmin && <th />}
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => (
                        <tr key={item.id}>
                          <td>
                            {item.manufacturer_name} | {item.product_name}
                          </td>
                          <td>{item.size}</td>
                          <td>{item.quantity}</td>
                          <td>{formatPrice(item.unit_price)}</td>
                          <td>{formatPrice(item.unit_price * item.quantity)}</td>
                          {isAdmin && (
                            <td>
                              <button
                                type="button"
                                className="btn btn-danger"
                                onClick={() =>
                                  setDialog({
                                    title: "Удалить позицию из заказа?",
                                    message: `«${item.product_name}» (${item.size}) будет удалена, а ${item.quantity} шт. вернутся в остатки. Операция необратима.`,
                                    confirmLabel: "Удалить позицию",
                                    action: () => onDeleteOrderItem(order.id, item.id),
                                  })
                                }
                              >
                                Удалить позицию
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        dialog={dialog}
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          dialog?.action?.();
          setDialog(null);
        }}
      />
    </section>
  );
}
