import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface BusinessProfile {
  id: string;
  name: string;
  status: string;
  utp: string;
  cjm: any;
}

interface CJMData {
  stages: string[];
  customer_activities: string[];
  customer_goals: string[];
  touchpoints: string[];
  emotions: number[];
  emotion_labels: string[];
  business_goals: string[];
  kpis: string[];
  org_activities: string[];
  responsible: string[];
  technologies: string[];
}

const STAGE_COLORS = [
  { bg: 'bg-emerald-100', border: 'border-emerald-300', header: 'bg-emerald-600' },
  { bg: 'bg-teal-100', border: 'border-teal-300', header: 'bg-teal-600' },
  { bg: 'bg-cyan-100', border: 'border-cyan-300', header: 'bg-cyan-600' },
  { bg: 'bg-blue-100', border: 'border-blue-300', header: 'bg-blue-600' },
  { bg: 'bg-indigo-100', border: 'border-indigo-300', header: 'bg-indigo-600' },
  { bg: 'bg-violet-100', border: 'border-violet-300', header: 'bg-violet-600' },
];

const EMOTION_ICONS = ['😫', '😟', '😐', '🙂', '😊'];

const ROW_LABELS = [
  { key: 'customer_activities', label: 'Клиентская активность', icon: '👤' },
  { key: 'customer_goals', label: 'Клиентские цели', icon: '🎯' },
  { key: 'touchpoints', label: 'Точки контакта', icon: '📱' },
  { key: 'emotions', label: 'Эмоции', icon: '💭', isChart: true },
  { key: 'business_goals', label: 'Бизнес-задачи', icon: '📊' },
  { key: 'kpis', label: 'KPIs', icon: '📈' },
  { key: 'org_activities', label: 'Орг. активности', icon: '⚙️' },
  { key: 'responsible', label: 'Ответственные', icon: '👥' },
  { key: 'technologies', label: 'Технологии', icon: '💻' },
];

export default function CJM() {
  const [activeTab, setActiveTab] = useState<'generate' | 'ready'>('generate');
  const [profiles, setProfiles] = useState<BusinessProfile[]>([]);
  const [profilesWithCJM, setProfilesWithCJM] = useState<BusinessProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const [cjmData, setCjmData] = useState<CJMData | null>(null);

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      
      // Профили с УТП но без CJM — для генерации
      const forGeneration = data.filter((p: BusinessProfile) => 
        (p.utp || p.status === 'УТП готово' || p.status === 'JTBD готово') && !p.cjm
      );
      setProfiles(forGeneration);
      
      // Профили с готовым CJM
      const withCJM = data.filter((p: BusinessProfile) => p.cjm);
      setProfilesWithCJM(withCJM);
      
      // Если есть готовые — показываем вкладку "Готовые"
      if (withCJM.length > 0 && forGeneration.length === 0) {
        setActiveTab('ready');
      }
    } catch (error) {
      console.error('Error fetching profiles:', error);
    }
  };

  const loadProfile = async (profileId: string) => {
    try {
      const data = await api.get(`/api/strategy/profiles/${profileId}`);
      
      if (data.cjm) {
        const cjm = typeof data.cjm === 'string' ? JSON.parse(data.cjm) : data.cjm;
        setCjmData(cjm);
      } else {
        setCjmData(null);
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
    setCjmData(null);

    try {
      const data = await api.post(`/api/strategy/generate-cjm/${selectedProfileId}`);

      if (data.success) {
        setCjmData(data.cjm);
        // Обновляем списки
        await fetchProfiles();
        // Переключаемся на "Готовые" и оставляем выбранный профиль
        setActiveTab('ready');
        // НЕ сбрасываем selectedProfileId - он нужен для отображения
      } else {
        window.alert('Ошибка генерации: ' + (data.error || 'Неизвестная ошибка'));
      }
    } catch (error) {
      console.error('Error generating CJM:', error);
      window.alert('Ошибка генерации CJM');
    } finally {
      setGenerating(false);
    }
  };

  const handleExportPDF = async () => {
    if (!cjmData) return;
    
    const profile = profilesWithCJM.find(p => p.id === selectedProfileId);
    const profileName = profile?.name || 'CJM';
    
    try {
      // Для PDF нужен blob response - используем fetch напрямую с токеном
      const token = localStorage.getItem('token');
      const response = await fetch('https://api.avacloude.com/api/strategy/export-cjm-pdf', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          profile_name: profileName,
          cjm: cjmData
        })
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CJM_${new Date().toISOString().slice(0,10)}.pdf`;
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

  // Компонент графика эмоций
  const EmotionChart = ({ emotions, labels }: { emotions: number[], labels: string[] }) => {
    const width = 100 / emotions.length;
    const maxEmotion = 5;
    const minEmotion = 1;
    
    const points = emotions.map((val, i) => {
      const x = (i * width) + (width / 2);
      const y = 100 - ((val - minEmotion) / (maxEmotion - minEmotion)) * 80 - 10;
      return { x, y, val, label: labels[i] || '' };
    });

    const pathD = points.reduce((acc, point, i) => {
      if (i === 0) return `M ${point.x} ${point.y}`;
      const prev = points[i - 1];
      const cpX = (prev.x + point.x) / 2;
      return `${acc} C ${cpX} ${prev.y}, ${cpX} ${point.y}, ${point.x} ${point.y}`;
    }, '');

    return (
      <div className="relative h-32">
        <div className="absolute inset-0 flex flex-col justify-between py-2 pointer-events-none">
          {[5, 4, 3, 2, 1].map(level => (
            <div key={level} className="border-b border-slate-100 flex items-center">
              <span className="text-xs text-slate-300 w-6">{EMOTION_ICONS[level - 1]}</span>
            </div>
          ))}
        </div>
        
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path
            d={pathD}
            fill="none"
            stroke="#8B5CF6"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          
          {points.map((point, i) => (
            <g key={i}>
              <circle
                cx={point.x}
                cy={point.y}
                r="3"
                fill={point.val >= 4 ? '#10B981' : point.val >= 3 ? '#F59E0B' : '#EF4444'}
                stroke="white"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
        </svg>

        <div className="absolute bottom-0 left-0 right-0 flex">
          {labels.map((label, i) => (
            <div 
              key={i} 
              className="flex-1 text-center px-1"
              style={{ width: `${width}%` }}
            >
              <span className="text-xs text-slate-500 line-clamp-2">{label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Компонент отображения CJM
  const CJMDisplay = () => (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse min-w-[1000px]">
          <thead>
            <tr>
              <th className="w-40 p-3 bg-slate-700 text-white text-left text-sm font-medium border-r border-slate-600">
                Шаги
              </th>
              {cjmData!.stages.map((stage, i) => (
                <th 
                  key={i} 
                  className={`p-3 text-white text-center text-sm font-medium border-r border-white/20 ${STAGE_COLORS[i % STAGE_COLORS.length].header}`}
                >
                  {stage}
                </th>
              ))}
            </tr>
          </thead>
          
          <tbody>
            {ROW_LABELS.map((row, rowIndex) => (
              <tr key={row.key} className={rowIndex % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                <td className="p-3 border-r border-slate-200 bg-slate-100">
                  <div className="flex items-center gap-2">
                    <span>{row.icon}</span>
                    <span className="text-sm font-medium text-slate-700">{row.label}</span>
                  </div>
                </td>
                
                {row.isChart ? (
                  <td colSpan={cjmData!.stages.length} className="p-2 border-r border-slate-200">
                    <EmotionChart 
                      emotions={cjmData!.emotions} 
                      labels={cjmData!.emotion_labels} 
                    />
                  </td>
                ) : (
                  cjmData!.stages.map((_, colIndex) => {
                    const data = (cjmData as any)[row.key];
                    const value = data?.[colIndex] || '—';
                    const stageColor = STAGE_COLORS[colIndex % STAGE_COLORS.length];
                    
                    return (
                      <td 
                        key={colIndex} 
                        className={`p-3 border-r border-slate-200 text-sm text-slate-700 align-top ${stageColor.bg} ${stageColor.border} border-l-2`}
                      >
                        {value}
                      </td>
                    );
                  })
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-slate-200 bg-slate-50">
        <div className="flex items-center justify-center gap-6">
          <span className="text-sm text-slate-500">Уровень эмоций:</span>
          {EMOTION_ICONS.map((icon, i) => (
            <div key={i} className="flex items-center gap-1">
              <span className="text-lg">{icon}</span>
              <span className="text-xs text-slate-400">{i + 1}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-800">🗺️ Customer Journey Map</h1>
        <p className="text-sm text-slate-500">Карта пути клиента от первого контакта до лояльности</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => { setActiveTab('generate'); setCjmData(null); setSelectedProfileId(''); }}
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
          ✅ Готовые ({profilesWithCJM.length})
        </button>
      </div>

      {activeTab === 'generate' ? (
        <>
          {/* Контролы генерации */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 mb-6">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <label className="text-sm text-slate-600 block mb-1">Бизнес-профиль (без CJM)</label>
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
                    '🗺️ Сгенерировать CJM'
                  )}
                </button>
              </div>
            </div>

            {profiles.length === 0 && (
              <p className="text-sm text-amber-600 mt-3">
                ⚠️ Все профили уже имеют CJM или нет профилей с УТП
              </p>
            )}
          </div>

          {generating && (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4 animate-pulse">🗺️</div>
              <p className="text-slate-600">AI строит карту пути клиента...</p>
              <p className="text-sm text-slate-400 mt-2">Анализируем touchpoints, эмоции, цели...</p>
            </div>
          )}

          {!generating && profiles.length > 0 && !selectedProfileId && (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4">🗺️</div>
              <p className="text-slate-500">Выберите бизнес-профиль для генерации CJM</p>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Список готовых CJM */}
          {profilesWithCJM.length === 0 ? (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4">📭</div>
              <p className="text-slate-500">Пока нет готовых CJM</p>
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
                    <label className="text-sm text-slate-600 block mb-1">Готовые CJM</label>
                    <select
                      className="w-full px-3 py-2 border border-slate-200 rounded"
                      value={selectedProfileId}
                      onChange={(e) => {
                        setSelectedProfileId(e.target.value);
                        if (e.target.value) loadProfile(e.target.value);
                      }}
                    >
                      <option value="">Выберите профиль...</option>
                      {profilesWithCJM.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  {cjmData && (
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
              {cjmData ? (
                <CJMDisplay />
              ) : (
                <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
                  <div className="text-5xl mb-4">🗺️</div>
                  <p className="text-slate-500">Выберите профиль для просмотра CJM</p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
