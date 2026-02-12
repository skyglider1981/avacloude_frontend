import { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';

interface Avatar {
  id: string;
  name: string;
  age: number;
  profession: string;
  business_id: string;
  segment_id: string;
  product_id: string;
}

interface Business {
  id: string;
  name: string;
}

interface Segment {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  response_time_ms?: number;
}

interface Session {
  id: string;
  avatar_id: string;
  avatar_name: string;
  avatar_snapshot: any;
  total_messages: number;
  status: string;
  created_at: string;
}

export default function Interactive() {
  // Данные
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  
  // Фильтры
  const [selectedBusiness, setSelectedBusiness] = useState<string>('');
  const [selectedSegment, setSelectedSegment] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [selectedPsychotype, setSelectedPsychotype] = useState<string>('');
  
  // Сессия и чат
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Настройки
  const [settings, setSettings] = useState({
    use_deep_thinking: true,
    use_memory: true,
    psychotype_modifiers: true,
    randomize_mood: true,
    speech_style: 'auto'
  });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Автоскролл
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Загрузка данных при монтировании
  useEffect(() => {
    fetchBusinesses();
    fetchAvatars();
  }, []);

  // Обновление аватаров при изменении фильтров
  useEffect(() => {
    fetchAvatars();
  }, [selectedBusiness, selectedSegment, selectedProduct]);

  // Загрузка истории чата при смене сессии
  useEffect(() => {
    if (activeSession) {
      fetchChatHistory(activeSession.id);
    } else {
      setMessages([]);
    }
  }, [activeSession]);

  const fetchBusinesses = async () => {
    try {
      const data = await api.get(`/api/strategy/profiles`);
      if (data.success) setBusinesses(data.profiles || []);
    } catch (err) {
      console.error('Error fetching businesses:', err);
    }
  };

  const fetchSegments = async (businessId: string) => {
    if (!businessId) {
      setSegments([]);
      return;
    }
    try {
      const data = await api.get(`/api/segments?business_id=${businessId}`);
      setSegments(data || []);
    } catch (err) {
      console.error('Error fetching segments:', err);
    }
  };

  const fetchProducts = async (businessId: string) => {
    if (!businessId) {
      setProducts([]);
      return;
    }
    try {
      const data = await api.get(`/api/products?business_id=${businessId}`);
      setProducts(data || []);
    } catch (err) {
      console.error('Error fetching products:', err);
    }
  };

  const fetchAvatars = async () => {
    try {
      let url = `/api/interactive/avatars/available?`;
      if (selectedBusiness) url += `business_id=${selectedBusiness}&`;
      if (selectedSegment) url += `segment_id=${selectedSegment}&`;
      
      const data = await api.get(url);
      if (data.success) setAvatars(data.avatars || []);
    } catch (err) {
      console.error('Error fetching avatars:', err);
    }
  };

  const fetchChatHistory = async (sessionId: string) => {
    try {
      const data = await api.get(`/api/interactive/sessions/${sessionId}/history`);
      if (data.success && data.messages) {
        const formattedMessages = data.messages.map((msg: any) => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          created_at: msg.created_at,
          response_time_ms: msg.response_time_ms
        }));
        setMessages(formattedMessages);
      }
    } catch (err) {
      console.error('Error fetching chat history:', err);
    }
  };

  const handleBusinessChange = (businessId: string) => {
    setSelectedBusiness(businessId);
    setSelectedSegment('');
    setSelectedProduct('');
    if (businessId) {
      fetchSegments(businessId);
      fetchProducts(businessId);
    } else {
      setSegments([]);
      setProducts([]);
    }
  };

  const startSession = async (avatarId: string) => {
    try {
      setLoading(true);
      const data = await api.post('/api/interactive/sessions/start', { 
        avatar_id: avatarId, 
        settings 
      });
      
      if (data.success) {
        const newSession = {
          id: data.session_id,
          avatar_id: avatarId,
          avatar_name: data.avatar_snapshot?.avatar?.name || 'Аватар',
          avatar_snapshot: data.avatar_snapshot,
          total_messages: 0,
          status: 'active',
          created_at: new Date().toISOString()
        };
        setActiveSession(newSession);
        // Не очищаем сообщения - fetchChatHistory загрузит их
      } else {
        alert(data.detail || 'Ошибка создания сессии');
      }
    } catch (err) {
      console.error('Error starting session:', err);
      alert('Ошибка при создании сессии');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !activeSession || loading) return;

    const userMessage = inputMessage;
    setInputMessage('');
    
    // Добавляем сообщение пользователя сразу (optimistic update)
    const newUserMsg = {
      id: `temp_${Date.now()}`,
      role: 'user' as const,
      content: userMessage,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, newUserMsg]);

    try {
      setLoading(true);
      const data = await api.post('/api/interactive/chat/message', {
        session_id: activeSession.id,
        message: userMessage
      });

      if (data.success) {
        // Удаляем временное сообщение и добавляем реальное
        setMessages(prev => prev.filter(msg => !msg.id.startsWith('temp_')));
        
        const assistantMsg = {
          id: Date.now().toString(),
          role: 'assistant' as const,
          content: data.reply,
          created_at: new Date().toISOString(),
          response_time_ms: data.response_time_ms
        };
        setMessages(prev => [...prev, assistantMsg]);
      } else {
        // Если ошибка - удаляем временное сообщение
        setMessages(prev => prev.filter(msg => !msg.id.startsWith('temp_')));
        alert(data.detail || 'Ошибка отправки сообщения');
      }
    } catch (err) {
      console.error('Error sending message:', err);
      setMessages(prev => prev.filter(msg => !msg.id.startsWith('temp_')));
      alert('Ошибка сети');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const endSession = async () => {
    if (!activeSession) return;
    
    try {
      await api.post(`/api/interactive/sessions/${activeSession.id}/end`, {});
      setActiveSession(null);
    } catch (err) {
      console.error('Error ending session:', err);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Заголовок */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">💬 Интерактив</h1>
        <p className="text-slate-500">Живая лаборатория аватаров - общайтесь онлайн</p>
      </div>

      {/* Фильтры */}
      <div className="mb-6 bg-white rounded-lg border border-slate-200 p-4">
        <div className="grid grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Бизнес</label>
            <select
              value={selectedBusiness}
              onChange={(e) => handleBusinessChange(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Все бизнесы</option>
              {businesses.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Сегмент</label>
            <select
              value={selectedSegment}
              onChange={(e) => setSelectedSegment(e.target.value)}
              disabled={!selectedBusiness}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50"
            >
              <option value="">Все сегменты</option>
              {segments.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Продукт</label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              disabled={!selectedBusiness}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50"
            >
              <option value="">Все продукты</option>
              {products.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Психотип</label>
            <select
              value={selectedPsychotype}
              onChange={(e) => setSelectedPsychotype(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Все психотипы</option>
              <option value="Консерватор">Консерватор</option>
              <option value="Новатор">Новатор</option>
              <option value="Гедонист">Гедонист</option>
              <option value="Достигатор">Достигатор</option>
            </select>
          </div>
        </div>
        <div className="mt-2 text-sm text-slate-500 flex justify-between">
          <span>Найдено аватаров: {avatars.length}</span>
          {activeSession && (
            <span className="text-blue-600 font-medium">
              💬 Активная сессия: {activeSession.avatar_name}
            </span>
          )}
        </div>
      </div>

      {/* Основной интерфейс */}
      <div className="flex gap-6" style={{ height: 'calc(100vh - 250px)' }}>
        
        {/* ЛЕВАЯ КОЛОНКА - ЧАТ (2/3 ширины) */}
        <div className="flex-1 bg-white rounded-lg border border-slate-200 flex flex-col shadow-sm">
          {activeSession ? (
            <>
              {/* Шапка чата */}
              <div className="px-4 py-3 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-semibold">
                      {activeSession.avatar_name?.charAt(0) || '🤖'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-800">
                          {activeSession.avatar_name}
                        </h3>
                        <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                          {activeSession.avatar_snapshot?.session_modifiers?.personality_trait}
                        </span>
                      </div>
                      <div className="flex gap-3 text-xs text-slate-500">
                        <span>💬 {messages.length} сообщений</span>
                        <span>🎭 {activeSession.avatar_snapshot?.session_modifiers?.current_mood}</span>
                        <span>📊 O:{activeSession.avatar_snapshot?.big5_modified?.O || 50}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => fetchChatHistory(activeSession.id)}
                      className="px-3 py-1 text-sm text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Обновить историю"
                    >
                      🔄
                    </button>
                    <button
                      onClick={endSession}
                      className="px-3 py-1 text-sm text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      Завершить
                    </button>
                  </div>
                </div>
              </div>

              {/* Окно сообщений */}
              <div 
                ref={chatContainerRef}
                className="flex-1 overflow-y-auto p-4 bg-gradient-to-b from-slate-50 to-white"
                style={{ minHeight: '200px' }}
              >
                {messages.length === 0 ? (
                  <div className="text-center text-slate-400 py-12">
                    <div className="text-5xl mb-4 opacity-50">💭</div>
                    <p className="text-lg font-medium text-slate-500">Начните диалог</p>
                    <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
                      Задавайте вопросы, тестируйте реакции аватара, проверяйте консистентность ответов
                    </p>
                    <div className="mt-6 space-y-2 max-w-sm mx-auto">
                      <p className="text-xs text-slate-400">Примеры вопросов:</p>
                      <div className="space-y-1">
                        <button 
                          onClick={() => setInputMessage("Расскажи о себе")}
                          className="text-sm px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 w-full text-left"
                        >
                          • Расскажи о себе
                        </button>
                        <button 
                          onClick={() => setInputMessage("Какие у тебя главные ценности?")}
                          className="text-sm px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 w-full text-left"
                        >
                          • Какие у тебя главные ценности?
                        </button>
                        <button 
                          onClick={() => setInputMessage("Что тебя беспокоит в работе?")}
                          className="text-sm px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 w-full text-left"
                        >
                          • Что тебя беспокоит в работе?
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {messages.map((msg, index) => (
                      <div
                        key={msg.id || index}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 relative ${
                            msg.role === 'user'
                              ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-md shadow-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-md shadow-sm'
                          }`}
                        >
                          {msg.role === 'assistant' && (
                            <div className="absolute -top-2 left-3 w-6 h-6 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center text-xs text-white border border-white">
                              🤖
                            </div>
                          )}
                          <p className="text-sm whitespace-pre-wrap leading-relaxed pt-1">{msg.content}</p>
                          <div className={`text-xs mt-2 flex justify-between items-center ${
                            msg.role === 'user' ? 'text-blue-200' : 'text-slate-400'
                          }`}>
                            <span>
                              {new Date(msg.created_at).toLocaleTimeString([], { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </span>
                            {msg.response_time_ms && (
                              <span className="text-xs opacity-60">
                                {(msg.response_time_ms / 1000).toFixed(1)}s
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {loading && (
                      <div className="flex justify-start">
                        <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                          <div className="flex items-center gap-2">
                            <div className="flex gap-1">
                              <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                              <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                              <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                            </div>
                            <span className="text-xs text-slate-500">Аватар думает...</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Поле ввода */}
              <div className="p-4 border-t border-slate-200 bg-white rounded-b-lg">
                <div className="flex gap-2">
                  <textarea
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="Напишите сообщение аватару... (Enter - отправить, Shift+Enter - новая строка)"
                    className="flex-1 px-4 py-3 border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    rows={3}
                    disabled={loading}
                    style={{ minHeight: '60px', maxHeight: '120px' }}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={loading || !inputMessage.trim()}
                    className={`px-6 rounded-lg transition-all flex items-center justify-center ${
                      loading || !inputMessage.trim()
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 shadow-sm'
                    }`}
                    style={{ minWidth: '60px' }}
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <span className="text-lg">➤</span>
                    )}
                  </button>
                </div>
                <div className="mt-2 flex justify-between text-xs text-slate-400">
                  <span>Используйте настройки справа для изменения поведения аватара</span>
                  <span>{inputMessage.length}/1000</span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
              <div className="text-center max-w-md">
                <div className="text-8xl mb-6 opacity-20">💬</div>
                <p className="text-xl font-medium text-slate-500 mb-3">Выберите аватара для диалога</p>
                <p className="text-sm text-slate-400 mb-6">
                  В интерактивном режиме вы можете общаться с аватарами в реальном времени, 
                  тестировать их реакции, проверять консистентность и собирать инсайты.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                    <p className="text-xs font-medium text-blue-700">🎭 Психотипы</p>
                    <p className="text-xs text-blue-600 mt-1">Тестируйте разные психотипы: консерватор, инноватор и др.</p>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                    <p className="text-xs font-medium text-emerald-700">🧠 Мышление</p>
                    <p className="text-xs text-emerald-600 mt-1">Включите "глубокое мышление" для более осмысленных ответов</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ПРАВАЯ КОЛОНКА - СПИСОК АВАТАРОВ (1/3 ширины) */}
        <div className="w-96 bg-white rounded-lg border border-slate-200 flex flex-col shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800">Доступные аватары</h3>
              <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                {avatars.length}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {avatars.length === 0 ? (
              <div className="text-center text-slate-400 py-12">
                <div className="text-4xl mb-4 opacity-20">👤</div>
                <p className="text-sm text-slate-500">Нет доступных аватаров</p>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedBusiness ? 'Измените фильтры сегмента или продукта' : 'Выберите бизнес для отображения аватаров'}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {avatars.map((avatar) => (
                  <div
                    key={avatar.id}
                    onClick={() => startSession(avatar.id)}
                    className={`p-3 border rounded-lg cursor-pointer transition-all group ${
                      activeSession?.avatar_id === avatar.id
                        ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-blue-100 shadow-sm'
                        : 'border-slate-200 hover:border-blue-300 hover:bg-gradient-to-r hover:from-slate-50 hover:to-blue-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-semibold ${
                        activeSession?.avatar_id === avatar.id
                          ? 'bg-gradient-to-br from-blue-500 to-blue-600'
                          : 'bg-gradient-to-br from-slate-400 to-slate-500 group-hover:from-blue-400 group-hover:to-blue-500'
                      }`}>
                        {avatar.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-slate-800 text-sm truncate">{avatar.name}</p>
                          <div className={`px-2 py-0.5 text-xs rounded-full ${
                            activeSession?.avatar_id === avatar.id
                              ? 'bg-blue-500 text-white'
                              : 'bg-slate-200 text-slate-600 group-hover:bg-blue-500 group-hover:text-white'
                          }`}>
                            💬
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{avatar.age} лет</p>
                        <p className="text-xs text-slate-600 mt-1 truncate">{avatar.profession}</p>
                        <div className="mt-2 flex gap-1">
                          <span className="text-xs px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">
                            #{avatar.segment_id?.slice(0, 3) || 'GEN'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Настройки */}
          <div className="p-3 border-t border-slate-200 bg-gradient-to-r from-slate-50 to-white">
            <p className="text-sm font-medium text-slate-700 mb-3">⚙️ Настройки аватара</p>
            <div className="space-y-2">
              <label className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg cursor-pointer">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                    {settings.use_deep_thinking && <span className="text-white text-xs">✓</span>}
                  </div>
                  <span className="text-sm text-slate-700">🧠 Глубокое мышление</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.use_deep_thinking}
                  onChange={(e) => setSettings({...settings, use_deep_thinking: e.target.checked})}
                  className="sr-only"
                />
              </label>

              <label className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg cursor-pointer">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                    {settings.psychotype_modifiers && <span className="text-white text-xs">✓</span>}
                  </div>
                  <span className="text-sm text-slate-700">🎭 Модификации психотипа</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.psychotype_modifiers}
                  onChange={(e) => setSettings({...settings, psychotype_modifiers: e.target.checked})}
                  className="sr-only"
                />
              </label>

              <label className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg cursor-pointer">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center">
                    {settings.randomize_mood && <span className="text-white text-xs">✓</span>}
                  </div>
                  <span className="text-sm text-slate-700">🎲 Случайное настроение</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.randomize_mood}
                  onChange={(e) => setSettings({...settings, randomize_mood: e.target.checked})}
                  className="sr-only"
                />
              </label>

              <div className="pt-2 border-t border-slate-200">
                <label className="block text-xs font-medium text-slate-600 mb-2">🎤 Стиль речи</label>
                <select
                  value={settings.speech_style}
                  onChange={(e) => setSettings({...settings, speech_style: e.target.value})}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="auto">Авто (по характеру)</option>
                  <option value="brief">Краткий</option>
                  <option value="detailed">Подробный</option>
                  <option value="emotional">Эмоциональный</option>
                  <option value="analytical">Аналитический</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}