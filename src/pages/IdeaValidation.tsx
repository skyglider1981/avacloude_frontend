import { useState, useEffect } from 'react';
import { api } from '../utils/api';

// ==========================================
// ИНТЕРФЕЙСЫ
// ==========================================

interface ValidationResult {
  id: string;
  idea_text: string;
  status: 'pending' | 'analyzing' | 'completed' | 'error';
  
  // Оценки
  overall_score: number;
  market_score: number;
  competition_score: number;
  feasibility_score: number;
  monetization_score: number;
  
  // Анализ
  summary: string;
  strengths: string[];
  weaknesses: string[];
  risks: string[];
  opportunities: string[];
  
  // Гипотезы
  hypotheses: Hypothesis[];
  
  // УТП и позиционирование
  draft_utp: DraftUTP;
  
  // Целевые сегменты
  target_segments: TargetSegment[];
  
  // Роадмап
  roadmap: RoadmapStep[];
  
  // CustDev результаты
  custdev_results?: CustDevResult;
  
  created_at: string;
}

interface Hypothesis {
  id: string;
  text: string;
  type: 'value' | 'market' | 'channel' | 'revenue';
  priority: 'high' | 'medium' | 'low';
  how_to_test: string;
  success_metric: string;
}

interface DraftUTP {
  headline: string;
  subheadline: string;
  key_benefits: string[];
  differentiators: string[];
  positioning_statement: string;
}

interface TargetSegment {
  name: string;
  description: string;
  pain_points: string[];
  willingness_to_pay: string;
  how_to_reach: string;
}

interface RoadmapStep {
  phase: number;
  name: string;
  duration: string;
  goals: string[];
  deliverables: string[];
  success_metrics: string[];
}

interface CustDevResult {
  avatars_tested: number;
  avg_score: number;
  would_buy_percent: number;
  top_objections: string[];
  top_likes: string[];
  recommendation: string;
}

interface SavedIdea {
  id: string;
  idea_text: string;
  overall_score: number;
  status: string;
  created_at: string;
}

// ==========================================
// КОМПОНЕНТ ОЦЕНКИ (GAUGE)
// ==========================================

function ScoreGauge({ score, label, size = 'medium' }: { score: number; label: string; size?: 'small' | 'medium' | 'large' }) {
  const getColor = (s: number) => {
    if (s >= 8) return 'text-green-500';
    if (s >= 6) return 'text-yellow-500';
    if (s >= 4) return 'text-orange-500';
    return 'text-red-500';
  };
  
  const getBgColor = (s: number) => {
    if (s >= 8) return 'bg-green-100';
    if (s >= 6) return 'bg-yellow-100';
    if (s >= 4) return 'bg-orange-100';
    return 'bg-red-100';
  };
  
  const sizeClasses = {
    small: 'w-12 h-12 text-lg',
    medium: 'w-16 h-16 text-2xl',
    large: 'w-24 h-24 text-4xl',
  };
  
  return (
    <div className="flex flex-col items-center">
      <div className={`${sizeClasses[size]} ${getBgColor(score)} rounded-full flex items-center justify-center font-bold ${getColor(score)}`}>
        {score.toFixed(1)}
      </div>
      <span className="text-xs text-slate-500 mt-1 text-center">{label}</span>
    </div>
  );
}

// ==========================================
// ГЛАВНЫЙ КОМПОНЕНТ
// ==========================================

export default function IdeaValidation() {
  const [activeTab, setActiveTab] = useState<'input' | 'analysis' | 'custdev' | 'roadmap' | 'history'>('input');
  
  // Ввод идеи
  const [ideaText, setIdeaText] = useState('');
  const [ideaContext, setIdeaContext] = useState('');
  const [targetMarket, setTargetMarket] = useState('');
  
  // Состояние анализа
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // CustDev
  const [runningCustDev, setRunningCustDev] = useState(false);
  
  // История
  const [savedIdeas, setSavedIdeas] = useState<SavedIdea[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // Загрузка истории
  useEffect(() => {
    fetchHistory();
  }, []);
  
  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const data = await api.get('/api/idea-validation/history');
      setSavedIdeas(data);
    } catch (err) {
      console.error('Error fetching history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };
  
  // Запуск валидации
  const handleValidate = async () => {
    if (!ideaText.trim()) {
      setError('Опишите вашу идею');
      return;
    }
    
    setAnalyzing(true);
    setError(null);
    setActiveTab('analysis');
    
    try {
      const data = await api.post('/api/idea-validation/validate', {
        idea_text: ideaText,
        context: ideaContext,
        target_market: targetMarket,
      });
      
      if (data.success) {
        setResult(data.result);
        fetchHistory();
      } else {
        setError(data.error || 'Ошибка анализа');
        setActiveTab('input');
      }
    } catch (err) {
      setError('Ошибка соединения с сервером');
      setActiveTab('input');
    } finally {
      setAnalyzing(false);
    }
  };
  
  // Быстрый CustDev
  const handleRunCustDev = async () => {
    if (!result) return;
    
    setRunningCustDev(true);
    
    try {
      const data = await api.post('/api/idea-validation/custdev', {
        validation_id: result.id,
      });
      
      if (data.success) {
        setResult(prev => prev ? { ...prev, custdev_results: data.custdev_results } : null);
        setActiveTab('custdev');
      } else {
        setError(data.error || 'Ошибка CustDev');
      }
    } catch (err) {
      setError('Ошибка запуска CustDev');
    } finally {
      setRunningCustDev(false);
    }
  };
  
  // Загрузка сохранённой идеи
  const loadSavedIdea = async (id: string) => {
    try {
      const data = await api.get(`/api/idea-validation/${id}`);
      if (data.success) {
        setResult(data.result);
        setIdeaText(data.result.idea_text);
        setActiveTab('analysis');
      }
    } catch (err) {
      setError('Ошибка загрузки');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Заголовок */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            🚀 Валидация идеи стартапа
          </h1>
          <p className="text-slate-500 mt-1">
            Оцените потенциал вашей идеи, получите УТП, гипотезы и роадмап
          </p>
        </div>
        
        {/* Табы */}
        <div className="flex gap-2 mb-6 border-b border-slate-200 pb-2">
          {[
            { id: 'input', label: '💡 Идея', icon: '1' },
            { id: 'analysis', label: '📊 Анализ', icon: '2', disabled: !result },
            { id: 'custdev', label: '👥 CustDev', icon: '3', disabled: !result },
            { id: 'roadmap', label: '🗺️ Роадмап', icon: '4', disabled: !result },
            { id: 'history', label: '📚 История', icon: '' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => !tab.disabled && setActiveTab(tab.id as any)}
              disabled={tab.disabled}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white'
                  : tab.disabled
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.icon && <span className="text-xs bg-white/20 px-1.5 py-0.5 rounded">{tab.icon}</span>}
              {tab.label}
            </button>
          ))}
        </div>
        
        {/* Ошибка */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
            <button onClick={() => setError(null)} className="ml-2 text-red-500 hover:text-red-700">✕</button>
          </div>
        )}

        {/* ==================== ТАБ: ВВОД ИДЕИ ==================== */}
        {activeTab === 'input' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Опишите вашу идею</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Идея стартапа *
                  </label>
                  <textarea
                    value={ideaText}
                    onChange={(e) => setIdeaText(e.target.value)}
                    placeholder="Опишите вашу идею: что это за продукт/сервис, какую проблему решает, для кого предназначен..."
                    rows={5}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                  <p className="text-xs text-slate-400 mt-1">
                    Чем подробнее опишете, тем точнее будет анализ
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Контекст / предыстория (опционально)
                  </label>
                  <textarea
                    value={ideaContext}
                    onChange={(e) => setIdeaContext(e.target.value)}
                    placeholder="Почему вы решили заняться этим? Есть ли у вас опыт в этой области? Какие ресурсы доступны?"
                    rows={3}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Целевой рынок (опционально)
                  </label>
                  <input
                    type="text"
                    value={targetMarket}
                    onChange={(e) => setTargetMarket(e.target.value)}
                    placeholder="Например: B2B SaaS для малого бизнеса, мобильное приложение для молодёжи 18-25..."
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
              </div>
              
              <button
                onClick={handleValidate}
                disabled={analyzing || !ideaText.trim()}
                className="mt-6 w-full py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {analyzing ? (
                  <>
                    <span className="animate-spin">⏳</span>
                    Анализируем идею...
                  </>
                ) : (
                  <>
                    🔍 Провести валидацию
                  </>
                )}
              </button>
            </div>
            
            {/* Примеры идей */}
            <div className="bg-slate-100 p-4 rounded-xl">
              <h3 className="text-sm font-medium text-slate-600 mb-3">💡 Примеры хороших описаний:</h3>
              <div className="space-y-2 text-sm text-slate-500">
                <p className="p-2 bg-white rounded cursor-pointer hover:bg-indigo-50" onClick={() => setIdeaText('Мобильное приложение для поиска попутчиков на короткие поездки по городу. Пользователи могут публиковать маршруты и находить людей, которые едут в том же направлении. Монетизация через комиссию с поездок.')}>
                  "Мобильное приложение для поиска попутчиков на короткие поездки по городу..."
                </p>
                <p className="p-2 bg-white rounded cursor-pointer hover:bg-indigo-50" onClick={() => setIdeaText('SaaS платформа для автоматизации email-рассылок для интернет-магазинов. AI анализирует поведение покупателей и автоматически отправляет персонализированные письма. Подписочная модель от $49/мес.')}>
                  "SaaS платформа для автоматизации email-рассылок для интернет-магазинов..."
                </p>
                <p className="p-2 bg-white rounded cursor-pointer hover:bg-indigo-50" onClick={() => setIdeaText('Онлайн-школа программирования для детей 8-14 лет с геймификацией. Дети учатся создавать игры на Scratch и Python через интерактивные квесты. Оплата за курс или подписка.')}>
                  "Онлайн-школа программирования для детей 8-14 лет с геймификацией..."
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ТАБ: АНАЛИЗ ==================== */}
        {activeTab === 'analysis' && (
          <div className="space-y-6">
            {analyzing ? (
              <div className="bg-white p-12 rounded-xl border border-slate-200 text-center">
                <div className="animate-pulse">
                  <div className="text-6xl mb-4">🧠</div>
                  <h3 className="text-xl font-semibold text-slate-700">Анализируем вашу идею...</h3>
                  <p className="text-slate-500 mt-2">Это может занять 30-60 секунд</p>
                  <div className="mt-6 flex justify-center gap-2">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            ) : result ? (
              <>
                {/* Общая оценка */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-800">Общая оценка идеи</h2>
                      <p className="text-slate-500 text-sm mt-1">{result.summary}</p>
                    </div>
                    <ScoreGauge score={result.overall_score} label="Общий балл" size="large" />
                  </div>
                  
                  {/* Детальные оценки */}
                  <div className="mt-6 grid grid-cols-4 gap-4">
                    <ScoreGauge score={result.market_score} label="Рынок" />
                    <ScoreGauge score={result.competition_score} label="Конкуренция" />
                    <ScoreGauge score={result.feasibility_score} label="Реализуемость" />
                    <ScoreGauge score={result.monetization_score} label="Монетизация" />
                  </div>
                </div>
                
                {/* SWOT */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-green-50 p-4 rounded-xl border border-green-200">
                    <h3 className="font-semibold text-green-800 mb-3">💪 Сильные стороны</h3>
                    <ul className="space-y-2">
                      {result.strengths.map((s, i) => (
                        <li key={i} className="text-sm text-green-700 flex items-start gap-2">
                          <span className="text-green-500">✓</span> {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <div className="bg-red-50 p-4 rounded-xl border border-red-200">
                    <h3 className="font-semibold text-red-800 mb-3">⚠️ Слабые стороны</h3>
                    <ul className="space-y-2">
                      {result.weaknesses.map((w, i) => (
                        <li key={i} className="text-sm text-red-700 flex items-start gap-2">
                          <span className="text-red-500">!</span> {w}
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200">
                    <h3 className="font-semibold text-yellow-800 mb-3">⚡ Риски</h3>
                    <ul className="space-y-2">
                      {result.risks.map((r, i) => (
                        <li key={i} className="text-sm text-yellow-700 flex items-start gap-2">
                          <span className="text-yellow-500">△</span> {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                    <h3 className="font-semibold text-blue-800 mb-3">🎯 Возможности</h3>
                    <ul className="space-y-2">
                      {result.opportunities.map((o, i) => (
                        <li key={i} className="text-sm text-blue-700 flex items-start gap-2">
                          <span className="text-blue-500">→</span> {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                
                {/* Гипотезы */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-800 mb-4">🔬 Гипотезы для проверки</h2>
                  <div className="space-y-4">
                    {result.hypotheses.map((h, i) => (
                      <div key={h.id || i} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                                h.priority === 'high' ? 'bg-red-100 text-red-700' :
                                h.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-slate-100 text-slate-600'
                              }`}>
                                {h.priority === 'high' ? '🔥 Высокий' : h.priority === 'medium' ? '⚡ Средний' : '📌 Низкий'}
                              </span>
                              <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">
                                {h.type === 'value' ? '💎 Ценность' : 
                                 h.type === 'market' ? '📊 Рынок' :
                                 h.type === 'channel' ? '📢 Каналы' : '💰 Доход'}
                              </span>
                            </div>
                            <p className="font-medium text-slate-800">{h.text}</p>
                            <div className="mt-2 text-sm text-slate-600">
                              <p><span className="text-slate-400">Как проверить:</span> {h.how_to_test}</p>
                              <p><span className="text-slate-400">Метрика успеха:</span> {h.success_metric}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* УТП */}
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-xl border border-indigo-200">
                  <h2 className="text-lg font-semibold text-indigo-800 mb-4">✨ Черновик УТП</h2>
                  
                  <div className="bg-white p-4 rounded-lg mb-4">
                    <h3 className="text-xl font-bold text-slate-800">{result.draft_utp.headline}</h3>
                    <p className="text-slate-600 mt-1">{result.draft_utp.subheadline}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-sm font-medium text-indigo-700 mb-2">Ключевые выгоды:</h4>
                      <ul className="space-y-1">
                        {result.draft_utp.key_benefits.map((b, i) => (
                          <li key={i} className="text-sm text-slate-700 flex items-center gap-2">
                            <span className="text-green-500">✓</span> {b}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-indigo-700 mb-2">Отличия от конкурентов:</h4>
                      <ul className="space-y-1">
                        {result.draft_utp.differentiators.map((d, i) => (
                          <li key={i} className="text-sm text-slate-700 flex items-center gap-2">
                            <span className="text-indigo-500">★</span> {d}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  
                  <div className="mt-4 p-3 bg-indigo-100 rounded-lg">
                    <p className="text-sm text-indigo-800">
                      <span className="font-medium">Позиционирование:</span> {result.draft_utp.positioning_statement}
                    </p>
                  </div>
                </div>
                
                {/* Целевые сегменты */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-800 mb-4">👥 Целевые сегменты</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {result.target_segments.map((seg, i) => (
                      <div key={i} className="p-4 border border-slate-200 rounded-lg">
                        <h3 className="font-semibold text-slate-800">{seg.name}</h3>
                        <p className="text-sm text-slate-600 mt-1">{seg.description}</p>
                        <div className="mt-3 space-y-2">
                          <div>
                            <span className="text-xs text-slate-400">Боли:</span>
                            <p className="text-sm text-slate-700">{seg.pain_points.join(', ')}</p>
                          </div>
                          <div>
                            <span className="text-xs text-slate-400">Готовность платить:</span>
                            <p className="text-sm text-slate-700">{seg.willingness_to_pay}</p>
                          </div>
                          <div>
                            <span className="text-xs text-slate-400">Где искать:</span>
                            <p className="text-sm text-slate-700">{seg.how_to_reach}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Кнопка CustDev */}
                <div className="flex justify-center">
                  <button
                    onClick={handleRunCustDev}
                    disabled={runningCustDev}
                    className="px-8 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
                  >
                    {runningCustDev ? (
                      <>
                        <span className="animate-spin">⏳</span>
                        Запускаем CustDev...
                      </>
                    ) : (
                      <>
                        👥 Запустить быстрый CustDev
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="bg-white p-12 rounded-xl border border-slate-200 text-center">
                <div className="text-6xl mb-4">💡</div>
                <h3 className="text-xl font-semibold text-slate-700">Введите идею для анализа</h3>
                <button 
                  onClick={() => setActiveTab('input')}
                  className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg"
                >
                  Перейти к вводу
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== ТАБ: CUSTDEV ==================== */}
        {activeTab === 'custdev' && (
          <div className="space-y-6">
            {result?.custdev_results ? (
              <>
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-800 mb-4">👥 Результаты CustDev</h2>
                  
                  <div className="grid grid-cols-3 gap-6 mb-6">
                    <div className="text-center p-4 bg-slate-50 rounded-lg">
                      <div className="text-3xl font-bold text-indigo-600">{result.custdev_results.avatars_tested}</div>
                      <div className="text-sm text-slate-500">Аватаров протестировано</div>
                    </div>
                    <div className="text-center p-4 bg-slate-50 rounded-lg">
                      <div className="text-3xl font-bold text-green-600">{result.custdev_results.avg_score.toFixed(1)}/10</div>
                      <div className="text-sm text-slate-500">Средняя оценка</div>
                    </div>
                    <div className="text-center p-4 bg-slate-50 rounded-lg">
                      <div className="text-3xl font-bold text-purple-600">{result.custdev_results.would_buy_percent}%</div>
                      <div className="text-sm text-slate-500">Готовы купить</div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-green-50 rounded-lg">
                      <h3 className="font-medium text-green-800 mb-2">👍 Что понравилось</h3>
                      <ul className="space-y-1">
                        {result.custdev_results.top_likes.map((l, i) => (
                          <li key={i} className="text-sm text-green-700">• {l}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-4 bg-red-50 rounded-lg">
                      <h3 className="font-medium text-red-800 mb-2">👎 Возражения</h3>
                      <ul className="space-y-1">
                        {result.custdev_results.top_objections.map((o, i) => (
                          <li key={i} className="text-sm text-red-700">• {o}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  
                  <div className="mt-4 p-4 bg-indigo-50 rounded-lg">
                    <h3 className="font-medium text-indigo-800 mb-2">💡 Рекомендация</h3>
                    <p className="text-indigo-700">{result.custdev_results.recommendation}</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white p-12 rounded-xl border border-slate-200 text-center">
                <div className="text-6xl mb-4">👥</div>
                <h3 className="text-xl font-semibold text-slate-700">CustDev ещё не запущен</h3>
                <p className="text-slate-500 mt-2">Сначала проведите анализ идеи, затем запустите CustDev</p>
                <button 
                  onClick={handleRunCustDev}
                  disabled={!result || runningCustDev}
                  className="mt-4 px-6 py-2 bg-purple-600 text-white rounded-lg disabled:opacity-50"
                >
                  {runningCustDev ? 'Запускаем...' : 'Запустить CustDev'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== ТАБ: РОАДМАП ==================== */}
        {activeTab === 'roadmap' && result && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-800 mb-6">🗺️ Роадмап валидации</h2>
              
              <div className="relative">
                {/* Линия таймлайна */}
                <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-indigo-200"></div>
                
                <div className="space-y-8">
                  {result.roadmap.map((step, i) => (
                    <div key={i} className="relative pl-20">
                      {/* Номер этапа */}
                      <div className="absolute left-4 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                        {step.phase}
                      </div>
                      
                      <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-slate-800">{step.name}</h3>
                          <span className="text-sm text-indigo-600 font-medium">{step.duration}</span>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4 mt-3">
                          <div>
                            <h4 className="text-xs text-slate-400 uppercase mb-1">Цели</h4>
                            <ul className="space-y-1">
                              {step.goals.map((g, j) => (
                                <li key={j} className="text-sm text-slate-600">• {g}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h4 className="text-xs text-slate-400 uppercase mb-1">Результаты</h4>
                            <ul className="space-y-1">
                              {step.deliverables.map((d, j) => (
                                <li key={j} className="text-sm text-slate-600">• {d}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h4 className="text-xs text-slate-400 uppercase mb-1">Метрики</h4>
                            <ul className="space-y-1">
                              {step.success_metrics.map((m, j) => (
                                <li key={j} className="text-sm text-slate-600">• {m}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Кнопка конвертации */}
            <div className="flex justify-center">
              <button
                className="px-8 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 flex items-center gap-2"
                onClick={() => alert('Функция создания бизнес-профиля будет добавлена')}
              >
                ✅ Создать бизнес-профиль из этой идеи
              </button>
            </div>
          </div>
        )}

        {/* ==================== ТАБ: ИСТОРИЯ ==================== */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">📚 История валидаций</h2>
              
              {loadingHistory ? (
                <div className="text-center py-8 text-slate-500">Загрузка...</div>
              ) : savedIdeas.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  Пока нет сохранённых валидаций
                </div>
              ) : (
                <div className="space-y-3">
                  {savedIdeas.map(idea => (
                    <div 
                      key={idea.id}
                      className="p-4 border border-slate-200 rounded-lg hover:border-indigo-300 cursor-pointer transition-colors"
                      onClick={() => loadSavedIdea(idea.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-slate-800 font-medium line-clamp-1">{idea.idea_text}</p>
                          <p className="text-xs text-slate-400 mt-1">
                            {new Date(idea.created_at).toLocaleDateString('ru-RU')}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <ScoreGauge score={idea.overall_score} label="" size="small" />
                          <span className={`text-xs px-2 py-1 rounded ${
                            idea.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {idea.status === 'completed' ? 'Готово' : 'В процессе'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
