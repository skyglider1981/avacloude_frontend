import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import * as XLSX from 'xlsx';

interface BusinessProfile {
  id: string;
  name: string;
}

interface ContentPlan {
  id: string;
  name: string;
  platform: string;
  tov: string;
  period: string;
  segment: string;
  status: string;
  rubricator: any;
  posts_plan: any;
  hashtags: any;
  reels_ideas: any;
  stories_ideas: any;
  created_at: string;
}

interface TovStyle {
  key: string;
  name: string;
  description: string;
}

const PLATFORMS = ['VK', 'Telegram', 'Instagram', 'Facebook'];

export default function ContentPlan() {
  const [activeTab, setActiveTab] = useState<'generate' | 'plans'>('generate');
  
  // Данные
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [tovStyles, setTovStyles] = useState<TovStyle[]>([]);
  const [plans, setPlans] = useState<ContentPlan[]>([]);
  
  // Форма генерации
  const [selectedBusiness, setSelectedBusiness] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('Telegram');
  const [selectedTov, setSelectedTov] = useState('Экспертный');
  const [postsPerWeek, setPostsPerWeek] = useState(5);
  const [period, setPeriod] = useState('');
  
  // Состояние
  const [generating, setGenerating] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<any>(null);
  const [selectedPlan, setSelectedPlan] = useState<ContentPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchBusinesses();
    fetchTovStyles();
    fetchPlans();
    
    // Устанавливаем период по умолчанию
    const now = new Date();
    const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 
                   'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    setPeriod(`${months[now.getMonth()]} ${now.getFullYear()}`);
  }, []);

  const fetchBusinesses = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      setBusinesses(data);
      if (data.length > 0 && !selectedBusiness) {
        setSelectedBusiness(data[0].id);
      }
    } catch (error) {
      console.error('Error fetching businesses:', error);
    }
  };

  const fetchTovStyles = async () => {
    try {
      const data = await api.get('/api/copywriter/tov-styles');
      setTovStyles(data);
    } catch (error) {
      console.error('Error:', error);
      setTovStyles([
        { key: 'Дружелюбный', name: 'Дружелюбный', description: 'Тёплый тон' },
        { key: 'Экспертный', name: 'Экспертный', description: 'Профессиональный' },
        { key: 'Провокационный', name: 'Провокационный', description: 'Дерзкий' },
      ]);
    }
  };

  const fetchPlans = async () => {
    try {
      const data = await api.get('/api/copywriter/content-plans');
      setPlans(data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleGenerate = async () => {
    if (!selectedBusiness) {
      setError('Выберите бизнес-профиль');
      return;
    }

    setGenerating(true);
    setError(null);
    setGeneratedPlan(null);

    try {
      const data = await api.post('/api/copywriter/content-plan/generate', {
          business_id: selectedBusiness,
          platform: selectedPlatform,
          tov: selectedTov,
          period,
          posts_per_week: postsPerWeek,
        });

      if (data.success) {
        setGeneratedPlan(data.plan);
        fetchPlans(); // Обновляем список
      } else {
        setError(data.error || 'Ошибка генерации');
      }
    } catch (error) {
      console.error('Error:', error);
      setError('Ошибка соединения с сервером');
    } finally {
      setGenerating(false);
    }
  };

  const handleExportToExcel = async (plan: ContentPlan) => {
    setExporting(true);
    try {
      // Получаем данные для экспорта
      const response = await fetch(`/api/copywriter/content-plans/${plan.id}/export`);
      const result = await response.json();
      
      if (!result.success) {
        window.alert('Ошибка экспорта: ' + result.error);
        return;
      }
      
      const data = result.data;
      
      // Создаём workbook
      const wb = XLSX.utils.book_new();
      
      // Лист 1: План публикаций
      const postsData = data.posts.map((post: any) => ({
        'Неделя': post.week,
        'День': post.day,
        'Рубрика': post.rubric,
        'Тема': post.topic,
        'Хук': post.hook,
        'CTA': post.cta,
        'Формат': post.format,
      }));
      const wsPlans = XLSX.utils.json_to_sheet(postsData);
      wsPlans['!cols'] = [
        { wch: 8 },  // Неделя
        { wch: 12 }, // День
        { wch: 20 }, // Рубрика
        { wch: 40 }, // Тема
        { wch: 30 }, // Хук
        { wch: 25 }, // CTA
        { wch: 12 }, // Формат
      ];
      XLSX.utils.book_append_sheet(wb, wsPlans, 'План публикаций');
      
      // Лист 2: Рубрикатор
      if (data.rubricator?.length > 0) {
        const rubricData = data.rubricator.map((r: any) => ({
          'Рубрика': r.name,
          'Описание': r.description,
          'Частота': r.frequency,
        }));
        const wsRubric = XLSX.utils.json_to_sheet(rubricData);
        XLSX.utils.book_append_sheet(wb, wsRubric, 'Рубрикатор');
      }
      
      // Лист 3: Идеи Reels
      if (data.reels_ideas?.length > 0) {
        const reelsData = data.reels_ideas.map((r: any) => ({
          'Идея': r.idea,
          'Хук (первые 3 сек)': r.hook,
          'Длительность': r.duration,
        }));
        const wsReels = XLSX.utils.json_to_sheet(reelsData);
        XLSX.utils.book_append_sheet(wb, wsReels, 'Идеи Reels');
      }
      
      // Лист 4: Хештеги
      if (data.hashtags) {
        const hashtagRows: any[] = [];
        if (data.hashtags.branded) {
          data.hashtags.branded.forEach((h: string) => hashtagRows.push({ 'Тип': 'Брендовые', 'Хештег': h }));
        }
        if (data.hashtags.niche) {
          data.hashtags.niche.forEach((h: string) => hashtagRows.push({ 'Тип': 'Нишевые', 'Хештег': h }));
        }
        if (data.hashtags.trending) {
          data.hashtags.trending.forEach((h: string) => hashtagRows.push({ 'Тип': 'Трендовые', 'Хештег': h }));
        }
        if (hashtagRows.length > 0) {
          const wsHashtags = XLSX.utils.json_to_sheet(hashtagRows);
          XLSX.utils.book_append_sheet(wb, wsHashtags, 'Хештеги');
        }
      }
      
      // Скачиваем файл
      const fileName = `${data.name.replace(/[^a-zA-Zа-яА-Я0-9]/g, '_')}.xlsx`;
      XLSX.writeFile(wb, fileName);
      
    } catch (error) {
      console.error('Export error:', error);
      window.alert('Ошибка при экспорте');
    } finally {
      setExporting(false);
    }
  };

  const handleExportGeneratedPlan = () => {
    if (!generatedPlan) return;
    
    // Создаём workbook для только что сгенерированного плана
    const wb = XLSX.utils.book_new();
    
    // Flatten posts
    const postsData: any[] = [];
    generatedPlan.weekly_plan?.forEach((week: any) => {
      week.posts?.forEach((post: any) => {
        postsData.push({
          'Неделя': week.week,
          'День': post.day,
          'Рубрика': post.rubric,
          'Тема': post.topic,
          'Хук': post.hook || '',
          'CTA': post.cta || '',
          'Формат': post.format || '',
        });
      });
    });
    
    const wsPlans = XLSX.utils.json_to_sheet(postsData);
    wsPlans['!cols'] = [
      { wch: 8 }, { wch: 12 }, { wch: 20 }, { wch: 40 }, { wch: 30 }, { wch: 25 }, { wch: 12 },
    ];
    XLSX.utils.book_append_sheet(wb, wsPlans, 'План публикаций');
    
    // Рубрикатор
    if (generatedPlan.rubricator?.length > 0) {
      const rubricData = generatedPlan.rubricator.map((r: any) => ({
        'Рубрика': r.name,
        'Описание': r.description,
        'Частота': r.frequency,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rubricData), 'Рубрикатор');
    }
    
    // Reels
    if (generatedPlan.reels_ideas?.length > 0) {
      const reelsData = generatedPlan.reels_ideas.map((r: any) => ({
        'Идея': r.idea,
        'Хук': r.hook,
        'Длительность': r.duration,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(reelsData), 'Идеи Reels');
    }
    
    // Hashtags
    if (generatedPlan.hashtags) {
      const hashtagRows: any[] = [];
      Object.entries(generatedPlan.hashtags).forEach(([type, tags]: [string, any]) => {
        if (Array.isArray(tags)) {
          tags.forEach((h: string) => hashtagRows.push({ 'Тип': type, 'Хештег': h }));
        }
      });
      if (hashtagRows.length > 0) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(hashtagRows), 'Хештеги');
      }
    }
    
    XLSX.writeFile(wb, `Контент-план_${selectedPlatform}_${period.replace(/\s/g, '_')}.xlsx`);
  };

  const currentBusiness = businesses.find(b => b.id === selectedBusiness);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">📅 Контент-план</h1>
            <p className="text-slate-500">Генерация контент-плана на месяц</p>
          </div>
          
          <div className="flex bg-white rounded-lg border border-slate-200 p-1">
            <button
              onClick={() => setActiveTab('generate')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'generate' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              ✨ Генерация
            </button>
            <button
              onClick={() => setActiveTab('plans')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'plans' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              📋 Готовые планы ({plans.length})
            </button>
          </div>
        </div>

        {/* Вкладка Генерация */}
        {activeTab === 'generate' && (
          <div className="grid grid-cols-12 gap-6">
            {/* Левая панель - Настройки */}
            <div className="col-span-4 space-y-4">
              {/* Бизнес */}
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">БИЗНЕС-ПРОФИЛЬ</label>
                <select
                  value={selectedBusiness}
                  onChange={(e) => setSelectedBusiness(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">Выберите...</option>
                  {businesses.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              {/* Платформа */}
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">ПЛАТФОРМА</label>
                <div className="grid grid-cols-2 gap-2">
                  {PLATFORMS.map(p => (
                    <button
                      key={p}
                      onClick={() => setSelectedPlatform(p)}
                      className={`px-3 py-2 rounded-lg border text-sm transition-colors ${
                        selectedPlatform === p
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {p === 'VK' && '💙'} {p === 'Telegram' && '✈️'} 
                      {p === 'Instagram' && '📸'} {p === 'Facebook' && '👤'} {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* TOV */}
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">ТОН ГОЛОСА</label>
                <select
                  value={selectedTov}
                  onChange={(e) => setSelectedTov(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                >
                  {tovStyles.map(t => (
                    <option key={t.key} value={t.key}>{t.name}</option>
                  ))}
                </select>
              </div>

              {/* Период и количество */}
              <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-3">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-2">ПЕРИОД</label>
                  <input
                    type="text"
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    placeholder="Январь 2025"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-2">ПОСТОВ В НЕДЕЛЮ</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="1"
                      max="7"
                      value={postsPerWeek}
                      onChange={(e) => setPostsPerWeek(parseInt(e.target.value))}
                      className="flex-1"
                    />
                    <span className="w-8 text-center font-medium">{postsPerWeek}</span>
                  </div>
                </div>
              </div>

              {/* Кнопка */}
              <button
                onClick={handleGenerate}
                disabled={generating || !selectedBusiness}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {generating ? '⏳ Генерация...' : '✨ Сгенерировать план'}
              </button>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}
            </div>

            {/* Правая панель - Результат */}
            <div className="col-span-8">
              {generating ? (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4 animate-pulse">📅</div>
                  <p className="text-slate-600">Генерируем контент-план...</p>
                  <p className="text-sm text-slate-400 mt-2">Это может занять 30-60 секунд</p>
                </div>
              ) : generatedPlan ? (
                <div className="space-y-4">
                  {/* Кнопка экспорта */}
                  <div className="flex justify-end">
                    <button
                      onClick={handleExportGeneratedPlan}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 flex items-center gap-2"
                    >
                      📥 Скачать Excel
                    </button>
                  </div>

                  {/* Рубрикатор */}
                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <h3 className="font-medium text-slate-800 mb-3">📚 Рубрикатор</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {generatedPlan.rubricator?.map((r: any, i: number) => (
                        <div key={i} className="p-3 bg-slate-50 rounded-lg">
                          <div className="font-medium text-slate-700">{r.name}</div>
                          <div className="text-sm text-slate-500">{r.description}</div>
                          <div className="text-xs text-blue-600 mt-1">{r.frequency}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* План по неделям */}
                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <h3 className="font-medium text-slate-800 mb-3">📆 План публикаций</h3>
                    <div className="space-y-4">
                      {generatedPlan.weekly_plan?.map((week: any) => (
                        <div key={week.week} className="border border-slate-100 rounded-lg p-3">
                          <div className="font-medium text-slate-700 mb-2">Неделя {week.week}</div>
                          <div className="space-y-2">
                            {week.posts?.map((post: any, i: number) => (
                              <div key={i} className="flex items-start gap-3 p-2 bg-slate-50 rounded">
                                <div className="text-xs text-slate-500 w-20">{post.day}</div>
                                <div className="flex-1">
                                  <div className="text-sm font-medium text-slate-700">{post.topic}</div>
                                  <div className="text-xs text-slate-500">{post.rubric} • {post.format}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Хештеги */}
                  {generatedPlan.hashtags && (
                    <div className="bg-white rounded-xl p-4 border border-slate-200">
                      <h3 className="font-medium text-slate-800 mb-3"># Хештеги</h3>
                      <div className="flex flex-wrap gap-2">
                        {generatedPlan.hashtags.branded?.map((h: string, i: number) => (
                          <span key={i} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm">{h}</span>
                        ))}
                        {generatedPlan.hashtags.niche?.map((h: string, i: number) => (
                          <span key={i} className="px-2 py-1 bg-green-100 text-green-700 rounded text-sm">{h}</span>
                        ))}
                        {generatedPlan.hashtags.trending?.map((h: string, i: number) => (
                          <span key={i} className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-sm">{h}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Идеи Reels */}
                  {generatedPlan.reels_ideas?.length > 0 && (
                    <div className="bg-white rounded-xl p-4 border border-slate-200">
                      <h3 className="font-medium text-slate-800 mb-3">🎬 Идеи для Reels</h3>
                      <div className="space-y-2">
                        {generatedPlan.reels_ideas.map((idea: any, i: number) => (
                          <div key={i} className="p-3 bg-slate-50 rounded-lg">
                            <div className="text-sm text-slate-700">{idea.idea}</div>
                            <div className="text-xs text-slate-500 mt-1">Хук: {idea.hook} • {idea.duration}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">📅</div>
                  <p className="text-slate-500">Выберите параметры и нажмите "Сгенерировать"</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Вкладка Готовые планы */}
        {activeTab === 'plans' && (
          <div className="grid grid-cols-12 gap-6">
            <div className={selectedPlan ? 'col-span-5' : 'col-span-12'}>
              {plans.length === 0 ? (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">📭</div>
                  <p className="text-slate-500">Нет сохранённых контент-планов</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {plans.map(plan => (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlan(plan)}
                      className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                        selectedPlan?.id === plan.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-slate-800">{plan.name}</div>
                          <div className="text-sm text-slate-500">{plan.platform} • {plan.tov}</div>
                        </div>
                        <div className="text-xs text-slate-400">
                          {new Date(plan.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedPlan && (
              <div className="col-span-7 space-y-4">
                <div className="bg-white rounded-xl p-4 border border-slate-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-lg font-medium text-slate-800 mb-2">{selectedPlan.name}</h2>
                      <div className="flex gap-2 text-sm">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded">{selectedPlan.platform}</span>
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded">{selectedPlan.tov}</span>
                        <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded">{selectedPlan.period}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleExportToExcel(selectedPlan)}
                      disabled={exporting}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                    >
                      {exporting ? '⏳' : '📥'} Скачать Excel
                    </button>
                  </div>
                </div>

                {/* Рубрикатор */}
                {selectedPlan.rubricator && (
                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <h3 className="font-medium text-slate-800 mb-3">📚 Рубрикатор</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {(typeof selectedPlan.rubricator === 'string' 
                        ? JSON.parse(selectedPlan.rubricator) 
                        : selectedPlan.rubricator
                      )?.map((r: any, i: number) => (
                        <div key={i} className="p-2 bg-slate-50 rounded text-sm">
                          <div className="font-medium">{r.name}</div>
                          <div className="text-slate-500 text-xs">{r.frequency}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* План */}
                {selectedPlan.posts_plan && (
                  <div className="bg-white rounded-xl p-4 border border-slate-200 max-h-96 overflow-y-auto">
                    <h3 className="font-medium text-slate-800 mb-3">📆 План</h3>
                    {(typeof selectedPlan.posts_plan === 'string' 
                      ? JSON.parse(selectedPlan.posts_plan) 
                      : selectedPlan.posts_plan
                    )?.map((week: any) => (
                      <div key={week.week} className="mb-3">
                        <div className="text-sm font-medium text-slate-600 mb-1">Неделя {week.week}</div>
                        {week.posts?.map((post: any, i: number) => (
                          <div key={i} className="text-sm p-2 bg-slate-50 rounded mb-1">
                            <span className="text-slate-500">{post.day}:</span> {post.topic}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
