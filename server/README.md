# de-store API — серверная часть магазина «Шаг вперёд» (вариант А)

REST API на **Node.js + Express + Sequelize + PostgreSQL** для приложения из предыдущей практики.
Данные берутся из `data/mockData.json` (вариант А — обувь), изменения хранятся в PostgreSQL.

## Стек

- Node.js 18+
- Express 4
- Sequelize 6 + `pg` / `pg-hstore`
- PostgreSQL 14+
- `cors`, `dotenv`, `nodemon`

## Структура

```
server/
  src/
    config/db.js            — подключение Sequelize
    models/                 — Category, User, Product, Order + связи
    routes/                 — auth, categories, products, orders
    middleware/auth.js      — проверка заголовка x-user-id
    utils/pricing.js        — скидка 25%, расчёт finalPrice
    app.js                  — express, cors, json, маршруты, обработка ошибок
    server.js               — запуск
  data/mockData.json        — стартовые данные (вариант А)
  seed.js                   — создание таблиц и заполнение
  screenshots/              — скриншоты проверок
  postman_collection.json   — коллекция для Postman/Thunder Client
  .env.example
```

## Установка и запуск

```bash
cd server
npm install

# 1. Создать базу
createdb -U postgres de_store

# 2. Настроить окружение
cp .env.example .env      # и заполнить значения

# 3. Создать таблицы и залить данные
npm run seed

# 4. Запустить сервер
npm run dev               # или npm start
```

Сервер поднимется на `http://localhost:4000`, проверка: `GET /api/health`.

### .env

```
DB_NAME=de_store
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=127.0.0.1
DB_PORT=5432
PORT=4000
```

## Модели и связи

| Модель | Поля |
|---|---|
| `Category` | id, name (unique, not null) |
| `User` | id, login (unique, not null), fullName, role: `client` / `manager` / `admin` |
| `Product` | id, name, description, price (≥ 0), stock (int ≥ 0), image (null допустим), manufacturer, composition, sizes (JSONB), categoryId |
| `Order` | id, userId, productId, quantity (int ≥ 1), totalPrice, status: `new` / `completed` / `cancelled`, createdAt |

Связи: `Category 1—N Product`, `User 1—N Order`, `Product 1—N Order`.

## Эндпоинты

| Метод | Путь | Описание |
|---|---|---|
| POST | `/api/auth/login` | `{ login }` → `{ id, login, fullName, role }`, 404 если не найден |
| GET | `/api/categories` | список категорий |
| GET | `/api/products` | каталог: `?search=`, `?categoryId=`, `?sort=price_asc\|price_desc` |
| GET | `/api/products/:id` | один товар, 404 если нет |
| GET | `/api/orders` | заказы; менеджер/админ — все, клиент — свои |
| POST | `/api/orders` | `{ productId, quantity }` → 201, списание остатка |
| PATCH | `/api/orders/:id` | `{ status }`; отмена возвращает остаток |
| DELETE | `/api/orders/:id` | только `admin`, иначе 403 |

Для `/api/orders` обязателен заголовок `x-user-id`; без него или с неизвестным id — 401.

### Скидка 25%

Товар получает скидку, если по нему не было **неотменённых** заказов за последний месяц.
В ответе товара всегда есть `discountPercent` (25 или 0) и `finalPrice`.

### Пример

```http
POST /api/orders
x-user-id: 1
Content-Type: application/json

{ "productId": 1, "quantity": 2 }
```

Ответ `201`:

```json
{
  "id": 4,
  "userId": 1,
  "productId": 1,
  "quantity": 2,
  "totalPrice": 8400,
  "status": "new",
  "product": { "id": 1, "name": "Кроссовки беговые AirRun", "stock": 10, "...": "..." },
  "user": { "id": 1, "login": "client1", "fullName": "Иванов Алексей Сергеевич", "role": "client" }
}
```

## Проверки (скриншоты в `screenshots/`)

| № | Что проверялось | Файл | Статус |
|---|---|---|---|
| 1 | Вход клиентом / менеджером / админом | `01..03` | 200 |
| 2 | Вход с несуществующим логином | `04-login-404` | 404 |
| 3 | Поиск по названию | `05-products-search` | 200 |
| 4 | Фильтр по категории | `06-products-category` | 200 |
| 5 | Сортировка по цене | `07-products-sort-desc` | 200 |
| 6 | Поиск + категория + сортировка вместе | `08-products-combined` | 200 |
| 7 | Один товар / несуществующий товар | `09`, `10` | 200 / 404 |
| 8 | Создание заказа | `11-order-created-201` | 201 |
| 9 | Заказ больше остатка | `12-order-400-over-stock` | 400 |
| 10 | Остаток после заказа | `13-stock-after-order` | stock 12 → 10 |
| 11 | Отмена заказа | `14-order-cancelled-200` | 200 |
| 12 | Повторная отмена | `15-order-cancel-again-400` | 400 |
| 13 | Остаток вернулся | `16-stock-returned` | stock 10 → 12 |
| 14 | Удаление менеджером | `18-order-delete-403-manager` | 403 |
| 15 | Удаление администратором | `19-order-delete-200-admin` | 200 |
| 16 | Клиент видит только свои заказы | `20-orders-client-only` | 200 |
| 17 | Менеджер видит все заказы | `21-orders-manager-all` | 200 |
| 18 | Запрос без `x-user-id` | `22-orders-401-no-header` | 401 |

Коллекция `postman_collection.json` — импортировать в Postman (Import → File) или в Thunder Client (Import → From File).

## Повторный seed

`npm run seed` вызывает `sequelize.sync({ force: true })`, то есть пересоздаёт таблицы и заново заливает данные — дублей не будет.
Чтобы вернуть исходные остатки после ручных тестов, просто запустите seed ещё раз.
