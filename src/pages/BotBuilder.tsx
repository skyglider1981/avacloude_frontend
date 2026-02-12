import { useState, useEffect, useCallback } from 'react';

const API_URL = 'https://api.avacloude.com';

interface Business {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
}

interface ScenarioType {
  id: string;
  name: string;
  description: string;
  messages_count: string;
  duration: string;
}

interface Message {
  step: number;
  delay_hours: number;
  message: string;
  buttons?: { text: string; action: string }[];
}

interface Scenario {
  id?: string;
  name: string;
  scenario_type: string;
  type_info?: ScenarioType;
  messages: Message[];
  messages_count?: number;
  business_id?: string;
}

interface Bot {
  id: string;
  name: string;
  scenario_id: string;
  scenario_name: string;
  scenario_type: string;
  status: string;
  users_count: number;
  created_at: string;
}

export default function BotBuilder() {
  const [tab, setTab] = useState<'scenarios' | 'bots'>('scenarios');
  
  // Данные
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [scenarioTypes, setScenarioTypes] = useState<ScenarioType[]>([]);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [bots, setBots] = useState<Bot[]>([]);
  
  // Выбор
  const [selectedBusinessId, setSelectedBusinessId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedType, setSelectedType] = useState('');
  
  // Состояние
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatedScenario, setGeneratedScenario] = useState<Scenario | null>(null);
  
  // Редактирование сообщения
  const [editingMessage, setEditingMessage] = useState<{ index: number; message: Message } | null>(null);
  
  // Создание бота
  const [showCreateBot, setShowCreateBot] = useState(false);
  const [selectedScenarioForBot, setSelectedScenarioForBot] = useState<Scenario | null>(null);
  const [botName, setBotName] = useState('');
  const [botToken, setBotToken] = useState('');

  useEffect(() => {
    fetchBusinesses();
    fetchScenarioTypes();
    fetchScenarios();
    fetchBots();
  }, []);

  useEffect(() => {
    if (selectedBusinessId) fetchProducts();
  }, [selectedBusinessId]);

  const fetchBusinesses = async () => {
    try {
      const res = await fetch(`${API_URL}/api/strategy/profiles`);
      if (res.ok) {
        const data = await res.json();
        setBusinesses(data);
        if (data.length > 0) setSelectedBusinessId(data[0].id);
      }
    } catch (err) { console.error(err); }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API_URL}/api/products/by-business/${selectedBusinessId}`);
      if (res.ok) setProducts(await res.json());
    } catch (err) { console.error(err); }
  };

  const fetchScenarioTypes = async () => {
    try {
      const res = await fetch(`${API_URL}/api/bots/scenario-types`);
      if (res.ok) {
        const data = await res.json();
        setScenarioTypes(data.types);
        if (data.types.length > 0) setSelectedType(data.types[0].id);
      }
    } catch (err) { console.error(err); }
  };

  const fetchScenarios = async () => {
    try {
      const res = await fetch(`${API_URL}/api/bots/scenarios`);
      if (res.ok) setScenarios(await res.json());
    } catch (err) { console.error(err); }
  };

  const fetchBots = async () => {
    try {
      const res = await fetch(`${API_URL}/api/bots/list`);
      if (res.ok) setBots(await res.json());
    } catch (err) { console.error(err); }
  };

  const handleGenerate = async () => {
    if (!selectedBusinessId || !selectedType) {
      alert('Выберите бизнес и тип сценария');
      return;
    }

    setGenerating(true);
    setGeneratedScenario(null);
    
    try {
      const res = await fetch(`${API_URL}/api/bots/scenarios/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          business_id: selectedBusinessId,
          product_id: selectedProductId || null,
          scenario_type: selectedType
        })
      });
      
      const data = await res.json();
      if (data.success) {
        setGeneratedScenario(data.scenario);
      } else {
        alert('Ошибка: ' + data.error);
      }
    } catch (err) {
      alert('Ошибка генерации');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveScenario = async () => {
    if (!generatedScenario) return;

    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/bots/scenarios/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          business_id: selectedBusinessId,
          product_id: selectedProductId || null,
          name: generatedScenario.name,
          scenario_type: generatedScenario.scenario_type,
          messages: generatedScenario.messages
        })
      });
      
      const data = await res.json();
      if (data.success) {
        alert('✅ Сценарий сохранён!');
        fetchScenarios();
        setGeneratedScenario(null);
      } else {
        alert('Ошибка: ' + data.error);
      }
    } catch (err) {
      alert('Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteScenario = async (id: string) => {
    if (!window.confirm('Удалить сценарий?')) return;
    try {
      await fetch(`${API_URL}/api/bots/scenarios/${id}`, { method: 'DELETE' });
      fetchScenarios();
    } catch (err) { alert('Ошибка'); }
  };

  const handleCreateBot = async () => {
    if (!selectedScenarioForBot || !botName || !botToken) {
      alert('Заполните все поля');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/bots/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario_id: selectedScenarioForBot.id,
          name: botName,
          telegram_token: botToken
        })
      });
      
      const data = await res.json();
      if (data.success) {
        alert('✅ Бот создан!');
        fetchBots();
        setShowCreateBot(false);
        setBotName('');
        setBotToken('');
        setSelectedScenarioForBot(null);
        setTab('bots');
      } else {
        alert('Ошибка: ' + data.error);
      }
    } catch (err) {
      alert('Ошибка создания');
    } finally {
      setSaving(false);
    }
  };

  const handleStartBot = async (botId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/bots/${botId}/start`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        fetchBots();
      } else {
        alert('Ошибка: ' + data.error);
      }
    } catch (err) { alert('Ошибка'); }
  };

  const handleStopBot = async (botId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/bots/${botId}/stop`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        fetchBots();
      } else {
        alert('Ошибка: ' + data.error);
      }
    } catch (err) { alert('Ошибка'); }
  };

  const handleDeleteBot = async (botId: string) => {
    if (!window.confirm('Удалить бота?')) return;
    try {
      await fetch(`${API_URL}/api/bots/${botId}`, { method: 'DELETE' });
      fetchBots();
    } catch (err) { alert('Ошибка'); }
  };

  const updateMessage = (index: number, updates: Partial<Message>) => {
    if (!generatedScenario) return;
    const newMessages = [...generatedScenario.messages];
    newMessages[index] = { ...newMessages[index], ...updates };
    setGeneratedScenario({ ...generatedScenario, messages: newMessages });
  };

  const formatDelay = (hours: number) => {
    if (hours === 0) return 'Сразу';
    if (hours < 24) return `Через ${hours} ч`;
    const days = Math.floor(hours / 24);
    return `Через ${days} ${days === 1 ? 'день' : days < 5 ? 'дня' : 'дней'}`;
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">🤖 Telegram Боты</h1>
          <p className="text-sm text-slate-500">Автоворонки для Telegram</p>
        </div>
        
        {/* Табы */}
        <div className="flex bg-white rounded-lg border border-slate-200 p-1">
          <button
            onClick={() => setTab('scenarios')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === 'scenarios' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            📝 Сценарии
          </button>
          <button
            onClick={() => setTab('bots')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === 'bots' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            🤖 Мои боты
          </button>
        </div>
      </div>

      {/* Вкладка Сценарии */}
      {tab === 'scenarios' && (
        <div className="grid grid-cols-3 gap-6">
          {/* Левая панель — генерация */}
          <div className="col-span-1 space-y-4">
            {/* Выбор бизнеса */}
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <label className="text-xs text-slate-500 block mb-1">Бизнес</label>
              <select
                value={selectedBusinessId}
                onChange={(e) => setSelectedBusinessId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              >
                <option value="">— Выберите —</option>
                {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>

              <label className="text-xs text-slate-500 block mb-1 mt-3">Продукт (опционально)</label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              >
                <option value="">— Все продукты —</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            {/* Выбор типа сценария */}
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <label className="text-xs text-slate-500 block mb-2">Тип сценария</label>
              <div className="space-y-2">
                {scenarioTypes.map(type => (
                  <button
                    key={type.id}
                    onClick={() => setSelectedType(type.id)}
                    className={`w-full p-3 rounded-lg text-left transition-all ${
                      selectedType === type.id
                        ? 'bg-blue-50 border-2 border-blue-500'
                        : 'bg-slate-50 border-2 border-transparent hover:border-slate-200'
                    }`}
                  >
                    <div className="font-medium text-sm">{type.name}</div>
                    <div className="text-xs text-slate-500 mt-1">{type.description}</div>
                    <div className="flex gap-2 mt-2">
                      <span className="text-xs px-2 py-0.5 bg-white rounded">{type.messages_count}</span>
                      <span className="text-xs px-2 py-0.5 bg-white rounded">{type.duration}</span>
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={handleGenerate}
                disabled={generating || !selectedBusinessId}
                className="w-full mt-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {generating ? '⚡ Генерируем...' : '🚀 Сгенерировать сценарий'}
              </button>
            </div>

            {/* Сохранённые сценарии */}
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <label className="text-xs text-slate-500 block mb-2">Сохранённые сценарии</label>
              {scenarios.length === 0 ? (
                <p className="text-sm text-slate-400">Нет сценариев</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {scenarios.map(s => (
                    <div key={s.id} className="p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm text-slate-800 truncate">{s.name}</div>
                          <div className="text-xs text-slate-500 mt-1">
                            {s.type_info?.name} • {s.messages_count} сообщений
                          </div>
                        </div>
                        <div className="flex gap-1 ml-2">
                          <button
                            onClick={() => {
                              setSelectedScenarioForBot(s);
                              setShowCreateBot(true);
                            }}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                            title="Создать бота"
                          >
                            🤖
                          </button>
                          <button
                            onClick={() => handleDeleteScenario(s.id!)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Основная область — превью сценария */}
          <div className="col-span-2">
            {!generatedScenario ? (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center h-full flex flex-col items-center justify-center">
                <div className="text-6xl mb-4">📱</div>
                <p className="text-slate-500 mb-2">Сгенерируйте сценарий</p>
                <p className="text-sm text-slate-400">AI создаст цепочку сообщений для вашего бота</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {/* Заголовок */}
                <div className="p-4 border-b bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <input
                        type="text"
                        value={generatedScenario.name}
                        onChange={(e) => setGeneratedScenario({ ...generatedScenario, name: e.target.value })}
                        className="bg-white/20 px-3 py-1 rounded text-white placeholder-white/70 text-lg font-bold border-0 outline-none"
                      />
                      <div className="text-sm opacity-80 mt-1">
                        {generatedScenario.type_info?.name} • {generatedScenario.messages.length} сообщений
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setSelectedScenarioForBot({ ...generatedScenario, id: 'new' });
                          handleSaveScenario();
                        }}
                        disabled={saving}
                        className="px-4 py-2 bg-white/20 rounded-lg text-sm hover:bg-white/30 disabled:opacity-50"
                      >
                        {saving ? '💾...' : '💾 Сохранить'}
                      </button>
                      <button
                        onClick={() => setGeneratedScenario(null)}
                        className="px-4 py-2 bg-white/20 rounded-lg text-sm hover:bg-white/30"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>

                {/* Сообщения */}
                <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto bg-slate-50">
                  {generatedScenario.messages.map((msg, index) => (
                    <div key={index} className="flex gap-4">
                      {/* Таймлайн */}
                      <div className="flex flex-col items-center">
                        <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                          {msg.step}
                        </div>
                        {index < generatedScenario.messages.length - 1 && (
                          <div className="w-0.5 flex-1 bg-blue-200 my-2" />
                        )}
                      </div>

                      {/* Сообщение */}
                      <div className="flex-1">
                        <div className="text-xs text-slate-500 mb-1">
                          ⏰ {formatDelay(msg.delay_hours)}
                        </div>
                        <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
                          <textarea
                            value={msg.message}
                            onChange={(e) => updateMessage(index, { message: e.target.value })}
                            rows={4}
                            className="w-full text-sm text-slate-700 resize-none border-0 outline-none"
                          />
                          
                          {/* Кнопки */}
                          {msg.buttons && msg.buttons.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t">
                              {msg.buttons.map((btn, btnIndex) => (
                                <span
                                  key={btnIndex}
                                  className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-sm"
                                >
                                  {btn.text}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Настройки задержки */}
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs text-slate-500">Задержка:</span>
                          <select
                            value={msg.delay_hours}
                            onChange={(e) => updateMessage(index, { delay_hours: parseInt(e.target.value) })}
                            className="text-xs px-2 py-1 border border-slate-200 rounded"
                          >
                            <option value="0">Сразу</option>
                            <option value="1">1 час</option>
                            <option value="3">3 часа</option>
                            <option value="6">6 часов</option>
                            <option value="12">12 часов</option>
                            <option value="24">1 день</option>
                            <option value="48">2 дня</option>
                            <option value="72">3 дня</option>
                            <option value="168">7 дней</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Вкладка Боты */}
      {tab === 'bots' && (
        <div>
          {bots.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <div className="text-6xl mb-4">🤖</div>
              <p className="text-slate-500 mb-4">У вас пока нет ботов</p>
              <button
                onClick={() => setTab('scenarios')}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
              >
                Создать сценарий →
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {bots.map(bot => (
                <div key={bot.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className={`p-4 ${bot.status === 'running' ? 'bg-green-50' : 'bg-slate-50'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-bold text-slate-800">{bot.name}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        bot.status === 'running' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-slate-200 text-slate-600'
                      }`}>
                        {bot.status === 'running' ? '🟢 Активен' : '⚫ Остановлен'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500">
                      {bot.scenario_name}
                    </p>
                  </div>
                  
                  <div className="p-4">
                    <div className="flex items-center justify-between text-sm mb-4">
                      <span className="text-slate-500">Пользователей:</span>
                      <span className="font-bold text-slate-800">{bot.users_count}</span>
                    </div>
                    
                    <div className="flex gap-2">
                      {bot.status === 'running' ? (
                        <button
                          onClick={() => handleStopBot(bot.id)}
                          className="flex-1 py-2 bg-red-100 text-red-600 rounded-lg text-sm hover:bg-red-200"
                        >
                          ⏹️ Остановить
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStartBot(bot.id)}
                          className="flex-1 py-2 bg-green-100 text-green-700 rounded-lg text-sm hover:bg-green-200"
                        >
                          ▶️ Запустить
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteBot(bot.id)}
                        className="px-3 py-2 bg-slate-100 text-slate-600 rounded-lg text-sm hover:bg-slate-200"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Модалка создания бота */}
      {showCreateBot && selectedScenarioForBot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-2">🤖 Создать бота</h2>
            <p className="text-sm text-slate-500 mb-4">
              Сценарий: {selectedScenarioForBot.name}
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm text-slate-600 block mb-1">Название бота</label>
                <input
                  type="text"
                  value={botName}
                  onChange={(e) => setBotName(e.target.value)}
                  placeholder="Мой бот"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              
              <div>
                <label className="text-sm text-slate-600 block mb-1">Telegram Bot Token</label>
                <input
                  type="text"
                  value={botToken}
                  onChange={(e) => setBotToken(e.target.value)}
                  placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-sm"
                />
                <p className="text-xs text-slate-400 mt-1">
                  Получите токен у @BotFather в Telegram
                </p>
              </div>
            </div>

            <div className="bg-blue-50 rounded-lg p-3 mt-4 text-sm text-blue-800">
              💡 После создания бота, запустите его и отправьте /start вашему боту в Telegram
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={handleCreateBot}
                disabled={saving || !botName || !botToken}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Создаём...' : '🚀 Создать бота'}
              </button>
              <button
                onClick={() => {
                  setShowCreateBot(false);
                  setSelectedScenarioForBot(null);
                  setBotName('');
                  setBotToken('');
                }}
                className="flex-1 py-2 bg-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-300"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
