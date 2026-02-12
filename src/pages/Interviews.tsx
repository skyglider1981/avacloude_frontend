import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface Business {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  is_main: boolean;
  description?: string;
  utp?: string;
}

interface Avatar {
  id: string;
  name: string;
  profession: string;
  age: number;
  segment: string;
  segment_name?: string;
  gender: string;
}

interface Session {
  id: string;
  name: string;
  business_id?: string;
  product_id?: string;
  product_name?: string;
  product_idea: string;
  target_audience: string;
  status: string;
  created_at: string;
  insights: string;
  use_thought: boolean;
  responses?: any;
}

const DEFAULT_QUESTIONS = [
  { id: 'first_impression', category: 'Первое впечатление', question: 'Расскажи, какое у тебя первое впечатление от этого продукта/идеи? Что сразу зацепило или оттолкнуло?' },
  { id: 'current_situation', category: 'Ситуация', question: 'Расскажи о своей текущей ситуации — как ты сейчас решаешь задачи, которые этот продукт мог бы решить? С какими проблемами сталкиваешься?' },
  { id: 'tried_solutions', category: 'Опыт', question: 'Какие решения ты уже пробовал для решения похожих задач? Что использовал раньше?' },
  { id: 'not_satisfied', category: 'Боли', question: 'Что не устроило в решениях, которые ты пробовал? Какие главные минусы были?' },
  { id: 'relevance', category: 'Релевантность', question: 'Насколько этот продукт релевантен для тебя лично? Решает ли он твою реальную проблему?' },
  { id: 'value', category: 'Ценность', question: 'Что в этом продукте для тебя самое ценное? За что ты готов заплатить?' },
  { id: 'concerns', category: 'Сомнения', question: 'Какие сомнения или опасения у тебя возникают по поводу этого продукта? Что смущает?' },
  { id: 'objections', category: 'Возражения', question: 'Что могло бы остановить тебя от покупки такого продукта? Какие барьеры видишь?' },
  { id: 'ideal_version', category: 'Идеал', question: 'Как бы выглядела идеальная версия этого продукта для тебя? Что бы ты добавил или убрал?' },
  { id: 'decision_factors', category: 'Решение', question: 'Какие факторы повлияли бы на твоё решение о покупке? Что должно произойти, чтобы ты купил?' },
];

// Компонент для рендеринга Markdown-подобного текста
const FormattedInsights = ({ text }: { text: string }) => {
  if (!text) return null;
  
  // Разбиваем на секции по ## 
  const sections = text.split(/(?=##\s)/).filter(s => s.trim());
  
  return (
    <div className="space-y-4">
      {sections.map((section, idx) => {
        const lines = section.trim().split('\n');
        const firstLine = lines[0];
        
        // Проверяем, начинается ли секция с ##
        if (firstLine.startsWith('## ')) {
          const title = firstLine.replace('## ', '').trim();
          const content = lines.slice(1).join('\n').trim();
          
          // Определяем иконку и цвет по заголовку
          let bgColor = 'bg-slate-50';
          let borderColor = 'border-slate-200';
          let titleColor = 'text-slate-800';
          
          if (title.includes('ИНСАЙТ')) { bgColor = 'bg-amber-50'; borderColor = 'border-amber-200'; titleColor = 'text-amber-800'; }
          else if (title.includes('БОЛИ') || title.includes('СТРАХ')) { bgColor = 'bg-red-50'; borderColor = 'border-red-200'; titleColor = 'text-red-800'; }
          else if (title.includes('ЖЕЛАН') || title.includes('ПОТРЕБН')) { bgColor = 'bg-green-50'; borderColor = 'border-green-200'; titleColor = 'text-green-800'; }
          else if (title.includes('ВОЗРАЖ') || title.includes('БАРЬЕР')) { bgColor = 'bg-orange-50'; borderColor = 'border-orange-200'; titleColor = 'text-orange-800'; }
          else if (title.includes('ПАТТЕРН') || title.includes('ПСИХО')) { bgColor = 'bg-purple-50'; borderColor = 'border-purple-200'; titleColor = 'text-purple-800'; }
          else if (title.includes('ПЛАТИ') || title.includes('ГОТОВ')) { bgColor = 'bg-emerald-50'; borderColor = 'border-emerald-200'; titleColor = 'text-emerald-800'; }
          else if (title.includes('РЕКОМЕНД')) { bgColor = 'bg-blue-50'; borderColor = 'border-blue-200'; titleColor = 'text-blue-800'; }
          else if (title.includes('ЦИТАТ')) { bgColor = 'bg-indigo-50'; borderColor = 'border-indigo-200'; titleColor = 'text-indigo-800'; }
          
          return (
            <div key={idx} className={`${bgColor} ${borderColor} border rounded-lg p-4`}>
              <h4 className={`font-bold ${titleColor} mb-2`}>{title}</h4>
              <div className="text-sm text-slate-700 space-y-1">
                {content.split('\n').map((line, lineIdx) => {
                  // Обработка списков
                  if (line.trim().startsWith('- ') || line.trim().match(/^\d+\.\s/)) {
                    const cleanLine = line.replace(/^[\s-]*\d*\.?\s*/, '').trim();
                    // Выделяем жирный текст **text**
                    const formatted = cleanLine.split(/\*\*(.*?)\*\*/).map((part, i) => 
                      i % 2 === 1 ? <strong key={i}>{part}</strong> : part
                    );
                    return <div key={lineIdx} className="flex gap-2"><span className="text-slate-400">•</span><span>{formatted}</span></div>;
                  }
                  if (line.trim()) {
                    const formatted = line.split(/\*\*(.*?)\*\*/).map((part, i) => 
                      i % 2 === 1 ? <strong key={i}>{part}</strong> : part
                    );
                    return <p key={lineIdx}>{formatted}</p>;
                  }
                  return null;
                })}
              </div>
            </div>
          );
        }
        
        // Если не начинается с ##, просто выводим текст
        return <p key={idx} className="text-sm text-slate-700">{section}</p>;
      })}
    </div>
  );
};

// Компонент для отображения ответов респондентов
const ResponsesBlock = ({ responses }: { responses: any }) => {
  const [expandedAvatars, setExpandedAvatars] = useState<string[]>([]);
  
  if (!responses) return null;
  
  // responses может быть объектом {avatar_id: {...}} или массивом
  const responsesList = Array.isArray(responses) 
    ? responses 
    : Object.entries(responses).map(([avatarId, data]: [string, any]) => ({
        avatar_id: avatarId,
        avatar_name: data.name,
        profession: data.profession,
        age: data.age,
        segment: data.segment,
        character: data.character,
        big5: data.big5,
        thought_used: data.thought_used,
        answers: data.responses || []
      }));
  
  if (responsesList.length === 0) return null;
  
  const toggleAvatar = (id: string) => {
    setExpandedAvatars(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]);
  };
  
  return (
    <div className="space-y-3">
      {responsesList.map((r: any, i: number) => {
        const avatarId = r.avatar_id || `avatar-${i}`;
        const isExpanded = expandedAvatars.includes(avatarId);
        const answers = r.answers || r.responses || [];
        
        return (
          <div key={avatarId} className="border rounded-lg overflow-hidden">
            {/* Заголовок аватара */}
            <div 
              className="flex items-center justify-between p-3 bg-slate-50 cursor-pointer hover:bg-slate-100"
              onClick={() => toggleAvatar(avatarId)}
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">{isExpanded ? '▼' : '▶'}</span>
                <div>
                  <div className="font-medium text-slate-800">
                    👤 {r.avatar_name || r.name || 'Респондент'}
                    {r.thought_used && <span className="ml-2 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">🧠 THOUGHT</span>}
                  </div>
                  <div className="text-xs text-slate-500">
                    {r.profession && `${r.profession}, `}{r.age && `${r.age} лет`}
                    {r.segment && ` • ${r.segment}`}
                    {r.character && ` • ${r.character}`}
                  </div>
                </div>
              </div>
              {r.big5 && (
                <div className="text-xs text-slate-400">
                  Big5: O={r.big5.O} C={r.big5.C} E={r.big5.E} A={r.big5.A} N={r.big5.N}
                </div>
              )}
            </div>
            
            {/* Ответы (раскрываемые) */}
            {isExpanded && answers.length > 0 && (
              <div className="p-4 space-y-4 bg-white">
                {answers.map((a: any, j: number) => (
                  <div key={j} className="border-l-2 border-blue-200 pl-3">
                    <div className="text-xs font-medium text-blue-600 mb-1">
                      {a.question}
                    </div>
                    <div className="text-sm text-slate-700">
                      {a.answer}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default function Interviews() {
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
  
  // Фильтры
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  
  // Данные
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [avatarsBySegment, setAvatarsBySegment] = useState<Record<string, Avatar[]>>({});
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [sessionDetails, setSessionDetails] = useState<Session | null>(null);
  
  // Форма новой сессии
  const [sessionName, setSessionName] = useState('');
  const [productIdea, setProductIdea] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [useStandardQuestions, setUseStandardQuestions] = useState(true);
  const [customQuestions, setCustomQuestions] = useState('');
  const [useThought, setUseThought] = useState(true);
  const [selectedAvatars, setSelectedAvatars] = useState<string[]>([]);
  
  // UI состояния
  const [expandedSegments, setExpandedSegments] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    fetchBusinesses();
    fetchSessions();
  }, []);

  useEffect(() => {
    if (selectedBusinessId) {
      fetchProducts();
    } else {
      setProducts([]); setSelectedProductId('');
    }
  }, [selectedBusinessId]);

  useEffect(() => {
    fetchAvatars();
    fetchSessions();
  }, [selectedBusinessId, selectedProductId]);

  // Автозаполнение продукта при выборе
  useEffect(() => {
    if (selectedProductId) {
      const product = products.find(p => p.id === selectedProductId);
      if (product && !productIdea) {
        setProductIdea(product.description || '');
        if (!sessionName) setSessionName(`Кастдев: ${product.name}`);
      }
    }
  }, [selectedProductId]);

  // Загрузка деталей сессии при выборе
  useEffect(() => {
    if (selectedSession) {
      fetchSessionDetails(selectedSession.id);
    } else {
      setSessionDetails(null);
    }
  }, [selectedSession]);

  const fetchBusinesses = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      setBusinesses(data);
      if (data.length > 0) setSelectedBusinessId(data[0].id);
    } catch (err) { console.error(err); }
  };

  const fetchProducts = async () => {
    try {
      const data = await api.get(`/api/products/by-business/${selectedBusinessId}`);
      setProducts(data);
      const main = data.find((p: Product) => p.is_main) || data[0];
      setSelectedProductId(main?.id || '');
    } catch (err) { console.error(err); setProducts([]); }
  };

  const fetchAvatars = async () => {
    try {
      const params: Record<string, any> = {};
      if (selectedBusinessId) params.business_id = selectedBusinessId;
      if (selectedProductId) params.product_id = selectedProductId;
      
      const data = await api.get('/api/avatars/list', params);
      setAvatars(data);
      
      const grouped: Record<string, Avatar[]> = {};
      data.forEach((av: Avatar) => {
        const segment = av.segment_name || av.segment || 'Без сегмента';
        if (!grouped[segment]) grouped[segment] = [];
        grouped[segment].push(av);
      });
      setAvatarsBySegment(grouped);
      setExpandedSegments(Object.keys(grouped));
    } catch (err) { console.error(err); }
  };

  const fetchSessions = async () => {
    try {
      const params: Record<string, any> = {};
      if (selectedBusinessId) params.business_id = selectedBusinessId;
      if (selectedProductId) params.product_id = selectedProductId;
      
      const data = await api.get('/api/custdev/sessions', params);
      setSessions(data);
    } catch (err) { console.error(err); }
  };

  const fetchSessionDetails = async (sessionId: string) => {
    try {
      const data = await api.get(`/api/custdev/sessions/${sessionId}`);
      setSessionDetails(data);
    } catch (err) { console.error(err); }
  };

  const toggleSegment = (segment: string) => {
    setExpandedSegments(prev => prev.includes(segment) ? prev.filter(s => s !== segment) : [...prev, segment]);
  };

  const toggleAvatar = (avatarId: string) => {
    setSelectedAvatars(prev => prev.includes(avatarId) ? prev.filter(id => id !== avatarId) : [...prev, avatarId]);
  };

  const selectAllInSegment = (segment: string) => {
    const segmentAvatarIds = avatarsBySegment[segment]?.map(a => a.id) || [];
    const allSelected = segmentAvatarIds.every(id => selectedAvatars.includes(id));
    if (allSelected) {
      setSelectedAvatars(prev => prev.filter(id => !segmentAvatarIds.includes(id)));
    } else {
      setSelectedAvatars(prev => {
        const combined = [...prev, ...segmentAvatarIds];
        return combined.filter((id, index) => combined.indexOf(id) === index);
      });
    }
  };

  const runInterview = async () => {
    if (!sessionName.trim() || !productIdea.trim() || selectedAvatars.length === 0) {
      alert('Заполните название, описание продукта и выберите аватаров');
      return;
    }
    setRunning(true);
    setResults(null);
    try {
      const questions = useStandardQuestions ? DEFAULT_QUESTIONS.map(q => q.question) : customQuestions.split('\n').filter(q => q.trim());
      const data = await api.post('/api/custdev/run', {
        name: sessionName,
        business_id: selectedBusinessId || undefined,
        product_id: selectedProductId || undefined,
        product_idea: productIdea,
        target_audience: targetAudience,
        avatar_ids: selectedAvatars,
        questions,
        use_thought: useThought
      });
      if (data.success) {
        setResults(data);
        fetchSessions();
        // Сброс формы
        setSessionName('');
        setProductIdea('');
        setTargetAudience('');
        setSelectedAvatars([]);
      } else {
        alert('Ошибка: ' + (data.error || data.detail || 'Неизвестная'));
      }
    } catch (err) { 
      console.error(err);
      alert('Ошибка соединения'); 
    }
    finally { setRunning(false); }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const selectedProduct = products.find(p => p.id === selectedProductId);

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-800">🎤 Синтетические кастдевы</h1>
        <p className="text-sm text-slate-500">Проводите исследования ЦА на AI-аватарах</p>
      </div>

      {/* Фильтры: Бизнес → Продукт */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 mb-6">
        <div className="flex items-end gap-4">
          <div className="flex-1">
            <label className="text-sm font-medium text-slate-700 block mb-2">Бизнес-профиль</label>
            <select value={selectedBusinessId} onChange={(e) => { setSelectedBusinessId(e.target.value); setSelectedProductId(''); setSelectedAvatars([]); }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
              <option value="">— Все —</option>
              {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium text-slate-700 block mb-2">Продукт</label>
            <select value={selectedProductId} onChange={(e) => { setSelectedProductId(e.target.value); setSelectedAvatars([]); }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white" disabled={!selectedBusinessId || products.length === 0}>
              <option value="">— Все продукты —</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} {p.is_main ? '⭐' : ''}</option>)}
            </select>
          </div>
          <div className="text-sm text-slate-500">
            👥 Аватаров: <span className="font-bold">{avatars.length}</span>
          </div>
        </div>
        {selectedProduct && (
          <div className="mt-3 text-sm text-blue-600">📦 {selectedProduct.name} {selectedProduct.utp && `— ${selectedProduct.utp.slice(0, 60)}...`}</div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button onClick={() => setActiveTab('new')} className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'new' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border'}`}>
          📝 Новое интервью
        </button>
        <button onClick={() => setActiveTab('history')} className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'history' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border'}`}>
          📚 История ({sessions.length})
        </button>
      </div>

      {activeTab === 'new' ? (
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-4">
            <div className="bg-white p-4 rounded-lg border">
              <label className="text-sm font-medium text-slate-700 block mb-2">Название сессии</label>
              <input type="text" placeholder="Например: Исследование CRM" className="w-full px-3 py-2 border rounded" value={sessionName} onChange={(e) => setSessionName(e.target.value)} />
            </div>

            <div className="bg-white p-4 rounded-lg border">
              <label className="text-sm font-medium text-slate-700 block mb-2">Описание продукта</label>
              <textarea rows={4} placeholder="Опишите продукт..." className="w-full px-3 py-2 border rounded resize-none" value={productIdea} onChange={(e) => setProductIdea(e.target.value)} />
              {selectedProduct && !productIdea && (
                <button onClick={() => setProductIdea(selectedProduct.description || '')} className="mt-2 text-sm text-blue-600 hover:underline">
                  📋 Заполнить из продукта
                </button>
              )}
            </div>

            <div className="bg-white p-4 rounded-lg border">
              <label className="text-sm font-medium text-slate-700 block mb-2">Целевая аудитория <span className="text-slate-400 font-normal">(опционально)</span></label>
              <input type="text" placeholder="Например: владельцы малого бизнеса" className="w-full px-3 py-2 border rounded" value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} />
            </div>

            <div className="bg-white p-4 rounded-lg border">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-slate-700">Вопросы для интервью</label>
                <div className="flex gap-2">
                  <button onClick={() => setUseStandardQuestions(true)} className={`px-3 py-1 text-xs rounded ${useStandardQuestions ? 'bg-blue-100 text-blue-700' : 'bg-slate-100'}`}>Стандартные</button>
                  <button onClick={() => setUseStandardQuestions(false)} className={`px-3 py-1 text-xs rounded ${!useStandardQuestions ? 'bg-blue-100 text-blue-700' : 'bg-slate-100'}`}>Свои</button>
                </div>
              </div>
              {useStandardQuestions ? (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {DEFAULT_QUESTIONS.map((q, i) => (
                    <div key={q.id} className="text-xs p-2 bg-slate-50 rounded"><span className="font-medium text-slate-500">{i+1}.</span> {q.question}</div>
                  ))}
                </div>
              ) : (
                <textarea rows={6} placeholder="Введите вопросы (каждый с новой строки)..." className="w-full px-3 py-2 border rounded resize-none text-sm" value={customQuestions} onChange={(e) => setCustomQuestions(e.target.value)} />
              )}
            </div>

            <div className="bg-white p-4 rounded-lg border">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={useThought} onChange={(e) => setUseThought(e.target.checked)} className="w-4 h-4 rounded" />
                <div>
                  <span className="text-sm font-medium text-slate-700">🧠 Использовать Chain of Thought</span>
                  <p className="text-xs text-slate-500">Аватары будут "думать" перед ответом — более глубокие инсайты</p>
                </div>
              </label>
            </div>

            <button onClick={runInterview} disabled={running || selectedAvatars.length === 0}
              className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
              {running ? '⏳ Проводим интервью...' : `🎤 Запустить интервью (${selectedAvatars.length} аватаров)`}
            </button>
          </div>

          {/* Правая колонка — аватары */}
          <div className="bg-white rounded-lg border p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium text-slate-700">👥 Выберите аватаров</h3>
              <span className="text-xs text-slate-500">{selectedAvatars.length} выбрано</span>
            </div>
            {Object.keys(avatarsBySegment).length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <div className="text-3xl mb-2">👥</div>
                <p className="text-sm">Нет аватаров</p>
                <p className="text-xs">Создайте аватары для выбранного продукта</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {Object.entries(avatarsBySegment).map(([segment, avs]) => (
                  <div key={segment} className="border rounded-lg overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-slate-50 cursor-pointer" onClick={() => toggleSegment(segment)}>
                      <div className="flex items-center gap-2">
                        <span className="text-xs">{expandedSegments.includes(segment) ? '▼' : '▶'}</span>
                        <span className="text-sm font-medium">{segment}</span>
                        <span className="text-xs text-slate-400">({avs.length})</span>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); selectAllInSegment(segment); }} className="text-xs text-blue-600 hover:underline">
                        {avs.every(a => selectedAvatars.includes(a.id)) ? 'Снять все' : 'Выбрать все'}
                      </button>
                    </div>
                    {expandedSegments.includes(segment) && (
                      <div className="p-2 space-y-1">
                        {avs.map(av => (
                          <label key={av.id} className={`flex items-center gap-2 p-2 rounded cursor-pointer ${selectedAvatars.includes(av.id) ? 'bg-blue-50' : 'hover:bg-slate-50'}`}>
                            <input type="checkbox" checked={selectedAvatars.includes(av.id)} onChange={() => toggleAvatar(av.id)} className="rounded" />
                            <div className="flex-1">
                              <div className="text-sm font-medium">{av.name}</div>
                              <div className="text-xs text-slate-500">{av.profession}, {av.age} лет</div>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* История */
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-1 space-y-2 max-h-[600px] overflow-y-auto">
            {sessions.length === 0 ? (
              <div className="bg-white rounded-lg border p-8 text-center text-slate-400">
                <div className="text-3xl mb-2">📚</div>
                <p>Нет сессий</p>
              </div>
            ) : (
              sessions.map(s => (
                <div key={s.id} onClick={() => setSelectedSession(s)}
                  className={`bg-white rounded-lg border p-3 cursor-pointer ${selectedSession?.id === s.id ? 'border-blue-500 bg-blue-50' : 'hover:border-slate-300'}`}>
                  <div className="font-medium text-sm">{s.name}</div>
                  <div className="text-xs text-slate-500 mt-1">{formatDate(s.created_at)}</div>
                  {s.product_name && <div className="text-xs text-blue-600 mt-1">📦 {s.product_name}</div>}
                </div>
              ))
            )}
          </div>
          <div className="col-span-2">
            {selectedSession ? (
              <div className="bg-white rounded-lg border p-6 space-y-6 max-h-[600px] overflow-y-auto">
                <div>
                  <h2 className="text-lg font-bold">{selectedSession.name}</h2>
                  {selectedSession.product_name && <div className="text-sm text-blue-600">📦 {selectedSession.product_name}</div>}
                  <div className="text-sm text-slate-500 mt-1">{formatDate(selectedSession.created_at)}</div>
                </div>
                
                {/* Ответы респондентов (из деталей сессии) */}
                {sessionDetails?.responses && (
                  <div>
                    <h3 className="font-bold text-slate-800 mb-3">📋 Ответы респондентов</h3>
                    <ResponsesBlock responses={sessionDetails.responses} />
                  </div>
                )}
                
                {/* Инсайты */}
                {selectedSession.insights && (
                  <div>
                    <h3 className="font-bold text-slate-800 mb-3">💡 Инсайты</h3>
                    <FormattedInsights text={selectedSession.insights} />
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-lg border p-12 text-center text-slate-400">
                <div className="text-4xl mb-2">👆</div>
                <p>Выберите сессию</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Модалка с результатами */}
      {results && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-xl font-bold">✅ Интервью завершено</h2>
                <p className="text-sm text-slate-500">Опрошено {results.avatars_interviewed} респондентов</p>
              </div>
              <button onClick={() => setResults(null)} className="text-slate-400 hover:text-slate-600 text-2xl">✕</button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* Ответы респондентов */}
              {results.responses && (
                <div>
                  <h3 className="font-bold text-slate-800 mb-3">📋 Ответы респондентов</h3>
                  <ResponsesBlock responses={results.responses} />
                </div>
              )}
              
              {/* Инсайты */}
              {results.insights && (
                <div>
                  <h3 className="font-bold text-slate-800 mb-3">💡 Ключевые инсайты</h3>
                  <FormattedInsights text={results.insights} />
                </div>
              )}
            </div>
            
            <div className="p-4 border-t bg-slate-50 shrink-0">
              <button onClick={() => setResults(null)} className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
