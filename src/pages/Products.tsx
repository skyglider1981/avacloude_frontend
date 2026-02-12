import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface Business {
  id: string;
  name: string;
}

interface Product {
  id: string;
  business_id: string;
  business_name?: string;
  name: string;
  description?: string;
  short_description?: string;
  price?: string;
  price_model?: string;
  target_audience?: string;
  utp?: string;
  key_benefits?: string;
  category?: string;
  tags?: string;
  status: string;
  is_main: boolean;
  sort_order: number;
  segments_count?: number;
  avatars_count?: number;
}

export default function Products() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateCount, setGenerateCount] = useState(3);
  
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);

  useEffect(() => {
    fetchBusinesses();
  }, []);

  useEffect(() => {
    if (selectedBusinessId) {
      fetchProducts();
    } else {
      setProducts([]);
    }
  }, [selectedBusinessId]);

  const fetchBusinesses = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      setBusinesses(data);
      if (data.length > 0) setSelectedBusinessId(data[0].id);
    } catch (err) { console.error('Error:', err); }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const data = await api.get(`/api/products/by-business/${selectedBusinessId}`);
      setProducts(data);
      if (data.length > 0 && !selectedProduct) setSelectedProduct(data[0]);
    } catch (err) { console.error('Error:', err); }
    finally { setLoading(false); }
  };

  const handleGenerate = async () => {
    if (!selectedBusinessId) return;
    setGenerating(true);
    try {
      const data = await api.post('/api/products/generate', { 
        business_id: selectedBusinessId, 
        count: generateCount 
      });
      if (data.success) {
        window.alert(`✅ Создано ${data.generated} продуктов!`);
        fetchProducts();
      } else {
        window.alert('Ошибка: ' + data.detail);
      }
    } catch (err) { window.alert('Ошибка соединения'); }
    finally { setGenerating(false); }
  };

  const handleSaveProduct = async () => {
    if (!editingProduct?.name) { window.alert('Введите название'); return; }
    try {
      const isNew = !editingProduct.id;
      const productData = { ...editingProduct, business_id: selectedBusinessId };
      
      if (isNew) {
        await api.post('/api/products', productData);
      } else {
        await api.put(`/api/products/${editingProduct.id}`, productData);
      }
      
      setShowModal(false); 
      setEditingProduct(null); 
      fetchProducts();
    } catch (err) { window.alert('Ошибка сохранения'); }
  };

  const handleDelete = async (productId: string) => {
    if (!window.confirm('Удалить продукт?')) return;
    try {
      await api.delete(`/api/products/${productId}`);
      fetchProducts();
      if (selectedProduct?.id === productId) setSelectedProduct(null);
    } catch (err) { window.alert('Ошибка'); }
  };

  const handleSetMain = async (productId: string) => {
    try {
      await api.post(`/api/products/${productId}/set-main`);
      fetchProducts();
    } catch (err) { window.alert('Ошибка'); }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">📦 Продуктовая линейка</h1>
            <p className="text-slate-500">Управление продуктами и услугами</p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 mb-6">
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium text-slate-700 block mb-2">Бизнес-профиль</label>
              <select value={selectedBusinessId} onChange={(e) => { setSelectedBusinessId(e.target.value); setSelectedProduct(null); }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                <option value="">— Выберите —</option>
                {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-2">Кол-во</label>
              <select value={generateCount} onChange={(e) => setGenerateCount(Number(e.target.value))}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white">
                {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <button onClick={handleGenerate} disabled={generating || !selectedBusinessId}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50">
              {generating ? '⚙️ ...' : '🤖 AI Генерация'}
            </button>
            <button onClick={() => { setEditingProduct({}); setShowModal(true); }} disabled={!selectedBusinessId}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
              ➕ Добавить
            </button>
          </div>
        </div>

        {!selectedBusinessId ? (
          <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
            <div className="text-6xl mb-4">💼</div>
            <p className="text-slate-500">Выберите бизнес-профиль</p>
          </div>
        ) : loading ? (
          <div className="bg-white rounded-xl p-12 border text-center"><div className="text-4xl animate-pulse">⏳</div></div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-xl p-12 border text-center">
            <div className="text-6xl mb-4">📦</div>
            <h3 className="text-lg font-medium mb-2">Нет продуктов</h3>
            <p className="text-slate-500 mb-6">Создайте линейку вручную или с AI</p>
          </div>
        ) : (
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-5 space-y-3 max-h-[calc(100vh-280px)] overflow-y-auto">
              {products.map(p => (
                <div key={p.id} onClick={() => setSelectedProduct(p)}
                  className={`bg-white rounded-xl p-4 border-2 cursor-pointer ${selectedProduct?.id === p.id ? 'border-blue-500 shadow-md' : 'border-slate-200 hover:border-slate-300'}`}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-800">{p.name}</h3>
                      {p.is_main && <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded-full">⭐ Главный</span>}
                    </div>
                    {p.price && <span className="text-sm font-medium text-green-600">{p.price}</span>}
                  </div>
                  {p.short_description && <p className="text-sm text-slate-500 mb-2">{p.short_description}</p>}
                  <div className="flex flex-wrap gap-2">
                    {p.category && <span className="px-2 py-0.5 bg-blue-50 text-blue-600 text-xs rounded">{p.category}</span>}
                    {p.price_model && <span className="px-2 py-0.5 bg-purple-50 text-purple-600 text-xs rounded">{p.price_model}</span>}
                  </div>
                </div>
              ))}
            </div>

            <div className="col-span-7">
              {selectedProduct ? (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="p-5 bg-gradient-to-r from-blue-50 to-purple-50 border-b">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h2 className="text-xl font-bold text-slate-800">{selectedProduct.name}</h2>
                          {selectedProduct.is_main && <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded-full">⭐</span>}
                        </div>
                        {selectedProduct.price && <p className="text-lg font-semibold text-green-600">{selectedProduct.price}</p>}
                      </div>
                      <div className="flex gap-2">
                        {!selectedProduct.is_main && <button onClick={() => handleSetMain(selectedProduct.id)} className="px-3 py-1.5 text-sm bg-amber-100 text-amber-700 rounded-lg">⭐</button>}
                        <button onClick={() => { setEditingProduct(selectedProduct); setShowModal(true); }} className="px-3 py-1.5 text-sm bg-slate-100 rounded-lg">✏️</button>
                        <button onClick={() => handleDelete(selectedProduct.id)} className="px-3 py-1.5 text-sm bg-red-50 text-red-600 rounded-lg">🗑️</button>
                      </div>
                    </div>
                  </div>
                  <div className="p-5 space-y-4 max-h-[calc(100vh-400px)] overflow-y-auto">
                    {selectedProduct.description && <div><h4 className="text-sm font-medium text-slate-500 mb-1">📝 Описание</h4><p className="text-slate-700">{selectedProduct.description}</p></div>}
                    {selectedProduct.utp && <div className="bg-purple-50 rounded-lg p-4"><h4 className="text-sm font-medium text-purple-700 mb-1">💎 УТП</h4><p className="text-purple-800">{selectedProduct.utp}</p></div>}
                    {selectedProduct.key_benefits && <div className="bg-green-50 rounded-lg p-4"><h4 className="text-sm font-medium text-green-700 mb-2">✅ Выгоды</h4><ul className="space-y-1">{selectedProduct.key_benefits.split(';').map((b,i) => <li key={i} className="text-sm text-green-800">• {b.trim()}</li>)}</ul></div>}
                    {selectedProduct.target_audience && <div className="bg-blue-50 rounded-lg p-4"><h4 className="text-sm font-medium text-blue-700 mb-1">🎯 ЦА</h4><p className="text-sm text-blue-800">{selectedProduct.target_audience}</p></div>}
                    <div className="border-t pt-4">
                      <h4 className="text-sm font-medium text-slate-700 mb-3">🔗 Связи</h4>
                      <div className="flex gap-3">
                        <div className="flex-1 bg-slate-50 rounded-lg p-4 text-center"><div className="text-2xl mb-1">👥</div><div className="text-sm text-slate-600">Сегменты</div><div className="text-lg font-bold">{selectedProduct.segments_count || 0}</div></div>
                        <div className="flex-1 bg-slate-50 rounded-lg p-4 text-center"><div className="text-2xl mb-1">🧑</div><div className="text-sm text-slate-600">Аватары</div><div className="text-lg font-bold">{selectedProduct.avatars_count || 0}</div></div>
                        <a href={`/strategy/product-map?product_id=${selectedProduct.id}`} className="flex-1 bg-slate-50 rounded-lg p-4 text-center hover:bg-slate-100"><div className="text-2xl mb-1">🗺️</div><div className="text-sm text-slate-600">Карта</div></a>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl p-12 border text-center"><div className="text-4xl mb-2">👆</div><p className="text-slate-500">Выберите продукт</p></div>
              )}
            </div>
          </div>
        )}

        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b"><h2 className="text-xl font-bold">{editingProduct?.id ? '✏️ Редактировать' : '➕ Новый продукт'}</h2></div>
              <div className="p-6 space-y-4">
                <div><label className="text-sm font-medium block mb-1">Название *</label><input type="text" value={editingProduct?.name || ''} onChange={(e) => setEditingProduct(p => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" /></div>
                <div><label className="text-sm font-medium block mb-1">Краткое описание</label><input type="text" value={editingProduct?.short_description || ''} onChange={(e) => setEditingProduct(p => ({ ...p, short_description: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" maxLength={100} /></div>
                <div><label className="text-sm font-medium block mb-1">Описание</label><textarea value={editingProduct?.description || ''} onChange={(e) => setEditingProduct(p => ({ ...p, description: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" rows={3} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="text-sm font-medium block mb-1">Цена</label><input type="text" value={editingProduct?.price || ''} onChange={(e) => setEditingProduct(p => ({ ...p, price: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" /></div>
                  <div><label className="text-sm font-medium block mb-1">Модель оплаты</label><select value={editingProduct?.price_model || ''} onChange={(e) => setEditingProduct(p => ({ ...p, price_model: e.target.value }))} className="w-full px-3 py-2 border rounded-lg bg-white"><option value="">—</option><option>Разовая</option><option>Подписка</option><option>Freemium</option><option>По запросу</option></select></div>
                </div>
                <div><label className="text-sm font-medium block mb-1">ЦА</label><textarea value={editingProduct?.target_audience || ''} onChange={(e) => setEditingProduct(p => ({ ...p, target_audience: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" rows={2} /></div>
                <div><label className="text-sm font-medium block mb-1">УТП</label><textarea value={editingProduct?.utp || ''} onChange={(e) => setEditingProduct(p => ({ ...p, utp: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" rows={2} /></div>
                <div><label className="text-sm font-medium block mb-1">Выгоды (через ;)</label><textarea value={editingProduct?.key_benefits || ''} onChange={(e) => setEditingProduct(p => ({ ...p, key_benefits: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" rows={2} /></div>
                <div><label className="text-sm font-medium block mb-1">Категория</label><input type="text" value={editingProduct?.category || ''} onChange={(e) => setEditingProduct(p => ({ ...p, category: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" /></div>
                <label className="flex items-center gap-2"><input type="checkbox" checked={editingProduct?.is_main || false} onChange={(e) => setEditingProduct(p => ({ ...p, is_main: e.target.checked }))} className="rounded" /><span className="text-sm">Главный продукт</span></label>
              </div>
              <div className="p-6 border-t flex justify-end gap-3">
                <button onClick={() => { setShowModal(false); setEditingProduct(null); }} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Отмена</button>
                <button onClick={handleSaveProduct} className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium">💾 Сохранить</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
