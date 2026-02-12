/**
 * API HELPER - Универсальный модуль для всех запросов к бэкенду
 * =============================================================
 * Автоматически добавляет токен авторизации во все запросы
 * Обрабатывает ошибки и редиректы на логин при 401
 */

const API_URL = 'https://api.avacloude.com';

/**
 * Получает заголовки с токеном авторизации
 */
const getHeaders = (): HeadersInit => {
  const token = localStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return headers;
};

/**
 * Обработка ответа от сервера
 */
const handleResponse = async (response: Response) => {
  // Если 401 - токен невалидный, редирект на логин
  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }
  
  // Если другая ошибка
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }
  
  // Успешный ответ
  return response.json();
};

/**
 * API объект с методами для всех типов запросов
 */
export const api = {
  /**
   * GET запрос
   * @param url - путь API (например: '/api/avatars/list')
   * @param params - query параметры (опционально)
   */
  get: async (url: string, params?: Record<string, any>) => {
    let fullUrl = `${API_URL}${url}`;
    
    // Добавляем query параметры
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        fullUrl += `?${queryString}`;
      }
    }
    
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: getHeaders(),
    });
    
    return handleResponse(response);
  },

  /**
   * POST запрос
   * @param url - путь API
   * @param data - тело запроса (опционально)
   */
  post: async (url: string, data?: any) => {
    const response = await fetch(`${API_URL}${url}`, {
      method: 'POST',
      headers: getHeaders(),
      body: data ? JSON.stringify(data) : undefined,
    });
    
    return handleResponse(response);
  },

  /**
   * PUT запрос
   * @param url - путь API
   * @param data - тело запроса
   */
  put: async (url: string, data: any) => {
    const response = await fetch(`${API_URL}${url}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    
    return handleResponse(response);
  },

  /**
   * DELETE запрос
   * @param url - путь API
   */
  delete: async (url: string) => {
    const response = await fetch(`${API_URL}${url}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    
    return handleResponse(response);
  },

  /**
   * PATCH запрос
   * @param url - путь API
   * @param data - тело запроса
   */
  patch: async (url: string, data: any) => {
    const response = await fetch(`${API_URL}${url}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    
    return handleResponse(response);
  },

  /**
   * Загрузка файла (multipart/form-data)
   * @param url - путь API
   * @param formData - FormData с файлами
   */
  upload: async (url: string, formData: FormData) => {
    const token = localStorage.getItem('token');
    const headers: HeadersInit = {};
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    // НЕ добавляем Content-Type - браузер сам установит с boundary
    
    const response = await fetch(`${API_URL}${url}`, {
      method: 'POST',
      headers,
      body: formData,
    });
    
    return handleResponse(response);
  },
};

/**
 * Экспортируем константу API_URL для особых случаев
 */
export { API_URL };

/**
 * ПРИМЕРЫ ИСПОЛЬЗОВАНИЯ:
 * =======================
 * 
 * // GET запрос
 * const profiles = await api.get('/api/strategy/profiles');
 * 
 * // GET с параметрами
 * const avatars = await api.get('/api/avatars/list', { 
 *   business_id: '123', 
 *   limit: 50 
 * });
 * 
 * // POST запрос
 * const result = await api.post('/api/strategy/profiles', {
 *   name: 'My Business',
 *   sphere: 'B2C'
 * });
 * 
 * // PUT запрос
 * await api.put('/api/avatars/123', { name: 'New Name' });
 * 
 * // DELETE запрос
 * await api.delete('/api/avatars/123');
 * 
 * // Загрузка файла
 * const formData = new FormData();
 * formData.append('file', file);
 * await api.upload('/api/upload', formData);
 */
