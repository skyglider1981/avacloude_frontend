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

interface Segment {
  id: string;
  business_id: string;
  product_id?: string;
  business_name?: string;
  product_name?: string;
  name: string;
  description: string;
  who_they_are: string;
  typical_tasks: string;
  pains: string;
  goals: string;
  why_need_us: string;
  age_range?: string;
  gender?: string;
  income_range?: string;
  geography?: string;
  company_size?: string;
  industry?: string;
  decision_maker?: string;
  priority: number;
  avatar_count: number;
  status: string;
  created_at: string;
}

export default function Segments() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [segments, setSegments] = useState<Segment[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(null);

  useEffect(() => { fetchBusinesses(); }, []);

  useEffect(() => {
    if (selectedBusinessId) {
      fetchProducts();
    } else {
      setProducts([]); setSelectedProductId('');
    }
  }, [selectedBusinessId]);

  useEffect(() => {
    if (selectedProductId) {
      fetchSegments();
    } else if (selectedBusinessId) {
      fetchSegmentsByBusiness();
    } else {
      setSegments([]);
    }
  }, [selectedProductId, selectedBusinessId]);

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
      const mainProduct = data.find((p: Product) => p.is_main) || data[0];
      setSelectedProductId(mainProduct?.id || '');
    } catch (err) { console.error('Error:', err); setProducts([]); }
  };

  const fetchSegments = async () => {
    setLoading(true);
    try {
      const data = await api.get(`/api/segments?product_id=${selectedProductId}`);
      setSegments(data);
    } catch (err) { console.error('Error:', err); }
    finally { setLoading(false); }
  };

  const fetchSegmentsByBusiness = async () => {
    setLoading(true);
    try {
      const data = await api.get(`/api/segments?business_id=${selectedBusinessId}`);
      setSegments(data);
    } catch (err) { console.error('Error:', err); }
    finally { setLoading(false); }
  };

  const handleGenerate = async () => {
    if (!selectedBusinessId) { alert('Выберите бизнес'); return; }
    setGenerating(true);
    try {
      const data = await api.post('/api/segments/generate', { 
        business_id: selectedBusinessId, 
        product_id: selectedProductId || undefined, 
        count: 4 
      });
      if (data.success) { 
        selectedProductId ? fetchSegments() : fetchSegmentsByBusiness(); 
      } else { 
        alert('Ошибка: ' + data.error); 
      }
    } catch (err) { alert('Ошибка соединения'); }
    finally { setGenerating(false); }
  };

  const handleDelete = async (segmentId: string) => {
    if (!window.confirm('Удалить сегмент?')) return;
    try {
      await api.delete(`/api/segments/${segmentId}`);
      selectedProductId ? fetchSegments() : fetchSegmentsByBusiness();
      if (selectedSegment?.id === segmentId) setSelectedSegment(null);
    } catch (err) { console.error('Error:', err); }
  };

  const handleCreateAvatars = (segment: Segment) => {
    window.location.href = `/avatars?segment_id=${segment.id}&segment_name=${encodeURIComponent(segment.name)}`;
  };

  const getPriorityColor = (priority: number) => {
    if (priority >= 4) return 'bg-green-100 text-green-700';
    if (priority >= 2) return 'bg-yellow-100 text-yellow-700';
    return 'bg-slate-100 text-slate-600';
  };

  const selectedProduct = products.find(p => p.id === selectedProductId);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">🎯 Сегменты ЦА</h1>
            <p className="text-slate-500">Определение и анализ целевых сегментов</p>
          </div>
        </div>

        {/* Фильтры: Бизнес → Продукт */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 mb-6">
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium text-slate-700 block mb-2">Бизнес-профиль</label>
              <select value={selectedBusinessId} onChange={(e) => { setSelectedBusinessId(e.target.value); setSelectedProductId(''); setSelectedSegment(null); }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                <option value="">— Выберите бизнес —</option>
                {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>

            <div className="flex-1">
              <label className="text-sm font-medium text-slate-700 block mb-2">
                Продукт {products.length === 0 && selectedBusinessId && <span className="text-slate-400 font-normal">(нет)</span>}
              </label>
              <select value={selectedProductId} onChange={(e) => { setSelectedProductId(e.target.value); setSelectedSegment(null); }}
                disabled={!selectedBusinessId || products.length === 0}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white disabled:bg-slate-50 disabled:text-slate-400">
                <option value="">— Все продукты —</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} {p.is_main ? '⭐' : ''}</option>)}
              </select>
            </div>
            
            <button onClick={handleGenerate} disabled={generating || !selectedBusinessId}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap">
              {generating ? '⚙️ Анализирую...' : '🔍 Определить сегменты'}
            </button>
          </div>
          
          <div className="mt-3 flex items-center gap-4 text-sm text-slate-500">
            <span>📊 Сегментов: <span className="font-medium text-slate-700">{segments.length}</span></span>
            {selectedProduct && <span className="text-blue-600">📦 {selectedProduct.name}</span>}
          </div>
        </div>

        {/* Контент */}
        {!selectedBusinessId ? (
          <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
            <div className="text-6xl mb-4">💼</div>
            <p className="text-slate-500">Выберите бизнес-профиль</p>
          </div>
        ) : loading ? (
          <div className="bg-white rounded-xl p-12 border text-center"><div className="text-4xl animate-pulse">⏳</div></div>
        ) : segments.length === 0 ? (
          <div className="bg-white rounded-xl p-12 border text-center">
            <div className="text-6xl mb-4">🎯</div>
            <h3 className="text-lg font-medium mb-2">Сегменты не определены</h3>
            <p className="text-slate-500 mb-6">{selectedProduct ? `Определите сегменты для "${selectedProduct.name}"` : 'Нажмите "Определить сегменты"'}</p>
            <button onClick={handleGenerate} disabled={generating} className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium">🔍 Определить сегменты</button>
          </div>
        ) : (
          <div className="grid grid-cols-12 gap-6">
            {/* Список */}
            <div className="col-span-5 space-y-3 max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
              {segments.map(s => (
                <div key={s.id} onClick={() => setSelectedSegment(s)}
                  className={`bg-white rounded-xl p-4 border-2 cursor-pointer ${selectedSegment?.id === s.id ? 'border-blue-500 shadow-md' : 'border-slate-200 hover:border-slate-300'}`}>
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-bold text-slate-800">{s.name}</h3>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 text-xs rounded-full ${getPriorityColor(s.priority)}`}>P{s.priority}</span>
                      {s.avatar_count > 0 && <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded-full">👤 {s.avatar_count}</span>}
                    </div>
                  </div>
                  <p className="text-sm text-slate-500 line-clamp-2">{s.description}</p>
                  {!selectedProductId && s.product_name && <div className="mt-2"><span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded">📦 {s.product_name}</span></div>}
                </div>
              ))}
            </div>

            {/* Детали */}
            <div className="col-span-7">
              {selectedSegment ? (
                <div className="bg-white rounded-xl border overflow-hidden">
                  <div className="p-5 bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-xl font-bold text-slate-800 mb-1">{selectedSegment.name}</h2>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${getPriorityColor(selectedSegment.priority)}`}>Приоритет {selectedSegment.priority}</span>
                          {selectedSegment.product_name && <span className="text-xs text-blue-600 bg-blue-100 px-2 py-0.5 rounded">📦 {selectedSegment.product_name}</span>}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleCreateAvatars(selectedSegment)} className="px-3 py-1.5 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200">👤 Аватары</button>
                        <button onClick={() => handleDelete(selectedSegment.id)} className="px-3 py-1.5 text-sm bg-red-50 text-red-600 rounded-lg">🗑️</button>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-4 max-h-[calc(100vh-400px)] overflow-y-auto">
                    <div><h4 className="text-sm font-medium text-slate-500 mb-1">📝 Описание</h4><p className="text-slate-700">{selectedSegment.description}</p></div>
                    {selectedSegment.who_they_are && <div className="bg-blue-50 rounded-lg p-4"><h4 className="text-sm font-medium text-blue-700 mb-1">👥 Кто они</h4><p className="text-sm text-blue-800">{selectedSegment.who_they_are}</p></div>}
                    
                    <div className="grid grid-cols-2 gap-4">
                      {selectedSegment.typical_tasks && <div className="bg-slate-50 rounded-lg p-4"><h4 className="text-sm font-medium text-slate-700 mb-1">📋 Задачи</h4><p className="text-sm text-slate-600">{selectedSegment.typical_tasks}</p></div>}
                      {selectedSegment.pains && <div className="bg-red-50 rounded-lg p-4"><h4 className="text-sm font-medium text-red-700 mb-1">😣 Боли</h4><p className="text-sm text-red-800">{selectedSegment.pains}</p></div>}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      {selectedSegment.goals && <div className="bg-green-50 rounded-lg p-4"><h4 className="text-sm font-medium text-green-700 mb-1">🎯 Цели</h4><p className="text-sm text-green-800">{selectedSegment.goals}</p></div>}
                      {selectedSegment.why_need_us && <div className="bg-purple-50 rounded-lg p-4"><h4 className="text-sm font-medium text-purple-700 mb-1">💡 Почему мы</h4><p className="text-sm text-purple-800">{selectedSegment.why_need_us}</p></div>}
                    </div>

                    {(selectedSegment.age_range || selectedSegment.gender || selectedSegment.income_range || selectedSegment.geography) && (
                      <div><h4 className="text-sm font-medium text-slate-700 mb-2">📊 Демография</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedSegment.age_range && <span className="px-3 py-1 bg-slate-100 text-slate-600 text-sm rounded-lg">🎂 {selectedSegment.age_range}</span>}
                          {selectedSegment.gender && <span className="px-3 py-1 bg-slate-100 text-slate-600 text-sm rounded-lg">👤 {selectedSegment.gender}</span>}
                          {selectedSegment.income_range && <span className="px-3 py-1 bg-slate-100 text-slate-600 text-sm rounded-lg">💰 {selectedSegment.income_range}</span>}
                          {selectedSegment.geography && <span className="px-3 py-1 bg-slate-100 text-slate-600 text-sm rounded-lg">📍 {selectedSegment.geography}</span>}
                        </div>
                      </div>
                    )}

                    {(selectedSegment.company_size || selectedSegment.industry || selectedSegment.decision_maker) && (
                      <div><h4 className="text-sm font-medium text-slate-700 mb-2">🏢 B2B</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedSegment.company_size && <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-sm rounded-lg">📏 {selectedSegment.company_size}</span>}
                          {selectedSegment.industry && <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-sm rounded-lg">🏭 {selectedSegment.industry}</span>}
                          {selectedSegment.decision_maker && <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-sm rounded-lg">👔 {selectedSegment.decision_maker}</span>}
                        </div>
                      </div>
                    )}

                    <div className="border-t pt-4 flex items-center justify-between text-sm">
                      <span className="text-slate-500">Аватаров: <span className="font-medium">{selectedSegment.avatar_count}</span></span>
                      <button onClick={() => handleCreateAvatars(selectedSegment)} className="text-purple-600 hover:text-purple-700 font-medium">+ Создать →</button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl p-12 border text-center h-full flex flex-col items-center justify-center">
                  <div className="text-4xl mb-2">👆</div><p className="text-slate-500">Выберите сегмент</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
