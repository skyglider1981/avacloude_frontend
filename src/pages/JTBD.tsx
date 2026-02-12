import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface BusinessProfile {
  id: string;
  name: string;
  status: string;
  utp: string;
  product: string;
  jtbd: any;
}

interface JTBDJob {
  segment: string;
  main_job: string;
  functional: string[];
  emotional: string[];
  social: string[];
  triggers: string[];
  barriers: string[];
}

interface JTBDResult {
  jobs: JTBDJob[];
  insights: string[];
  formulas: string[];
  product_mapping: Array<{ job: string; solution: string }>;
}

export default function JTBD() {
  const [activeTab, setActiveTab] = useState<'generate' | 'ready'>('generate');
  const [profiles, setProfiles] = useState<BusinessProfile[]>([]);
  const [profilesWithJTBD, setProfilesWithJTBD] = useState<BusinessProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [selectedProfile, setSelectedProfile] = useState<BusinessProfile | null>(null);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<JTBDResult | null>(null);
  const [expandedCards, setExpandedCards] = useState<string[]>([]);

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      
      // Профили с УТП но без JTBD — для генерации
      const forGeneration = data.filter((p: BusinessProfile) => 
        (p.utp || p.status === 'УТП готово') && !p.jtbd
      );
      setProfiles(forGeneration);
      
      // Профили с готовым JTBD
      const withJTBD = data.filter((p: BusinessProfile) => p.jtbd);
      setProfilesWithJTBD(withJTBD);
      
      // Если есть готовые — показываем вкладку "Готовые"
      if (withJTBD.length > 0 && forGeneration.length === 0) {
        setActiveTab('ready');
      }
    } catch (error) {
      console.error('Error fetching profiles:', error);
    }
  };

  const loadProfile = async (profileId: string) => {
    try {
      const data = await api.get(`/api/strategy/profiles/${profileId}`);
      setSelectedProfile(data);
      
      if (data.jtbd) {
        const jtbdData = typeof data.jtbd === 'string' ? JSON.parse(data.jtbd) : data.jtbd;
        
        if (jtbdData.jobs && Array.isArray(jtbdData.jobs)) {
          setResult({
            jobs: jtbdData.jobs,
            insights: jtbdData.insights || [],
            formulas: jtbdData.formulas || [],
            product_mapping: jtbdData.product_mapping || [],
          });
          if (jtbdData.jobs.length > 0) {
            setExpandedCards([jtbdData.jobs[0].segment]);
          }
        } else if (Array.isArray(jtbdData)) {
          setResult({
            jobs: jtbdData,
            insights: [],
            formulas: [],
            product_mapping: [],
          });
          if (jtbdData.length > 0) {
            setExpandedCards([jtbdData[0].segment]);
          }
        }
      } else {
        setResult(null);
        setExpandedCards([]);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const handleGenerate = async () => {
    if (!selectedProfileId) {
      window.alert('Выберите бизнес-профиль');
      return;
    }

    setGenerating(true);
    setResult(null);

    try {
      const data = await api.post(`/api/strategy/generate-jtbd/${selectedProfileId}`);

      if (data.success) {
        const newResult = {
          jobs: data.jobs || [],
          insights: data.insights || [],
          formulas: data.formulas || [],
          product_mapping: data.product_mapping || [],
        };
        setResult(newResult);
        if (data.jobs?.length > 0) {
          setExpandedCards([data.jobs[0].segment]);
        }
        // Обновляем списки
        await fetchProfiles();
        // Переключаемся на "Готовые" и оставляем выбранный профиль
        setActiveTab('ready');
        // НЕ сбрасываем selectedProfileId - он нужен для отображения
      } else {
        window.alert('Ошибка генерации: ' + (data.error || 'Неизвестная ошибка'));
      }
    } catch (error) {
      console.error('Error generating JTBD:', error);
      window.alert('Ошибка генерации JTBD');
    } finally {
      setGenerating(false);
    }
  };

  const handleExportPDF = async () => {
    if (!result || !selectedProfile) return;
    
    try {
      // Для PDF нужен blob response - используем fetch с токеном
      const token = localStorage.getItem('token');
      const response = await fetch('https://api.avacloude.com/api/strategy/export-jtbd-pdf', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          profile_name: selectedProfile.name,
          jtbd: result
        })
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `JTBD_${new Date().toISOString().slice(0,10)}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
      } else {
        window.alert('Ошибка экспорта PDF');
      }
    } catch (error) {
      console.error('Error exporting PDF:', error);
      window.alert('Ошибка экспорта PDF');
    }
  };

  const toggleCard = (segment: string) => {
    setExpandedCards(prev =>
      prev.includes(segment)
        ? prev.filter(s => s !== segment)
        : [...prev, segment]
    );
  };

  const getSegmentIcon = (segment: string): string => {
    const lower = segment.toLowerCase();
    if (lower.includes('владел') || lower.includes('директор') || lower.includes('ceo')) return '👔';
    if (lower.includes('маркетолог')) return '📊';
    if (lower.includes('менеджер')) return '👩‍💼';
    if (lower.includes('разработ') || lower.includes('developer')) return '💻';
    if (lower.includes('дизайн')) return '🎨';
    if (lower.includes('аналитик')) return '📈';
    if (lower.includes('продаж') || lower.includes('sales')) return '💰';
    return '👤';
  };

  const getSegmentColor = (index: number): string => {
    const colors = [
      'border-blue-200 bg-blue-50',
      'border-purple-200 bg-purple-50',
      'border-green-200 bg-green-50',
      'border-orange-200 bg-orange-50',
    ];
    return colors[index % colors.length];
  };

  const stats = result ? {
    segments: result.jobs.length,
    triggers: result.jobs.reduce((acc, j) => acc + (j.triggers?.length || 0), 0),
    barriers: result.jobs.reduce((acc, j) => acc + (j.barriers?.length || 0), 0),
    insights: result.insights.length,
  } : null;

  // Компонент отображения JTBD результатов
  const JTBDDisplay = () => (
    <div className="space-y-6">
      {/* Сводка */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-slate-200 text-center">
          <div className="text-2xl font-bold text-blue-600">{stats?.segments}</div>
          <div className="text-sm text-slate-500">Сегментов</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 text-center">
          <div className="text-2xl font-bold text-green-600">{stats?.triggers}</div>
          <div className="text-sm text-slate-500">Триггеров</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 text-center">
          <div className="text-2xl font-bold text-orange-600">{stats?.barriers}</div>
          <div className="text-sm text-slate-500">Барьеров</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 text-center">
          <div className="text-2xl font-bold text-purple-600">{stats?.insights}</div>
          <div className="text-sm text-slate-500">Инсайтов</div>
        </div>
      </div>

      {/* Карточки JTBD */}
      <div>
        <h2 className="text-lg font-medium text-slate-800 mb-4">🎯 JTBD по сегментам</h2>
        <div className="grid grid-cols-2 gap-4">
          {result!.jobs.map((job, index) => (
            <div
              key={job.segment}
              className={`rounded-lg border-2 overflow-hidden transition-all ${getSegmentColor(index)}`}
            >
              <div
                className="p-4 cursor-pointer flex items-center justify-between"
                onClick={() => toggleCard(job.segment)}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{getSegmentIcon(job.segment)}</span>
                  <div>
                    <h3 className="font-medium text-slate-800">{job.segment}</h3>
                    <p className="text-sm text-slate-600 line-clamp-1">{job.main_job}</p>
                  </div>
                </div>
                <span className={`transition-transform ${expandedCards.includes(job.segment) ? 'rotate-180' : ''}`}>
                  ▼
                </span>
              </div>

              {expandedCards.includes(job.segment) && (
                <div className="p-4 pt-0 space-y-4 bg-white/50">
                  <div>
                    <p className="text-sm font-medium text-slate-700 mb-1">📌 Основная задача:</p>
                    <p className="text-slate-800 bg-white p-2 rounded border border-slate-100">
                      {job.main_job}
                    </p>
                  </div>

                  {job.functional?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-slate-700 mb-1">🔧 Функциональные аспекты:</p>
                      <ul className="space-y-1">
                        {job.functional.map((item, i) => (
                          <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                            <span className="text-blue-500">•</span> {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {job.emotional?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-slate-700 mb-1">❤️ Эмоциональные аспекты:</p>
                      <ul className="space-y-1">
                        {job.emotional.map((item, i) => (
                          <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                            <span className="text-red-500">•</span> {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {job.social?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-slate-700 mb-1">👥 Социальные аспекты:</p>
                      <ul className="space-y-1">
                        {job.social.map((item, i) => (
                          <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                            <span className="text-purple-500">•</span> {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {job.triggers?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-slate-700 mb-1">⚡ Триггеры покупки:</p>
                      <div className="flex flex-wrap gap-2">
                        {job.triggers.map((item, i) => (
                          <span key={i} className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {job.barriers?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-slate-700 mb-1">🚧 Барьеры:</p>
                      <div className="flex flex-wrap gap-2">
                        {job.barriers.map((item, i) => (
                          <span key={i} className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Общие инсайты */}
      {result!.insights.length > 0 && (
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <h2 className="text-lg font-medium text-slate-800 mb-3">💡 Общие инсайты</h2>
          <ul className="space-y-2">
            {result!.insights.map((insight, i) => (
              <li key={i} className="text-slate-700 flex items-start gap-2">
                <span className="text-amber-500">💡</span> {insight}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Формулы JTBD */}
      {result!.formulas.length > 0 && (
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <h2 className="text-lg font-medium text-slate-800 mb-2">📝 Формулы JTBD</h2>
          <p className="text-sm text-slate-500 mb-3">
            "Когда я [ситуация], я хочу [мотивация], чтобы [ожидаемый результат]"
          </p>
          <div className="space-y-2">
            {result!.formulas.map((formula, i) => (
              <div key={i} className="p-3 bg-slate-50 rounded border border-slate-100 text-slate-700 italic">
                "{formula}"
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Связь с продуктом */}
      {result!.product_mapping.length > 0 && (
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <h2 className="text-lg font-medium text-slate-800 mb-3">🔗 Как продукт закрывает Jobs</h2>
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 text-sm font-medium text-slate-600">Job (Задача)</th>
                <th className="text-left py-2 text-sm font-medium text-slate-600">Как решаем</th>
              </tr>
            </thead>
            <tbody>
              {result!.product_mapping.map((item, i) => (
                <tr key={i} className="border-b border-slate-100">
                  <td className="py-2 text-sm text-slate-700">{item.job}</td>
                  <td className="py-2 text-sm text-slate-600">{item.solution}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-800">🎯 Jobs To Be Done</h1>
        <p className="text-sm text-slate-500">Понимание задач, которые клиенты "нанимают" ваш продукт решать</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => { setActiveTab('generate'); setResult(null); setSelectedProfileId(''); setSelectedProfile(null); }}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'generate'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          🔄 Генерация ({profiles.length})
        </button>
        <button
          onClick={() => { setActiveTab('ready'); }}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'ready'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          ✅ Готовые ({profilesWithJTBD.length})
        </button>
      </div>

      {activeTab === 'generate' ? (
        <>
          {/* Контролы генерации */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 mb-6">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <label className="text-sm text-slate-600 block mb-1">Бизнес-профиль (без JTBD)</label>
                <select
                  className="w-full px-3 py-2 border border-slate-200 rounded"
                  value={selectedProfileId}
                  onChange={(e) => setSelectedProfileId(e.target.value)}
                >
                  <option value="">Выберите профиль...</option>
                  {profiles.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              
              <div className="pt-6">
                <button
                  onClick={handleGenerate}
                  disabled={generating || !selectedProfileId}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {generating ? (
                    <span className="flex items-center gap-2">
                      <span className="animate-spin">⏳</span> Генерация...
                    </span>
                  ) : (
                    '🔄 Сгенерировать JTBD'
                  )}
                </button>
              </div>
            </div>

            {profiles.length === 0 && (
              <p className="text-sm text-amber-600 mt-3">
                ⚠️ Все профили уже имеют JTBD или нет профилей с УТП
              </p>
            )}
          </div>

          {generating && (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4 animate-pulse">🎯</div>
              <p className="text-slate-600">AI анализирует продукт и формирует JTBD...</p>
              <p className="text-sm text-slate-400 mt-2">Определяем сегменты, триггеры, барьеры...</p>
            </div>
          )}

          {!generating && profiles.length > 0 && !selectedProfileId && (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4">🎯</div>
              <p className="text-slate-500">Выберите бизнес-профиль для генерации JTBD</p>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Список готовых JTBD */}
          {profilesWithJTBD.length === 0 ? (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4">📭</div>
              <p className="text-slate-500">Пока нет готовых JTBD</p>
              <button
                onClick={() => setActiveTab('generate')}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm"
              >
                Сгенерировать
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Выбор профиля */}
              <div className="bg-white p-4 rounded-lg border border-slate-200">
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <label className="text-sm text-slate-600 block mb-1">Готовые JTBD</label>
                    <select
                      className="w-full px-3 py-2 border border-slate-200 rounded"
                      value={selectedProfileId}
                      onChange={(e) => {
                        setSelectedProfileId(e.target.value);
                        if (e.target.value) loadProfile(e.target.value);
                      }}
                    >
                      <option value="">Выберите профиль...</option>
                      {profilesWithJTBD.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  {result && (
                    <div className="pt-6">
                      <button
                        onClick={handleExportPDF}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
                      >
                        📥 Скачать PDF
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Отображение результатов */}
              {result ? (
                <JTBDDisplay />
              ) : (
                <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
                  <div className="text-5xl mb-4">🎯</div>
                  <p className="text-slate-500">Выберите профиль для просмотра JTBD</p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
