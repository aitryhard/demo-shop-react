import { useEffect, useState } from "react";
import rawMockData from "./data/mockData.json";
import { loadFromStorage, saveToStorage, STORAGE_KEY } from "./services/storage";
import { changeStock, getNextOrderId, todayIsoDate } from "./utils/catalogLogic";
import Header from "./components/Header.jsx";
import Notification from "./components/Notification.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import CatalogPage from "./pages/CatalogPage.jsx";
import ProductDetailPage from "./pages/ProductDetailPage.jsx";
import OrdersPage from "./pages/OrdersPage.jsx";

// Активный вариант данных: variantA — обувь, variantB — спортинвентарь.
const ACTIVE_VARIANT = "variantA";
const dataset = rawMockData[ACTIVE_VARIANT];
const COMPANY_NAME = dataset.companyName;
const USERS = dataset.users;
const CATEGORIES = dataset.categories;

const PAGE_TITLES = {
  catalog: `${COMPANY_NAME} — Каталог товаров`,
  login: `${COMPANY_NAME} — Вход в систему`,
  detail: `${COMPANY_NAME} — Карточка товара`,
  orders: `${COMPANY_NAME} — Управление заказами`,
};

function loadInitialState() {
  const fallback = { products: dataset.products, orders: dataset.orders };
  const saved = loadFromStorage(STORAGE_KEY, null);

  if (!saved || !Array.isArray(saved.products) || !Array.isArray(saved.orders)) {
    return fallback;
  }

  return saved;
}

export default function App() {
  const [initialState] = useState(loadInitialState);
  const [products, setProducts] = useState(initialState.products);
  const [orders, setOrders] = useState(initialState.orders);

  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState("catalog");
  const [prevScreen, setPrevScreen] = useState("catalog");
  const [selectedProductId, setSelectedProductId] = useState(null);

  const [draftItems, setDraftItems] = useState([]);
  const [notice, setNotice] = useState(null);

  const canManageOrders =
    user !== null && (user.role_code === "manager" || user.role_code === "admin");
  const isAdmin = user !== null && user.role_code === "admin";

  useEffect(() => {
    document.title = PAGE_TITLES[screen] ?? COMPANY_NAME;
  }, [screen]);

  useEffect(() => {
    saveToStorage(STORAGE_KEY, { products, orders });
  }, [products, orders]);

  // Защита экрана заказов: гость и клиент туда не попадают.
  useEffect(() => {
    if (screen === "orders" && !canManageOrders) {
      setScreen("catalog");
      setNotice({
        type: "warning",
        title: "Доступ ограничен",
        message: "Раздел заказов доступен только менеджеру и администратору.",
      });
    }
  }, [screen, canManageOrders]);

  const navigateTo = (nextScreen) => {
    setPrevScreen(screen);
    setScreen(nextScreen);
  };

  const handleBack = () => {
    if (prevScreen && prevScreen !== screen) {
      setScreen(prevScreen);
      return;
    }

    setScreen("catalog");
  };

  const openProduct = (productId) => {
    setSelectedProductId(productId);
    navigateTo("detail");
  };

  const handleLogin = (loginValue) => {
    const cleaned = loginValue.trim();

    if (cleaned === "") {
      setNotice({
        type: "error",
        title: "Пустой логин",
        message: "Введите логин, например client1, manager1 или admin1.",
      });
      return;
    }

    const foundUser = USERS.find((item) => item.login === cleaned);

    if (!foundUser) {
      setNotice({
        type: "error",
        title: "Пользователь не найден",
        message: `Логин «${cleaned}» не зарегистрирован в системе.`,
      });
      return;
    }

    setUser(foundUser);
    setScreen("catalog");
    setPrevScreen("catalog");
    setNotice({
      type: "info",
      title: "Вход выполнен",
      message: `Добро пожаловать, ${foundUser.full_name}. Ваша роль: ${foundUser.role_name}.`,
    });
  };

  const handleLogout = () => {
    setUser(null);
    setDraftItems([]);
    setSelectedProductId(null);
    setScreen("catalog");
    setPrevScreen("catalog");
    setNotice({
      type: "info",
      title: "Вы вышли из системы",
      message: "Каталог по-прежнему доступен в гостевом режиме.",
    });
  };

  const handleAddDraftItem = (item) => {
    const product = products.find((entry) => entry.id === item.product_id);
    const variant = product?.variants.find((entry) => entry.id === item.variant_id);

    if (!variant) {
      return;
    }

    setDraftItems((previous) => {
      const existing = previous.find((entry) => entry.variant_id === item.variant_id);

      if (!existing) {
        return [...previous, item];
      }

      return previous.map((entry) => {
        if (entry.variant_id !== item.variant_id) {
          return entry;
        }

        const nextQuantity = Math.min(entry.quantity + item.quantity, variant.quantity);
        return { ...entry, quantity: nextQuantity };
      });
    });

    setNotice({
      type: "info",
      title: "Добавлено в заказ",
      message: `${item.product_name}, размер ${item.size}: ${item.quantity} шт.`,
    });
  };

  const handleRemoveDraftItem = (variantId) => {
    setDraftItems((previous) => previous.filter((item) => item.variant_id !== variantId));
  };

  const handleCancelOrder = () => {
    setDraftItems([]);
    setNotice({
      type: "warning",
      title: "Заказ отменён",
      message: "Черновик заказа очищен, остатки не изменились.",
    });
  };

  const handleConfirmOrder = () => {
    if (!user) {
      setNotice({
        type: "error",
        title: "Нужен вход",
        message: "Оформление заказа доступно только авторизованным пользователям.",
      });
      setScreen("login");
      return;
    }

    if (draftItems.length === 0) {
      setNotice({
        type: "warning",
        title: "Заказ пуст",
        message: "Добавьте хотя бы одну позицию, чтобы оформить заказ.",
      });
      return;
    }

    const hasStockProblem = draftItems.some((item) => {
      const product = products.find((entry) => entry.id === item.product_id);
      const variant = product?.variants.find((entry) => entry.id === item.variant_id);
      return !variant || variant.quantity < item.quantity;
    });

    if (hasStockProblem) {
      setNotice({
        type: "error",
        title: "Недостаточно товара",
        message: "Остатки изменились. Проверьте количество и соберите заказ заново.",
      });
      return;
    }

    const newOrder = {
      id: getNextOrderId(orders),
      user_id: user.id,
      client_full_name: user.full_name,
      order_date: todayIsoDate(),
      items: draftItems.map((item, index) => ({
        id: Date.now() + index,
        variant_id: item.variant_id,
        product_id: item.product_id,
        product_name: item.product_name,
        manufacturer_name: item.manufacturer_name,
        size: item.size,
        quantity: item.quantity,
        unit_price: item.unit_price,
      })),
    };

    setOrders((previous) => [newOrder, ...previous]);
    setProducts((previous) => changeStock(previous, draftItems, -1));
    setDraftItems([]);
    setScreen("catalog");
    setPrevScreen("catalog");
    setNotice({
      type: "info",
      title: "Заказ оформлен",
      message: `Заказ №${newOrder.id} сохранён, остатки товаров обновлены.`,
    });
  };

  const handleDeleteOrder = (orderId) => {
    const targetOrder = orders.find((order) => order.id === orderId);

    if (!targetOrder) {
      return;
    }

    setProducts((previous) => changeStock(previous, targetOrder.items, 1));
    setOrders((previous) => previous.filter((order) => order.id !== orderId));
    setNotice({
      type: "info",
      title: "Заказ удалён",
      message: `Заказ №${orderId} удалён, товары возвращены в остатки.`,
    });
  };

  const handleUpdateOrderDate = (orderId, nextDate) => {
    if (!nextDate) {
      setNotice({
        type: "error",
        title: "Некорректная дата",
        message: "Укажите дату в формате ГГГГ-ММ-ДД.",
      });
      return;
    }

    setOrders((previous) =>
      previous.map((order) =>
        order.id === orderId ? { ...order, order_date: nextDate } : order
      )
    );
    setNotice({
      type: "info",
      title: "Дата изменена",
      message: `Заказ №${orderId}: новая дата ${nextDate}.`,
    });
  };

  const handleDeleteOrderItem = (orderId, itemId) => {
    const targetOrder = orders.find((order) => order.id === orderId);

    if (!targetOrder) {
      return;
    }

    const targetItem = targetOrder.items.find((item) => item.id === itemId);

    if (!targetItem) {
      return;
    }

    setProducts((previous) => changeStock(previous, [targetItem], 1));

    const nextItems = targetOrder.items.filter((item) => item.id !== itemId);

    if (nextItems.length === 0) {
      setOrders((previous) => previous.filter((order) => order.id !== orderId));
      setNotice({
        type: "info",
        title: "Позиция удалена",
        message: "В заказе не осталось позиций, поэтому заказ удалён целиком.",
      });
      return;
    }

    setOrders((previous) =>
      previous.map((order) => (order.id === orderId ? { ...order, items: nextItems } : order))
    );
    setNotice({
      type: "info",
      title: "Позиция удалена",
      message: `${targetItem.product_name} (${targetItem.size}) возвращён на склад.`,
    });
  };

  const handleCreateOrderForManager = (clientUser, items) => {
    if (!clientUser || items.length === 0) {
      return;
    }

    const newOrder = {
      id: getNextOrderId(orders),
      user_id: clientUser.id,
      client_full_name: clientUser.full_name,
      order_date: todayIsoDate(),
      items: items.map((item, index) => ({ ...item, id: Date.now() + index })),
    };

    setOrders((previous) => [newOrder, ...previous]);
    setProducts((previous) => changeStock(previous, items, -1));
    setNotice({
      type: "info",
      title: "Заказ добавлен",
      message: `Заказ №${newOrder.id} для ${clientUser.full_name} сохранён.`,
    });
  };

  const selectedProduct = products.find((product) => product.id === selectedProductId);

  return (
    <div className="app-shell">
      <Header
        companyName={COMPANY_NAME}
        user={user}
        canManageOrders={canManageOrders}
        onGoCatalog={() => navigateTo("catalog")}
        onGoLogin={() => navigateTo("login")}
        onGoOrders={() => navigateTo("orders")}
        onLogout={handleLogout}
      />

      <main className="container">
        <Notification notice={notice} onClose={() => setNotice(null)} />

        {screen === "login" && (
          <LoginPage onLogin={handleLogin} onBack={handleBack} />
        )}

        {screen === "catalog" && (
          <CatalogPage
            products={products}
            orders={orders}
            categories={CATEGORIES}
            user={user}
            onOpenProduct={openProduct}
          />
        )}

        {screen === "detail" && (
          <ProductDetailPage
            product={selectedProduct}
            categories={CATEGORIES}
            orders={orders}
            user={user}
            draftItems={draftItems}
            onAddToDraft={handleAddDraftItem}
            onRemoveDraftItem={handleRemoveDraftItem}
            onConfirmOrder={handleConfirmOrder}
            onCancelOrder={handleCancelOrder}
            onGoLogin={() => navigateTo("login")}
            onBack={handleBack}
          />
        )}

        {screen === "orders" && canManageOrders && (
          <OrdersPage
            orders={orders}
            products={products}
            categories={CATEGORIES}
            user={user}
            isAdmin={isAdmin}
            clients={USERS.filter((entry) => entry.role_code === "client")}
            onCreateOrder={handleCreateOrderForManager}
            onDeleteOrder={handleDeleteOrder}
            onUpdateOrderDate={handleUpdateOrderDate}
            onDeleteOrderItem={handleDeleteOrderItem}
            onBack={handleBack}
          />
        )}
      </main>
    </div>
  );
}
