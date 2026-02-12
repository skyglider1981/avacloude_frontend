import { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';
import { Chart, registerables } from 'chart.js';
import { FunnelController, TrapezoidElement } from 'chartjs-chart-funnel';

// Регистрируем Chart.js компоненты
Chart.register(...registerables, FunnelController, TrapezoidElement);

interface FunnelStage {
  id: string;
  name: string;
  subtitle: string;
  channels: string[];
  actions: string;
  metrics: string[];
  content_types: string[];
  color: string;
}

interface Funnel {
  id?: string;
  name: string;
  framework: string;
  stages: FunnelStage[];
}

interface Business {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
}

const FRAMEWORK_INFO: Record<string, { name: string; icon: string; desc: string }> = {
  race: { name: 'RACE', icon: '🏃', desc: 'Reach → Act → Convert → Engage' },
  aarrr: { name: 'AARRR', icon: '🏴‍☠️', desc: 'Acquisition → Activation → Retention → Revenue → Referral' },
  aida: { name: 'AIDA', icon: '🎯', desc: 'Attention → Interest → Desire → Action' },
};

export default function FunnelBuilder() {
  const [tab, setTab] = useState<'visual' | 'detail'>('visual');
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedFramework, setSelectedFramework] = useState('race');
  
  const [funnel, setFunnel] = useState<Funnel | null>(null);
  const [savedFunnels, setSavedFunnels] = useState<Funnel[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Редактирование этапа
  const [editingStage, setEditingStage] = useState<FunnelStage | null>(null);

  useEffect(() => {
    fetchBusinesses();
    fetchSavedFunnels();
  }, []);

  useEffect(() => {
    if (selectedBusinessId) fetchProducts();
  }, [selectedBusinessId]);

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
    } catch (err) { console.error(err); }
  };

  const fetchSavedFunnels = async () => {
    try {
      const data = await api.get('/api/funnels/list');
      setSavedFunnels(data);
    } catch (err) { console.error(err); }
  };

  const handleGenerate = async () => {
    if (!selectedBusinessId) {
      alert('Выберите бизнес');
      return;
    }

    setGenerating(true);
    try {
      const data = await api.post('/api/funnels/generate', {
        business_id: selectedBusinessId,
        product_id: selectedProductId || null,
        framework: selectedFramework
      });
      
      if (data.success) {
        setFunnel(data.funnel);
      } else {
        alert('Ошибка: ' + data.error);
      }
    } catch (err) {
      alert('Ошибка генерации');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!funnel || !selectedBusinessId) return;

    setSaving(true);
    try {
      const data = await api.post('/api/funnels/save', {
        business_id: selectedBusinessId,
        product_id: selectedProductId || null,
        name: funnel.name,
        framework: funnel.framework,
        stages: funnel.stages
      });
      
      if (data.success) {
        alert('✅ Воронка сохранена!');
        fetchSavedFunnels();
      }
    } catch (err) {
      alert('Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadFunnel = (f: Funnel) => {
    setFunnel(f);
    setSelectedFramework(f.framework);
  };

  const handleDeleteFunnel = async (id: string) => {
    if (!window.confirm('Удалить воронку?')) return;
    try {
      await api.delete(`/api/funnels/${id}`);
      fetchSavedFunnels();
      if (funnel?.id === id) setFunnel(null);
    } catch (err) { alert('Ошибка'); }
  };

  const updateStage = (stageId: string, updates: Partial<FunnelStage>) => {
    if (!funnel) return;
    setFunnel({
      ...funnel,
      stages: funnel.stages.map(s => s.id === stageId ? { ...s, ...updates } : s)
    });
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">📊 Маркетинговые воронки</h1>
          <p className="text-sm text-slate-500">Визуализация и планирование воронок продаж</p>
        </div>
        
        {/* Табы */}
        <div className="flex bg-white rounded-lg border border-slate-200 p-1">
          <button
            onClick={() => setTab('visual')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === 'visual' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            🎨 Визуализация
          </button>
          <button
            onClick={() => setTab('detail')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === 'detail' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            📋 Детальный вид
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-6">
        {/* Левая панель — настройки */}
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

          {/* Выбор фреймворка */}
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <label className="text-xs text-slate-500 block mb-2">Фреймворк воронки</label>
            <div className="space-y-2">
              {Object.entries(FRAMEWORK_INFO).map(([key, info]) => (
                <button
                  key={key}
                  onClick={() => setSelectedFramework(key)}
                  className={`w-full p-3 rounded-lg text-left transition-all ${
                    selectedFramework === key
                      ? 'bg-blue-50 border-2 border-blue-500'
                      : 'bg-slate-50 border-2 border-transparent hover:border-slate-200'
                  }`}
                >
                  <div className="font-medium text-sm">
                    {info.icon} {info.name}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{info.desc}</div>
                </button>
              ))}
            </div>

            <button
              onClick={handleGenerate}
              disabled={generating || !selectedBusinessId}
              className="w-full mt-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {generating ? '⚡ Генерируем...' : '🚀 Сгенерировать воронку'}
            </button>
          </div>

          {/* Сохранённые воронки */}
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <label className="text-xs text-slate-500 block mb-2">Сохранённые воронки</label>
            {savedFunnels.length === 0 ? (
              <p className="text-sm text-slate-400">Нет сохранённых</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {savedFunnels.map(f => (
                  <div key={f.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                    <button
                      onClick={() => handleLoadFunnel(f)}
                      className="text-sm text-slate-700 hover:text-blue-600 truncate flex-1 text-left"
                    >
                      {FRAMEWORK_INFO[f.framework]?.icon} {f.name}
                    </button>
                    <button
                      onClick={() => handleDeleteFunnel(f.id!)}
                      className="text-red-500 hover:text-red-700 ml-2"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Основная область */}
        <div className="col-span-3">
          {!funnel ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <div className="text-6xl mb-4">📊</div>
              <p className="text-slate-500 mb-2">Выберите фреймворк и нажмите "Сгенерировать"</p>
              <p className="text-sm text-slate-400">AI адаптирует воронку под ваш бизнес</p>
            </div>
          ) : tab === 'visual' ? (
            <VisualFunnel funnel={funnel} onSave={handleSave} saving={saving} />
          ) : (
            <DetailFunnel 
              funnel={funnel} 
              onUpdateStage={updateStage}
              editingStage={editingStage}
              setEditingStage={setEditingStage}
              onSave={handleSave}
              saving={saving}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// ВИЗУАЛЬНАЯ ВОРОНКА
// ==========================================

function VisualFunnel({ funnel, onSave, saving }: { funnel: Funnel; onSave: () => void; saving: boolean }) {
  const stages = funnel.stages;
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<Chart | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    // Уничтожаем старый график
    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    // Создаем воронку
    const ctx = chartRef.current.getContext('2d');
    if (!ctx) return;

    chartInstance.current = new Chart(ctx, {
      type: 'funnel',
      data: {
        labels: stages.map(s => s.name),
        datasets: [{
          data: stages.map((_, i) => 100 - (i * 15)), // Уменьшающиеся значения
          backgroundColor: [
            'rgba(37, 99, 235, 0.9)',   // Темно-синий
            'rgba(59, 130, 246, 0.85)',  // Синий
            'rgba(96, 165, 250, 0.8)',   // Голубой
            'rgba(147, 197, 253, 0.75)', // Светло-голубой
            'rgba(191, 219, 254, 0.7)',  // Очень светлый
          ],
          borderColor: 'rgba(30, 58, 138, 0.5)',
          borderWidth: 2,
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const stage = stages[context.dataIndex];
                return stage.subtitle;
              }
            }
          }
        },
        scales: {
          x: {
            display: false
          },
          y: {
            display: true,
            ticks: {
              font: {
                size: 14,
                weight: 'bold'
              },
              color: '#1e293b'
            }
          }
        }
      }
    });

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [stages]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      {/* Заголовок */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800">{funnel.name}</h2>
          <p className="text-sm text-slate-500">{FRAMEWORK_INFO[funnel.framework]?.desc}</p>
        </div>
        <button
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? '💾 Сохраняем...' : '💾 Сохранить'}
        </button>
      </div>

      {/* Сетка: Воронка СЛЕВА + Описания СПРАВА */}
      <div className="grid grid-cols-2 gap-8 items-start">
        
        {/* ЛЕВАЯ ЧАСТЬ - Chart.js ВОРОНКА */}
        <div className="flex flex-col items-center">
          {/* Иконки соцсетей */}
          <div className="flex gap-3 mb-6">
            {['📺', '📷', '👥', '🐦'].map((icon, i) => (
              <div key={i} className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center text-xl">
                {icon}
              </div>
            ))}
          </div>

          {/* Canvas для Chart.js */}
          <div className="w-full" style={{ height: '400px' }}>
            <canvas ref={chartRef}></canvas>
          </div>

          {/* Re-Automate */}
          <div className="mt-4 flex items-center gap-2 text-slate-500 text-sm">
            <span className="text-lg">↩️</span>
            <span>Re-Automate</span>
          </div>
        </div>

        {/* ПРАВАЯ ЧАСТЬ - ОПИСАНИЯ */}
        <div className="space-y-4">
          {stages.map((stage, index) => (
            <div 
              key={stage.id}
              className="bg-gradient-to-r from-blue-50 to-white border border-blue-100 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800 mb-1">{stage.name}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{stage.actions}</p>
                  
                  {/* Метрики */}
                  {stage.metrics && stage.metrics.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-blue-100">
                      <div className="text-xs font-medium text-slate-500 mb-2">Ключевые метрики:</div>
                      <div className="space-y-1">
                        {stage.metrics.slice(0, 3).map((metric, i) => (
                          <div key={i} className="text-xs text-slate-600 flex items-center gap-2">
                            <span className="text-blue-500">•</span>
                            {metric}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

// ==========================================
// ДЕТАЛЬНЫЙ ВИД (MIRO-STYLE)
// ==========================================

function DetailFunnel({ 
  funnel, 
  onUpdateStage, 
  editingStage, 
  setEditingStage,
  onSave,
  saving
}: { 
  funnel: Funnel; 
  onUpdateStage: (id: string, updates: Partial<FunnelStage>) => void;
  editingStage: FunnelStage | null;
  setEditingStage: (stage: FunnelStage | null) => void;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      {/* Заголовок */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800">{funnel.name}</h2>
          <p className="text-sm text-slate-500">Кликните на карточку для редактирования</p>
        </div>
        <button
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? '💾 Сохраняем...' : '💾 Сохранить'}
        </button>
      </div>

      {/* Карточки этапов */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {funnel.stages.map((stage, index) => (
          <div key={stage.id} className="flex items-center">
            {/* Карточка */}
            <div
              onClick={() => setEditingStage(stage)}
              className="w-72 bg-white rounded-xl border-2 border-slate-200 hover:border-blue-400 overflow-hidden cursor-pointer hover:shadow-lg transition-all flex-shrink-0"
            >
              {/* Заголовок */}
              <div className="p-4 bg-slate-50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold px-2 py-1 rounded bg-blue-600 text-white">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs text-slate-500">✏️ Редактировать</span>
                </div>
                <h3 className="font-bold text-lg mt-2 text-slate-800">{stage.name}</h3>
                <p className="text-sm text-slate-600">{stage.subtitle}</p>
              </div>

              {/* Содержимое */}
              <div className="p-4 space-y-3">
                {/* Каналы */}
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1">📢 Каналы</div>
                  <div className="flex flex-wrap gap-1">
                    {stage.channels.slice(0, 4).map((ch, i) => (
                      <span key={i} className="text-xs px-2 py-1 bg-slate-100 rounded">{ch}</span>
                    ))}
                    {stage.channels.length > 4 && (
                      <span className="text-xs px-2 py-1 bg-slate-100 rounded">+{stage.channels.length - 4}</span>
                    )}
                  </div>
                </div>

                {/* Действия */}
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1">⚡ Действия</div>
                  <p className="text-sm text-slate-700 line-clamp-2">{stage.actions}</p>
                </div>

                {/* Метрики */}
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1">📊 Метрики</div>
                  <div className="flex flex-wrap gap-1">
                    {stage.metrics.slice(0, 3).map((m, i) => (
                      <span key={i} className="text-xs px-2 py-1 bg-green-50 text-green-700 rounded">{m}</span>
                    ))}
                  </div>
                </div>

                {/* Контент */}
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1">📝 Контент</div>
                  <div className="flex flex-wrap gap-1">
                    {stage.content_types.slice(0, 3).map((c, i) => (
                      <span key={i} className="text-xs px-2 py-1 bg-purple-50 text-purple-700 rounded">{c}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Стрелка между карточками */}
            {index < funnel.stages.length - 1 && (
              <div className="px-2 text-2xl text-slate-300">→</div>
            )}
          </div>
        ))}
      </div>

      {/* Модалка редактирования */}
      {editingStage && (
        <StageEditor
          stage={editingStage}
          onSave={(updates) => {
            onUpdateStage(editingStage.id, updates);
            setEditingStage(null);
          }}
          onClose={() => setEditingStage(null)}
        />
      )}
    </div>
  );
}

// ==========================================
// РЕДАКТОР ЭТАПА
// ==========================================

function StageEditor({ 
  stage, 
  onSave, 
  onClose 
}: { 
  stage: FunnelStage; 
  onSave: (updates: Partial<FunnelStage>) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(stage.name);
  const [subtitle, setSubtitle] = useState(stage.subtitle);
  const [channels, setChannels] = useState(stage.channels.join(', '));
  const [actions, setActions] = useState(stage.actions);
  const [metrics, setMetrics] = useState(stage.metrics.join(', '));
  const [contentTypes, setContentTypes] = useState(stage.content_types.join(', '));

  const handleSave = () => {
    onSave({
      name,
      subtitle,
      channels: channels.split(',').map(s => s.trim()).filter(Boolean),
      actions,
      metrics: metrics.split(',').map(s => s.trim()).filter(Boolean),
      content_types: contentTypes.split(',').map(s => s.trim()).filter(Boolean),
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between" style={{ backgroundColor: `${stage.color}15` }}>
          <h2 className="text-lg font-bold" style={{ color: stage.color }}>
            ✏️ Редактирование: {stage.name}
          </h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-700 text-xl">✕</button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto max-h-[60vh]">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-slate-600 block mb-1">Название этапа</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="text-sm text-slate-600 block mb-1">Подзаголовок</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="text-sm text-slate-600 block mb-1">📢 Каналы (через запятую)</label>
            <input
              type="text"
              value={channels}
              onChange={(e) => setChannels(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              placeholder="SEO, PPC, Соцсети, Email..."
            />
          </div>

          <div>
            <label className="text-sm text-slate-600 block mb-1">⚡ Действия</label>
            <textarea
              value={actions}
              onChange={(e) => setActions(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              placeholder="Что конкретно делаем на этом этапе..."
            />
          </div>

          <div>
            <label className="text-sm text-slate-600 block mb-1">📊 Метрики (через запятую)</label>
            <input
              type="text"
              value={metrics}
              onChange={(e) => setMetrics(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              placeholder="CTR, CR, CAC, LTV..."
            />
          </div>

          <div>
            <label className="text-sm text-slate-600 block mb-1">📝 Типы контента (через запятую)</label>
            <input
              type="text"
              value={contentTypes}
              onChange={(e) => setContentTypes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              placeholder="Статьи, Видео, Кейсы, Email..."
            />
          </div>
        </div>

        <div className="p-4 border-t flex gap-2">
          <button
            onClick={handleSave}
            className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
          >
            💾 Сохранить изменения
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-2 bg-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-300"
          >
            Отмена
          </button>
        </div>
      </div>
    </div>
  );
}
