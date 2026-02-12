import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface BusinessProfile {
  id: string;
  name: string;
  status: string;
  utp: string;
}

interface SwotData {
  strengths: string;
  weaknesses: string;
  opportunities: string;
  threats: string;
}

interface TowsData {
  strategy_so: string;
  strategy_wo: string;
  strategy_st: string;
  strategy_wt: string;
}

interface SwotAnalysis {
  id: string;
  name: string;
  business_name: string;
  status: string;
  created_at: string;
  swot: SwotData;
  tows: TowsData;
  recommendations: string;
  priorities: string;
}

export default function SWOT() {
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
  const [profiles, setProfiles] = useState<BusinessProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [analyses, setAnalyses] = useState<SwotAnalysis[]>([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState<SwotAnalysis | null>(null);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<SwotAnalysis | null>(null);

  useEffect(() => {
    fetchProfiles();
    fetchAnalyses();
  }, []);

  const fetchProfiles = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      setProfiles(data);
      
      if (data.length > 0 && !selectedProfileId) {
        setSelectedProfileId(data[0].id);
      }
    } catch (error) {
      console.error('Error fetching profiles:', error);
    }
  };

  const fetchAnalyses = async () => {
    try {
      const data = await api.get('/api/strategy/swot-analyses');
      setAnalyses(data);
    } catch (error) {
      console.error('Error fetching analyses:', error);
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
      const data = await api.post(`/api/strategy/generate-swot/${selectedProfileId}`);

      if (data.success) {
        setResult(data);
        fetchAnalyses();
      } else {
        window.alert('Ошибка генерации: ' + (data.error || 'Неизвестная ошибка'));
      }
    } catch (error) {
      console.error('Error generating SWOT:', error);
      window.alert('Ошибка генерации SWOT');
    } finally {
      setGenerating(false);
    }
  };

  const loadAnalysis = async (analysisId: string) => {
    try {
      const data = await api.get(`/api/strategy/swot-analyses/${analysisId}`);
      setSelectedAnalysis(data);
      setResult(data);
      setActiveTab('new');
    } catch (error) {
      console.error('Error loading analysis:', error);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderBulletList = (text: string) => {
    if (!text) return null;
    const lines = text.split('\n').filter(l => l.trim());
    return (
      <ul className="space-y-1">
        {lines.map((line, i) => (
          <li key={i} className="text-sm text-slate-700">
            {line.startsWith('•') || line.startsWith('-') ? line : `• ${line}`}
          </li>
        ))}
      </ul>
    );
  };

  // SWOT матрица
  const SwotMatrix = ({ swot }: { swot: SwotData }) => (
    <div className="grid grid-cols-2 gap-4">
      {/* Strengths */}
      <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
        <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
          <span className="text-xl">💪</span> Сильные стороны (S)
        </h3>
        {renderBulletList(swot.strengths)}
      </div>

      {/* Weaknesses */}
      <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
        <h3 className="font-semibold text-red-800 mb-3 flex items-center gap-2">
          <span className="text-xl">⚠️</span> Слабые стороны (W)
        </h3>
        {renderBulletList(swot.weaknesses)}
      </div>

      {/* Opportunities */}
      <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-800 mb-3 flex items-center gap-2">
          <span className="text-xl">🚀</span> Возможности (O)
        </h3>
        {renderBulletList(swot.opportunities)}
      </div>

      {/* Threats */}
      <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-4">
        <h3 className="font-semibold text-orange-800 mb-3 flex items-center gap-2">
          <span className="text-xl">⚡</span> Угрозы (T)
        </h3>
        {renderBulletList(swot.threats)}
      </div>
    </div>
  );

  // TOWS матрица
  const TowsMatrix = ({ tows }: { tows: TowsData }) => (
    <div className="grid grid-cols-2 gap-4">
      {/* SO */}
      <div className="bg-emerald-50 border-2 border-emerald-300 rounded-lg p-4">
        <h3 className="font-semibold text-emerald-800 mb-3 flex items-center gap-2">
          <span className="text-xl">🎯</span> SO: Агрессивный рост
        </h3>
        <p className="text-xs text-emerald-600 mb-2">Сила + Возможности</p>
        {renderBulletList(tows.strategy_so)}
      </div>

      {/* WO */}
      <div className="bg-cyan-50 border-2 border-cyan-300 rounded-lg p-4">
        <h3 className="font-semibold text-cyan-800 mb-3 flex items-center gap-2">
          <span className="text-xl">🔧</span> WO: Улучшения
        </h3>
        <p className="text-xs text-cyan-600 mb-2">Слабость + Возможности</p>
        {renderBulletList(tows.strategy_wo)}
      </div>

      {/* ST */}
      <div className="bg-violet-50 border-2 border-violet-300 rounded-lg p-4">
        <h3 className="font-semibold text-violet-800 mb-3 flex items-center gap-2">
          <span className="text-xl">🛡️</span> ST: Диверсификация
        </h3>
        <p className="text-xs text-violet-600 mb-2">Сила + Угрозы</p>
        {renderBulletList(tows.strategy_st)}
      </div>

      {/* WT */}
      <div className="bg-slate-100 border-2 border-slate-300 rounded-lg p-4">
        <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
          <span className="text-xl">🏃</span> WT: Защита
        </h3>
        <p className="text-xs text-slate-600 mb-2">Слабость + Угрозы</p>
        {renderBulletList(tows.strategy_wt)}
      </div>
    </div>
  );

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-800">📊 SWOT-TOWS Анализ</h1>
        <p className="text-sm text-slate-500">Стратегический анализ сильных/слабых сторон и формирование стратегий</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('new')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'new'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          📊 Новый анализ
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          📚 История ({analyses.length})
        </button>
      </div>

      {activeTab === 'new' ? (
        <>
          {/* Контролы */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 mb-6">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <label className="text-sm text-slate-600 block mb-1">Бизнес-профиль</label>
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
                      <span className="animate-spin">⏳</span> Анализ...
                    </span>
                  ) : (
                    '🔍 Запустить SWOT-TOWS'
                  )}
                </button>
              </div>
            </div>
          </div>

          {generating ? (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4 animate-pulse">📊</div>
              <p className="text-slate-600">AI проводит стратегический анализ...</p>
              <p className="text-sm text-slate-400 mt-2">SWOT → TOWS → Рекомендации</p>
            </div>
          ) : result ? (
            <div className="space-y-6">
              {/* SWOT Matrix */}
              <div>
                <h2 className="text-lg font-medium text-slate-800 mb-4">📊 SWOT-матрица</h2>
                <SwotMatrix swot={result.swot} />
              </div>

              {/* TOWS Strategies */}
              <div>
                <h2 className="text-lg font-medium text-slate-800 mb-4">🎯 TOWS-стратегии</h2>
                <TowsMatrix tows={result.tows} />
              </div>

              {/* Recommendations */}
              {result.recommendations && (
                <div className="bg-white p-4 rounded-lg border border-slate-200">
                  <h2 className="text-lg font-medium text-slate-800 mb-3">📝 Ключевые рекомендации</h2>
                  <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-line">
                    {result.recommendations}
                  </div>
                </div>
              )}

              {/* Priorities */}
              {result.priorities && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-4 rounded-lg border border-amber-200">
                  <h2 className="text-lg font-medium text-amber-800 mb-3">🔥 Приоритетные действия</h2>
                  <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-line">
                    {result.priorities}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4">📊</div>
              <p className="text-slate-500">Выберите бизнес-профиль и запустите анализ</p>
              <p className="text-sm text-slate-400 mt-2">
                AI проведёт SWOT-анализ и сформирует TOWS-стратегии
              </p>
            </div>
          )}
        </>
      ) : (
        /* История */
        <div className="space-y-3">
          {analyses.length === 0 ? (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-4xl mb-4">📭</div>
              <p className="text-slate-500">Пока нет сохранённых анализов</p>
            </div>
          ) : (
            analyses.map(analysis => (
              <div
                key={analysis.id}
                onClick={() => loadAnalysis(analysis.id)}
                className="bg-white p-4 rounded-lg border border-slate-200 hover:border-blue-300 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-slate-800">{analysis.name || analysis.business_name}</h3>
                    <p className="text-sm text-slate-500">
                      {formatDate(analysis.created_at)}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded ${
                    analysis.status === 'Завершён' 
                      ? 'bg-green-100 text-green-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}>
                    {analysis.status || 'Завершён'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
