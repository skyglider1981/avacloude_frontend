import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface Business {
  id: string;
  name: string;
}

interface Product {
  id: string;
  business_id: string;
  name: string;
  is_main: boolean;
}

interface ProductMapData {
  id: string;
  product_id: string;
  product_name?: string;
  business_id?: string;
  // Эксплицитная
  how_helps_goal: string;
  composition: string;
  appearance: string;
  how_to_use: string;
  tech_specs: string;
  hidden_features: string;
  use_cases: string;
  certificates: string;
  vs_competitors: string;
  additional_options: string;
  limitations: string;
  // Имплицитная
  emotions_before: string;
  emotions_after: string;
  sensory_form: string;
  sensory_size: string;
  sensory_smell: string;
  sensory_sound: string;
  sensory_taste: string;
  sensory_color: string;
  sensory_temperature: string;
  // Квадрат Декарта
  if_buy_happen: string;
  if_not_buy_happen: string;
  if_buy_avoid: string;
  if_not_buy_not_avoid: string;
}

interface MindMapNode {
  id: string;
  label: string;
  children?: MindMapNode[];
  color?: string;
}

export default function ProductMap() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [productMap, setProductMap] = useState<ProductMapData | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'cards' | 'mindmap' | 'saved'>('cards');
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState<Partial<ProductMapData>>({});
  const [zoom, setZoom] = useState(1);
  const [savedMaps, setSavedMaps] = useState<ProductMapData[]>([]);

  useEffect(() => { 
    fetchBusinesses();
    fetchSavedMaps();
  }, []);

  useEffect(() => {
    if (selectedBusinessId) {
      fetchProducts();
    } else {
      setProducts([]); setSelectedProductId(''); setProductMap(null);
    }
  }, [selectedBusinessId]);

  useEffect(() => {
    if (selectedProductId) {
      fetchProductMap();
    } else {
      setProductMap(null);
    }
  }, [selectedProductId]);

  const fetchBusinesses = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      setBusinesses(data);
      if (data.length > 0) setSelectedBusinessId(data[0].id);
    } catch (err) { console.error('Error:', err); }
  };

  const fetchProducts = async () => {
    try {
      const data = await api.get(`/api/products/by-business/${selectedBusinessId}`);
      setProducts(data);
      const main = data.find((p: Product) => p.is_main) || data[0];
      setSelectedProductId(main?.id || '');
    } catch (err) { console.error('Error:', err); setProducts([]); }
  };

  const fetchProductMap = async () => {
    setLoading(true);
    try {
      const data = await api.get(`/api/product-map/${selectedProductId}`);
      if (data) {
        setProductMap(data);
        setEditData(data);
      } else {
        setProductMap(null);
      }
    } catch (err) { 
      console.error('Error:', err);
      setProductMap(null);
    }
    finally { setLoading(false); }
  };

  const handleGenerate = async () => {
    if (!selectedProductId) return;
    setGenerating(true);
    try {
      const data = await api.post('/api/product-map/generate', { 
        product_id: selectedProductId 
      });
      if (data.success) {
        await fetchProductMap();
        window.alert('✅ Карта продукта сгенерирована!');
      } else {
        window.alert('Ошибка: ' + (data.detail || data.error || 'Неизвестная ошибка'));
      }
    } catch (err: any) { 
      console.error('Generate error:', err);
      window.alert('Ошибка генерации: ' + (err.message || 'Проверьте подключение к API'));
    }
    finally { setGenerating(false); }
  };

  const handleSave = async () => {
    try {
      const data = await api.post('/api/product-map', { 
        ...editData, 
        product_id: selectedProductId 
      });
      if (data.success) { 
        setEditMode(false); 
        await fetchProductMap();
        window.alert('✅ Сохранено!');
      }
    } catch (err) { 
      console.error('Save error:', err);
      window.alert('Ошибка сохранения'); 
    }
  };

  const fetchSavedMaps = async () => {
    try {
      const data = await api.get('/api/product-map/list');
      setSavedMaps(data || []);
    } catch (err) {
      console.error('Error fetching saved maps:', err);
      setSavedMaps([]);
    }
  };

  const loadSavedMap = (map: ProductMapData) => {
    setProductMap(map);
    setEditData(map);
    setActiveTab('cards');
    // Устанавливаем выбранный продукт
    if (map.product_id) {
      setSelectedProductId(map.product_id);
      // Находим business для этого продукта
      const product = products.find(p => p.id === map.product_id);
      if (product) {
        setSelectedBusinessId(product.business_id);
      }
    }
  };

  const updateField = (field: string, value: string) => {
    setEditData(prev => ({ ...prev, [field]: value }));
  };

  const getMindMapData = (): MindMapNode => {
    const selectedProduct = products.find(p => p.id === selectedProductId);
    if (!productMap) return { id: 'root', label: selectedProduct?.name || 'Продукт' };
    
    return {
      id: 'root',
      label: selectedProduct?.name || 'Продукт',
      children: [
        {
          id: 'explicit', label: 'Эксплицитная ценность', color: '#3B82F6',
          children: [
            { id: 'e1', label: `Цель: ${productMap.how_helps_goal?.slice(0, 50) || '...'}...` },
            { id: 'e2', label: `Состав: ${productMap.composition?.slice(0, 50) || '...'}...` },
            { id: 'e3', label: `Вид: ${productMap.appearance?.slice(0, 50) || '...'}...` },
            { id: 'e4', label: `Применение: ${productMap.how_to_use?.slice(0, 50) || '...'}...` },
            { id: 'e5', label: `Тех.хар: ${productMap.tech_specs?.slice(0, 50) || '...'}...` },
            { id: 'e6', label: `Скрытое: ${productMap.hidden_features?.slice(0, 50) || '...'}...` },
            { id: 'e7', label: `Примеры: ${productMap.use_cases?.slice(0, 50) || '...'}...` },
            { id: 'e8', label: `Серт.: ${productMap.certificates?.slice(0, 50) || '...'}...` },
            { id: 'e9', label: `VS конк.: ${productMap.vs_competitors?.slice(0, 50) || '...'}...` },
            { id: 'e10', label: `Опции: ${productMap.additional_options?.slice(0, 50) || '...'}...` },
            { id: 'e11', label: `Огранич.: ${productMap.limitations?.slice(0, 50) || '...'}...` },
          ]
        },
        {
          id: 'implicit', label: 'Имплицитная ценность', color: '#8B5CF6',
          children: [
            { id: 'emotions', label: 'Эмоции', children: [
              { id: 'em1', label: `До: ${productMap.emotions_before?.slice(0, 40) || '...'}...` },
              { id: 'em2', label: `После: ${productMap.emotions_after?.slice(0, 40) || '...'}...` },
            ]},
            { id: 'sensory', label: 'Ощущения', children: [
              { id: 's1', label: `Форма: ${productMap.sensory_form || 'Н/П'}` },
              { id: 's2', label: `Размер: ${productMap.sensory_size || 'Н/П'}` },
              { id: 's3', label: `Запах: ${productMap.sensory_smell || 'Н/П'}` },
              { id: 's4', label: `Звук: ${productMap.sensory_sound || 'Н/П'}` },
              { id: 's5', label: `Вкус: ${productMap.sensory_taste || 'Н/П'}` },
              { id: 's6', label: `Цвет: ${productMap.sensory_color || 'Н/П'}` },
              { id: 's7', label: `t°: ${productMap.sensory_temperature || 'Н/П'}` },
            ]},
            { id: 'reasons', label: 'Причины покупки', children: [
              { id: 'r1', label: `Купят: ${productMap.if_buy_happen?.slice(0, 40) || '...'}...` },
              { id: 'r2', label: `НЕ купят: ${productMap.if_not_buy_happen?.slice(0, 40) || '...'}...` },
              { id: 'r3', label: `Избегут: ${productMap.if_buy_avoid?.slice(0, 40) || '...'}...` },
              { id: 'r4', label: `НЕ избегут: ${productMap.if_not_buy_not_avoid?.slice(0, 40) || '...'}...` },
            ]}
          ]
        }
      ]
    };
  };

  const renderMindMapNode = (node: MindMapNode, level: number = 0) => {
    const colors = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444'];
    const bgColor = node.color || colors[level % colors.length];
    return (
      <div key={node.id} className={`${level > 0 ? 'ml-6 mt-2' : ''}`}>
        <div className={`inline-block px-3 py-1.5 rounded-lg text-sm font-medium ${level === 0 ? 'bg-slate-800 text-white text-lg px-4 py-2' : level === 1 ? 'text-white' : 'bg-slate-100 text-slate-700'}`}
          style={level === 1 ? { backgroundColor: bgColor } : {}}>
          {node.label}
        </div>
        {node.children && (
          <div className={`border-l-2 ${level === 0 ? 'border-slate-300' : 'border-slate-200'} ml-4 pl-2`}>
            {node.children.map(child => renderMindMapNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  const selectedProduct = products.find(p => p.id === selectedProductId);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">🗺️ Карта продукта</h1>
            <p className="text-slate-500">Эксплицитная и имплицитная ценность</p>
          </div>
        </div>

        {/* Вкладки: Новая / Сохранённые */}
        <div className="flex gap-2 mb-6">
          <button onClick={() => setActiveTab('cards')}
            className={`px-4 py-2 rounded-lg font-medium ${activeTab === 'cards' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border'}`}>
            📝 Новая карта
          </button>
          <button onClick={() => setActiveTab('saved')}
            className={`px-4 py-2 rounded-lg font-medium ${activeTab === 'saved' ? 'bg-green-600 text-white' : 'bg-white text-slate-600 border'}`}>
            💾 Сохранённые ({savedMaps.length})
          </button>
        </div>

        {activeTab === 'saved' ? (
          /* Сохранённые карты */
          <div className="space-y-3">
            {savedMaps.length === 0 ? (
              <div className="bg-white rounded-xl p-12 border text-center">
                <div className="text-6xl mb-4">📂</div>
                <p className="text-slate-500">Пока нет сохранённых карт</p>
              </div>
            ) : (
              savedMaps.map(map => (
                <div key={map.id} onClick={() => loadSavedMap(map)}
                  className="bg-white p-4 rounded-lg border hover:border-blue-300 cursor-pointer transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-slate-800">{map.product_name || 'Продукт'}</h3>
                      <p className="text-sm text-slate-500">ID: {map.product_id}</p>
                    </div>
                    <button className="px-3 py-1 text-sm bg-blue-50 text-blue-600 rounded">
                      Открыть →
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Основной контент - Новая карта */
          <>

        {/* Фильтры: Бизнес → Продукт */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 mb-6">
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium text-slate-700 block mb-2">Бизнес-профиль</label>
              <select value={selectedBusinessId} onChange={(e) => { setSelectedBusinessId(e.target.value); setSelectedProductId(''); }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                <option value="">— Выберите —</option>
                {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium text-slate-700 block mb-2">Продукт</label>
              <select value={selectedProductId} onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white" disabled={!selectedBusinessId || products.length === 0}>
                <option value="">— Выберите продукт —</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} {p.is_main ? '⭐' : ''}</option>)}
              </select>
            </div>
            <button onClick={handleGenerate} disabled={generating || !selectedProductId}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
              {generating ? '⚙️ Генерирую...' : '🔍 Сгенерировать карту'}
            </button>
          </div>
          {selectedProduct && (
            <div className="mt-3 text-sm text-blue-600">📦 {selectedProduct.name}</div>
          )}
        </div>

        {/* Вкладки */}
        {productMap && (
          <div className="flex gap-2 mb-6">
            <button onClick={() => setActiveTab('cards')}
              className={`px-4 py-2 rounded-lg font-medium ${activeTab === 'cards' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border'}`}>
              📋 Карточки
            </button>
            <button onClick={() => setActiveTab('mindmap')}
              className={`px-4 py-2 rounded-lg font-medium ${activeTab === 'mindmap' ? 'bg-purple-600 text-white' : 'bg-white text-slate-600 border'}`}>
              🧠 Mind Map
            </button>
            <div className="flex-1" />
            {activeTab === 'cards' && (
              <button onClick={() => { if (editMode) handleSave(); else { setEditMode(true); setEditData(productMap); } }}
                className={`px-4 py-2 rounded-lg font-medium ${editMode ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                {editMode ? '💾 Сохранить' : '✏️ Редактировать'}
              </button>
            )}
          </div>
        )}

        {/* Контент */}
        {!selectedBusinessId ? (
          <div className="bg-white rounded-xl p-12 border text-center"><div className="text-6xl mb-4">💼</div><p className="text-slate-500">Выберите бизнес-профиль</p></div>
        ) : !selectedProductId ? (
          <div className="bg-white rounded-xl p-12 border text-center"><div className="text-6xl mb-4">📦</div><p className="text-slate-500">Выберите продукт</p></div>
        ) : loading ? (
          <div className="bg-white rounded-xl p-12 border text-center"><div className="text-4xl animate-pulse">⏳</div></div>
        ) : !productMap ? (
          <div className="bg-white rounded-xl p-12 border text-center">
            <div className="text-6xl mb-4">🗺️</div>
            <h3 className="text-lg font-medium mb-2">Карта не создана</h3>
            <p className="text-slate-500 mb-6">Нажмите "Сгенерировать карту" для продукта "{selectedProduct?.name}"</p>
            <button onClick={handleGenerate} disabled={generating} className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium">
              {generating ? 'Генерирую...' : '🔍 Сгенерировать карту'}
            </button>
          </div>
        ) : activeTab === 'mindmap' ? (
          <div className="bg-white rounded-xl border overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-slate-50 border-b">
              <div className="text-sm text-slate-500">Колёсико мыши для масштабирования</div>
              <div className="flex items-center gap-2">
                <button onClick={() => setZoom(p => Math.max(p - 0.05, 0.2))} className="w-8 h-8 flex items-center justify-center bg-white border rounded-lg">−</button>
                <span className="text-sm font-medium w-12 text-center">{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom(p => Math.min(p + 0.05, 2))} className="w-8 h-8 flex items-center justify-center bg-white border rounded-lg">+</button>
                <button onClick={() => setZoom(1)} className="px-3 py-1 text-sm bg-white border rounded-lg">100%</button>
              </div>
            </div>
            <div className="overflow-auto" style={{ height: 'calc(100vh - 320px)', minHeight: '500px' }}
              onWheel={(e) => { e.preventDefault(); setZoom(p => Math.min(Math.max(p + (e.deltaY > 0 ? -0.03 : 0.03), 0.2), 2)); }}>
              <div className="flex items-start justify-center p-8" style={{ minWidth: '100%', minHeight: '100%' }}>
                <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top center', transition: 'transform 0.15s' }}>
                  {renderMindMapNode(getMindMapData())}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Эксплицитная */}
            <div className="bg-white rounded-xl border overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-4">
                <h2 className="text-lg font-bold">📊 Эксплицитная ценность</h2>
                <p className="text-blue-100 text-sm">Рациональные, измеримые преимущества</p>
              </div>
              <div className="p-6 grid grid-cols-2 gap-4">
                <CardField label="🎯 Как помогает достичь цели" value={editMode ? editData.how_helps_goal : productMap.how_helps_goal} editMode={editMode} onChange={(v) => updateField('how_helps_goal', v)} />
                <CardField label="📦 Из чего состоит" value={editMode ? editData.composition : productMap.composition} editMode={editMode} onChange={(v) => updateField('composition', v)} />
                <CardField label="👁️ Как выглядит" value={editMode ? editData.appearance : productMap.appearance} editMode={editMode} onChange={(v) => updateField('appearance', v)} />
                <CardField label="🔧 Как применяется" value={editMode ? editData.how_to_use : productMap.how_to_use} editMode={editMode} onChange={(v) => updateField('how_to_use', v)} />
                <CardField label="⚙️ Тех. характеристики" value={editMode ? editData.tech_specs : productMap.tech_specs} editMode={editMode} onChange={(v) => updateField('tech_specs', v)} />
                <CardField label="🔮 Скрытые возможности" value={editMode ? editData.hidden_features : productMap.hidden_features} editMode={editMode} onChange={(v) => updateField('hidden_features', v)} />
                <CardField label="💡 Примеры использования" value={editMode ? editData.use_cases : productMap.use_cases} editMode={editMode} onChange={(v) => updateField('use_cases', v)} />
                <CardField label="🏆 Сертификаты, награды" value={editMode ? editData.certificates : productMap.certificates} editMode={editMode} onChange={(v) => updateField('certificates', v)} />
                <CardField label="⚔️ VS Конкуренты" value={editMode ? editData.vs_competitors : productMap.vs_competitors} editMode={editMode} onChange={(v) => updateField('vs_competitors', v)} />
                <CardField label="➕ Доп. опции" value={editMode ? editData.additional_options : productMap.additional_options} editMode={editMode} onChange={(v) => updateField('additional_options', v)} />
                <CardField label="⚠️ Ограничения" value={editMode ? editData.limitations : productMap.limitations} editMode={editMode} onChange={(v) => updateField('limitations', v)} className="col-span-2" />
              </div>
            </div>

            {/* Имплицитная */}
            <div className="bg-white rounded-xl border overflow-hidden">
              <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-6 py-4">
                <h2 className="text-lg font-bold">💜 Имплицитная ценность</h2>
                <p className="text-purple-100 text-sm">Эмоциональные, неявные преимущества</p>
              </div>
              <div className="p-6">
                <h3 className="text-sm font-bold text-slate-700 mb-3">🎭 Эмоции</h3>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-red-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-red-700 mb-2">😰 ДО покупки</h4>
                    {editMode ? <textarea value={editData.emotions_before || ''} onChange={(e) => updateField('emotions_before', e.target.value)} className="w-full p-2 border rounded text-sm" rows={3} />
                      : <p className="text-sm text-red-800">{productMap.emotions_before}</p>}
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-green-700 mb-2">😊 ПОСЛЕ покупки</h4>
                    {editMode ? <textarea value={editData.emotions_after || ''} onChange={(e) => updateField('emotions_after', e.target.value)} className="w-full p-2 border rounded text-sm" rows={3} />
                      : <p className="text-sm text-green-800">{productMap.emotions_after}</p>}
                  </div>
                </div>

                <h3 className="text-sm font-bold text-slate-700 mb-3">🖐️ Ощущения</h3>
                <div className="grid grid-cols-4 gap-3 mb-6">
                  <SensoryField label="Форма" value={editMode ? editData.sensory_form : productMap.sensory_form} editMode={editMode} onChange={(v) => updateField('sensory_form', v)} />
                  <SensoryField label="Размер" value={editMode ? editData.sensory_size : productMap.sensory_size} editMode={editMode} onChange={(v) => updateField('sensory_size', v)} />
                  <SensoryField label="Запах" value={editMode ? editData.sensory_smell : productMap.sensory_smell} editMode={editMode} onChange={(v) => updateField('sensory_smell', v)} />
                  <SensoryField label="Звук" value={editMode ? editData.sensory_sound : productMap.sensory_sound} editMode={editMode} onChange={(v) => updateField('sensory_sound', v)} />
                  <SensoryField label="Вкус" value={editMode ? editData.sensory_taste : productMap.sensory_taste} editMode={editMode} onChange={(v) => updateField('sensory_taste', v)} />
                  <SensoryField label="Цвет" value={editMode ? editData.sensory_color : productMap.sensory_color} editMode={editMode} onChange={(v) => updateField('sensory_color', v)} />
                  <SensoryField label="Температура" value={editMode ? editData.sensory_temperature : productMap.sensory_temperature} editMode={editMode} onChange={(v) => updateField('sensory_temperature', v)} />
                </div>

                <h3 className="text-sm font-bold text-slate-700 mb-3">🎲 Квадрат Декарта</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-emerald-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-emerald-700 mb-2">✅ Что произойдёт, если купят?</h4>
                    {editMode ? <textarea value={editData.if_buy_happen || ''} onChange={(e) => updateField('if_buy_happen', e.target.value)} className="w-full p-2 border rounded text-sm" rows={2} />
                      : <p className="text-sm text-emerald-800">{productMap.if_buy_happen}</p>}
                  </div>
                  <div className="bg-red-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-red-700 mb-2">❌ Что произойдёт, если НЕ купят?</h4>
                    {editMode ? <textarea value={editData.if_not_buy_happen || ''} onChange={(e) => updateField('if_not_buy_happen', e.target.value)} className="w-full p-2 border rounded text-sm" rows={2} />
                      : <p className="text-sm text-red-800">{productMap.if_not_buy_happen}</p>}
                  </div>
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-blue-700 mb-2">🛡️ Чего избегут, если купят?</h4>
                    {editMode ? <textarea value={editData.if_buy_avoid || ''} onChange={(e) => updateField('if_buy_avoid', e.target.value)} className="w-full p-2 border rounded text-sm" rows={2} />
                      : <p className="text-sm text-blue-800">{productMap.if_buy_avoid}</p>}
                  </div>
                  <div className="bg-orange-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-orange-700 mb-2">⚡ Чего НЕ избегут?</h4>
                    {editMode ? <textarea value={editData.if_not_buy_not_avoid || ''} onChange={(e) => updateField('if_not_buy_not_avoid', e.target.value)} className="w-full p-2 border rounded text-sm" rows={2} />
                      : <p className="text-sm text-orange-800">{productMap.if_not_buy_not_avoid}</p>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
}

function CardField({ label, value, editMode, onChange, className = '' }: { label: string; value?: string; editMode: boolean; onChange: (v: string) => void; className?: string; }) {
  return (
    <div className={`bg-slate-50 rounded-lg p-4 ${className}`}>
      <h4 className="text-sm font-medium text-slate-700 mb-2">{label}</h4>
      {editMode ? <textarea value={value || ''} onChange={(e) => onChange(e.target.value)} className="w-full p-2 border rounded text-sm" rows={3} />
        : <p className="text-sm text-slate-600">{value || '—'}</p>}
    </div>
  );
}

function SensoryField({ label, value, editMode, onChange }: { label: string; value?: string; editMode: boolean; onChange: (v: string) => void; }) {
  const isNA = value === 'Не применимо' || value === 'Н/П' || !value;
  return (
    <div className={`rounded-lg p-3 ${isNA ? 'bg-slate-100' : 'bg-purple-50'}`}>
      <h5 className="text-xs font-medium text-slate-500 mb-1">{label}</h5>
      {editMode ? <input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} className="w-full p-1 border rounded text-xs" />
        : <p className={`text-xs ${isNA ? 'text-slate-400' : 'text-purple-700'}`}>{value || 'Н/П'}</p>}
    </div>
  );
}
