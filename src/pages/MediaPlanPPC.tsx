import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';

interface Niche {
  key: string;
  name: string;
  benchmarks: any;
}

interface Channel {
  key: string;
  name: string;
}

interface Scenario {
  cpc: number;
  ctr: number;
  cr_site: number;
  cr_sale: number;
  impressions: number;
  clicks: number;
  leads: number;
  sales: number;
  revenue: number;
  profit: number;
  roi: number;
  cpl: number;
  cpa: number;
}

interface Mediaplan {
  id: string;
  name: string;
  channel: string;
  channel_key: string;
  niche: string;
  niche_key: string;
  budget: number;
  avg_check: number;
  period: string;
  scenarios: {
    optimistic: Scenario;
    realistic: Scenario;
    pessimistic: Scenario;
  };
  created_at: string;
}

const API_URL = 'https://api.avacloude.com';

export default function MediaplanPPC() {
  const [activeTab, setActiveTab] = useState<'calculate' | 'saved'>('calculate');
  
  // Справочники
  const [niches, setNiches] = useState<Niche[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  
  // Форма
  const [name, setName] = useState('');
  const [selectedChannel, setSelectedChannel] = useState('yandex');
  const [selectedNiche, setSelectedNiche] = useState('fitness');
  const [budget, setBudget] = useState(50000);
  const [avgCheck, setAvgCheck] = useState(5000);
  const [useCustom, setUseCustom] = useState(false);
  const [customCpc, setCustomCpc] = useState<number | null>(null);
  const [customCtr, setCustomCtr] = useState<number | null>(null);
  const [customCrSite, setCustomCrSite] = useState<number | null>(null);
  const [customCrSale, setCustomCrSale] = useState<number | null>(null);
  
  // Результат
  const [result, setResult] = useState<any>(null);
  const [calculating, setCalculating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Сохранённые планы
  const [savedPlans, setSavedPlans] = useState<Mediaplan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Mediaplan | null>(null);

  useEffect(() => {
    fetchNiches();
    fetchChannels();
    fetchSavedPlans();
  }, []);

  const fetchNiches = async () => {
    try {
      const response = await fetch(`${API_URL}/api/mediaplan/niches`);
      const data = await response.json();
      setNiches(data);
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const fetchChannels = async () => {
    try {
      const response = await fetch(`${API_URL}/api/mediaplan/channels`);
      const data = await response.json();
      setChannels(data);
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const fetchSavedPlans = async () => {
    try {
      const response = await fetch(`${API_URL}/api/mediaplan/list`);
      const data = await response.json();
      setSavedPlans(data);
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const handleCalculate = async () => {
    setCalculating(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(`${API_URL}/api/mediaplan/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name || `Медиаплан ${new Date().toLocaleDateString()}`,
          channel: selectedChannel,
          niche: selectedNiche,
          budget,
          avg_check: avgCheck,
          period: 'месяц',
          custom_cpc: useCustom ? customCpc : null,
          custom_ctr: useCustom ? customCtr : null,
          custom_cr_site: useCustom ? customCrSite : null,
          custom_cr_sale: useCustom ? customCrSale : null,
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setResult(data);
      } else {
        setError(data.error || 'Ошибка расчёта');
      }
    } catch (err) {
      setError('Ошибка соединения');
    } finally {
      setCalculating(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/api/mediaplan/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name || `Медиаплан ${new Date().toLocaleDateString()}`,
          channel: selectedChannel,
          niche: selectedNiche,
          budget,
          avg_check: avgCheck,
          period: 'месяц',
          custom_cpc: useCustom ? customCpc : null,
          custom_ctr: useCustom ? customCtr : null,
          custom_cr_site: useCustom ? customCrSite : null,
          custom_cr_sale: useCustom ? customCrSale : null,
        })
      });

      const data = await response.json();
      
      if (data.success) {
        fetchSavedPlans();
        window.alert('Медиаплан сохранён!');
      } else {
        window.alert('Ошибка сохранения: ' + data.error);
      }
    } catch (err) {
      window.alert('Ошибка соединения');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Удалить медиаплан?')) return;
    
    try {
      await fetch(`${API_URL}/api/mediaplan/${id}`, { method: 'DELETE' });
      setSavedPlans(prev => prev.filter(p => p.id !== id));
      if (selectedPlan?.id === id) setSelectedPlan(null);
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const handleExportExcel = (scenarios: any, input: any) => {
    const wb = XLSX.utils.book_new();
    
    // Лист с входными данными
    const inputData = [
      ['Параметр', 'Значение'],
      ['Название', input.name],
      ['Канал', input.channel],
      ['Ниша', input.niche],
      ['Бюджет', input.budget],
      ['Средний чек', input.avg_check],
      ['Период', input.period],
    ];
    const wsInput = XLSX.utils.aoa_to_sheet(inputData);
    XLSX.utils.book_append_sheet(wb, wsInput, 'Параметры');
    
    // Лист со сценариями
    const scenarioData = [
      ['Метрика', '🟢 Оптимистичный', '🟡 Реалистичный', '🔴 Пессимистичный'],
      ['CPC (₽)', scenarios.optimistic.cpc, scenarios.realistic.cpc, scenarios.pessimistic.cpc],
      ['CTR (%)', scenarios.optimistic.ctr, scenarios.realistic.ctr, scenarios.pessimistic.ctr],
      ['Показы', scenarios.optimistic.impressions, scenarios.realistic.impressions, scenarios.pessimistic.impressions],
      ['Клики', scenarios.optimistic.clicks, scenarios.realistic.clicks, scenarios.pessimistic.clicks],
      ['CR сайта (%)', scenarios.optimistic.cr_site, scenarios.realistic.cr_site, scenarios.pessimistic.cr_site],
      ['Лиды', scenarios.optimistic.leads, scenarios.realistic.leads, scenarios.pessimistic.leads],
      ['CPL (₽)', scenarios.optimistic.cpl, scenarios.realistic.cpl, scenarios.pessimistic.cpl],
      ['CR продаж (%)', scenarios.optimistic.cr_sale, scenarios.realistic.cr_sale, scenarios.pessimistic.cr_sale],
      ['Продажи', scenarios.optimistic.sales, scenarios.realistic.sales, scenarios.pessimistic.sales],
      ['CPA (₽)', scenarios.optimistic.cpa, scenarios.realistic.cpa, scenarios.pessimistic.cpa],
      ['Выручка (₽)', scenarios.optimistic.revenue, scenarios.realistic.revenue, scenarios.pessimistic.revenue],
      ['Прибыль (₽)', scenarios.optimistic.profit, scenarios.realistic.profit, scenarios.pessimistic.profit],
      ['ROI (%)', scenarios.optimistic.roi, scenarios.realistic.roi, scenarios.pessimistic.roi],
    ];
    const wsScenarios = XLSX.utils.aoa_to_sheet(scenarioData);
    wsScenarios['!cols'] = [{ wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsScenarios, 'Сценарии');
    
    XLSX.writeFile(wb, `Медиаплан_${input.channel}_${new Date().toLocaleDateString()}.xlsx`);
  };

  const currentNiche = niches.find(n => n.key === selectedNiche);
  const currentChannel = channels.find(c => c.key === selectedChannel);

  const formatNumber = (num: number) => num?.toLocaleString('ru-RU') || '0';
  const formatCurrency = (num: number) => `${formatNumber(num)} ₽`;

  const renderScenarioCard = (scenario: Scenario, type: 'optimistic' | 'realistic' | 'pessimistic') => {
    const config = {
      optimistic: { emoji: '🟢', title: 'Оптимистичный', bg: 'bg-green-50', border: 'border-green-200' },
      realistic: { emoji: '🟡', title: 'Реалистичный', bg: 'bg-yellow-50', border: 'border-yellow-200' },
      pessimistic: { emoji: '🔴', title: 'Пессимистичный', bg: 'bg-red-50', border: 'border-red-200' },
    }[type];

    return (
      <div className={`${config.bg} border ${config.border} rounded-xl p-4`}>
        <div className="text-center mb-3">
          <span className="text-2xl">{config.emoji}</span>
          <div className="font-medium text-slate-800">{config.title}</div>
        </div>
        
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">CPC:</span>
            <span className="font-medium">{formatCurrency(scenario.cpc)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">CTR:</span>
            <span className="font-medium">{scenario.ctr}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Показы:</span>
            <span className="font-medium">{formatNumber(scenario.impressions)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Клики:</span>
            <span className="font-medium">{formatNumber(scenario.clicks)}</span>
          </div>
          
          <div className="border-t border-slate-200 my-2 pt-2">
            <div className="flex justify-between">
              <span className="text-slate-500">CR сайта:</span>
              <span className="font-medium">{scenario.cr_site}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Лиды:</span>
              <span className="font-medium">{scenario.leads}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">CPL:</span>
              <span className="font-medium">{formatCurrency(scenario.cpl)}</span>
            </div>
          </div>
          
          <div className="border-t border-slate-200 my-2 pt-2">
            <div className="flex justify-between">
              <span className="text-slate-500">CR продаж:</span>
              <span className="font-medium">{scenario.cr_sale}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Продажи:</span>
              <span className="font-medium">{scenario.sales}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">CPA:</span>
              <span className="font-medium">{formatCurrency(scenario.cpa)}</span>
            </div>
          </div>
          
          <div className="border-t border-slate-200 my-2 pt-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Выручка:</span>
              <span className="font-medium">{formatCurrency(scenario.revenue)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Прибыль:</span>
              <span className={`font-medium ${scenario.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(scenario.profit)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">ROI:</span>
              <span className={`font-bold ${scenario.roi >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {scenario.roi}%
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">📊 Медиапланирование PPC</h1>
            <p className="text-slate-500">Расчёт бюджета и прогноз результатов</p>
          </div>
          
          <div className="flex bg-white rounded-lg border border-slate-200 p-1">
            <button
              onClick={() => setActiveTab('calculate')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'calculate' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              🧮 Расчёт
            </button>
            <button
              onClick={() => { setActiveTab('saved'); fetchSavedPlans(); }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'saved' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              📋 Сохранённые ({savedPlans.length})
            </button>
          </div>
        </div>

        {/* Вкладка Расчёт */}
        {activeTab === 'calculate' && (
          <div className="grid grid-cols-12 gap-6">
            {/* Форма */}
            <div className="col-span-4 space-y-4">
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">НАЗВАНИЕ</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Медиаплан декабрь 2024"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">КАНАЛ</label>
                <div className="grid grid-cols-2 gap-2">
                  {channels.map(ch => (
                    <button
                      key={ch.key}
                      onClick={() => setSelectedChannel(ch.key)}
                      className={`px-3 py-3 rounded-lg border text-sm transition-colors ${
                        selectedChannel === ch.key
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {ch.key === 'yandex' ? '🔍' : '💙'} {ch.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">НИША</label>
                <select
                  value={selectedNiche}
                  onChange={(e) => setSelectedNiche(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {niches.map(n => (
                    <option key={n.key} value={n.key}>{n.name}</option>
                  ))}
                </select>
                
                {currentNiche && (
                  <div className="mt-3 p-3 bg-slate-50 rounded-lg text-xs">
                    <div className="font-medium text-slate-600 mb-1">Бенчмарки {currentChannel?.name}:</div>
                    <div className="text-slate-500">
                      CPC: {currentNiche.benchmarks[selectedChannel]?.cpc_min}–{currentNiche.benchmarks[selectedChannel]?.cpc_max} ₽ | 
                      CTR: {currentNiche.benchmarks[selectedChannel]?.ctr_min}–{currentNiche.benchmarks[selectedChannel]?.ctr_max}%
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-3">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-2">БЮДЖЕТ (₽/мес)</label>
                  <input
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-2">СРЕДНИЙ ЧЕК (₽)</label>
                  <input
                    type="number"
                    value={avgCheck}
                    onChange={(e) => setAvgCheck(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              {/* Кастомные параметры */}
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCustom}
                    onChange={(e) => setUseCustom(e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-sm text-slate-700">Свои параметры</span>
                </label>
                
                {useCustom && (
                  <div className="mt-3 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-slate-500">CPC (₽)</label>
                        <input
                          type="number"
                          value={customCpc || ''}
                          onChange={(e) => setCustomCpc(e.target.value ? Number(e.target.value) : null)}
                          placeholder="Авто"
                          className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500">CTR (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={customCtr || ''}
                          onChange={(e) => setCustomCtr(e.target.value ? Number(e.target.value) : null)}
                          placeholder="Авто"
                          className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-slate-500">CR сайт (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={customCrSite || ''}
                          onChange={(e) => setCustomCrSite(e.target.value ? Number(e.target.value) : null)}
                          placeholder="Авто"
                          className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500">CR продажи (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={customCrSale || ''}
                          onChange={(e) => setCustomCrSale(e.target.value ? Number(e.target.value) : null)}
                          placeholder="Авто"
                          className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleCalculate}
                disabled={calculating}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {calculating ? '⏳ Расчёт...' : '🧮 Рассчитать'}
              </button>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}
            </div>

            {/* Результат */}
            <div className="col-span-8">
              {calculating ? (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4 animate-pulse">📊</div>
                  <p className="text-slate-600">Рассчитываем...</p>
                </div>
              ) : result ? (
                <div className="space-y-4">
                  {/* Шапка */}
                  <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center justify-between">
                    <div>
                      <h2 className="font-medium text-slate-800">{result.input.name}</h2>
                      <div className="flex gap-2 mt-1">
                        <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded">{result.input.channel}</span>
                        <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">{result.input.niche}</span>
                        <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded">
                          {formatCurrency(result.input.budget)}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleExportExcel(result.scenarios, result.input)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700"
                      >
                        📥 Excel
                      </button>
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
                      >
                        {saving ? '⏳' : '💾'} Сохранить
                      </button>
                    </div>
                  </div>

                  {/* Три сценария */}
                  <div className="grid grid-cols-3 gap-4">
                    {renderScenarioCard(result.scenarios.optimistic, 'optimistic')}
                    {renderScenarioCard(result.scenarios.realistic, 'realistic')}
                    {renderScenarioCard(result.scenarios.pessimistic, 'pessimistic')}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">📊</div>
                  <p className="text-slate-500">Заполните параметры и нажмите "Рассчитать"</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Вкладка Сохранённые */}
        {activeTab === 'saved' && (
          <div className="grid grid-cols-12 gap-6">
            <div className={selectedPlan ? 'col-span-4' : 'col-span-12'}>
              {savedPlans.length === 0 ? (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">📭</div>
                  <p className="text-slate-500">Нет сохранённых медиапланов</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
                  {savedPlans.map(plan => (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlan(plan)}
                      className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                        selectedPlan?.id === plan.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="font-medium text-slate-800">{plan.name}</div>
                      <div className="flex gap-2 mt-1">
                        <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">{plan.channel}</span>
                        <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded">{plan.niche}</span>
                      </div>
                      <div className="text-sm text-slate-500 mt-1">{formatCurrency(plan.budget)}</div>
                      <div className="text-xs text-slate-400 mt-1">
                        {new Date(plan.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedPlan && (
              <div className="col-span-8 space-y-4">
                <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="font-medium text-slate-800">{selectedPlan.name}</h2>
                    <div className="flex gap-2 mt-1">
                      <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded">{selectedPlan.channel}</span>
                      <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">{selectedPlan.niche}</span>
                      <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded">
                        {formatCurrency(selectedPlan.budget)}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleExportExcel(selectedPlan.scenarios, selectedPlan)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700"
                    >
                      📥 Excel
                    </button>
                    <button
                      onClick={() => handleDelete(selectedPlan.id)}
                      className="px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm hover:bg-red-100"
                    >
                      🗑️ Удалить
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {renderScenarioCard(selectedPlan.scenarios.optimistic, 'optimistic')}
                  {renderScenarioCard(selectedPlan.scenarios.realistic, 'realistic')}
                  {renderScenarioCard(selectedPlan.scenarios.pessimistic, 'pessimistic')}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
