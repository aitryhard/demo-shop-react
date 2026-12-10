// Работа с localStorage вынесена отдельно: при переходе на Django API
// достаточно заменить эти две функции на запросы fetch(), не трогая экраны.

export const STORAGE_KEY = "pr_de_state_variantA";

export function loadFromStorage(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallbackValue;
    }
    return JSON.parse(raw);
  } catch {
    return fallbackValue;
  }
}

export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Хранилище может быть недоступно (приватный режим, лимит квоты).
    // Приложение продолжает работать с данными в памяти.
  }
}

export function clearStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ничего не делаем: очистка нужна только для отладки.
  }
}
