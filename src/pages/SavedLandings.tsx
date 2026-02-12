import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface SavedLanding {
  id: string;
  product_name: string;
  model: string;
  blocks: any;
  created_at: string;
}

interface Business {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  business_id: string;
}

export default function SavedLandings() {
  const [landings, setLandings] = useState<SavedLanding[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [loading, setLoading] = useState(true);
  const [viewingLanding, setViewingLanding] = useState<SavedLanding | null>(null);

  useEffect(() => {
    fetchBusinesses();
    fetchLandings();
  }, []);

  useEffect(() => {
    if (selectedBusinessId) {
      fetchProducts();
      fetchLandings();
    }
  }, [selectedBusinessId]);

  useEffect(() => {
    fetchLandings();
  }, [selectedProductId]);

  const fetchBusinesses = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      setBusinesses(data);
    } catch (err) { console.error(err); }
  };

  const fetchProducts = async () => {
    try {
      const data = await api.get(`/api/products/by-business/${selectedBusinessId}`);
      setProducts(data);
    } catch (err) { console.error(err); }
  };

  const fetchLandings = async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {};
      if (selectedProductId) params.product_id = selectedProductId;
      else if (selectedBusinessId) params.business_id = selectedBusinessId;

      const data = await api.get('/api/landings/list', params);
      setLandings(data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Удалить лендинг?')) return;
    try {
      await api.delete(`/api/landings/${id}`);
      fetchLandings();
    } catch (err) { alert('Ошибка удаления'); }
  };

  const handleExportHTML = async (landing: SavedLanding) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('https://api.avacloude.com/api/landings/export-html', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({ 
          landing: landing.blocks, 
          blocks_enabled: {
            hero: true, about: true, problem: true, solution: true,
            how_it_works: true, pricing: true, trust: true, guarantee: true,
            team: false, quiz: false, final_cta: true, footer: true
          }
        })
      });
      
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${landing.product_name}-landing.html`;
      a.click();
    } catch (err) {
      alert('Ошибка экспорта');
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">📚 Сохранённые лендинги</h1>
          <p className="text-sm text-slate-500">Управляйте созданными лендингами</p>
        </div>
        <a href="/landings/generator" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
          + Создать новый
        </a>
      </div>

      {/* Фильтры */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 mb-6">
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="text-xs text-slate-500 block mb-1">Бизнес</label>
            <select value={selectedBusinessId} onChange={(e) => { setSelectedBusinessId(e.target.value); setSelectedProductId(''); }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
              <option value="">Все бизнесы</option>
              {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="text-xs text-slate-500 block mb-1">Продукт</label>
            <select value={selectedProductId} onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" disabled={!selectedBusinessId}>
              <option value="">Все продукты</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Список лендингов */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin text-4xl">⚡</div>
          <p className="text-slate-500 mt-2">Загрузка...</p>
        </div>
      ) : landings.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <div className="text-6xl mb-4">📭</div>
          <p className="text-slate-500 mb-4">Нет сохранённых лендингов</p>
          <a href="/landings/generator" className="text-blue-600 hover:underline">
            Создать первый лендинг →
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {landings.map(landing => (
            <div key={landing.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-shadow">
              {/* Превью */}
              <div className="h-40 bg-gradient-to-br from-blue-500 to-purple-600 p-4 text-white">
                <div className="text-xs opacity-70 mb-2">
                  {new Date(landing.created_at).toLocaleDateString('ru')}
                </div>
                <div className="font-bold text-lg line-clamp-2">
                  {landing.blocks?.hero?.headline || landing.product_name}
                </div>
                <div className="text-sm opacity-80 mt-1 line-clamp-2">
                  {landing.blocks?.hero?.subheadline || ''}
                </div>
              </div>
              
              {/* Инфо */}
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-medium text-slate-800">{landing.product_name}</span>
                  <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                    {landing.model || 'full'}
                  </span>
                </div>
                
                {/* Статистика блоков */}
                <div className="flex gap-2 mb-4 text-xs text-slate-500">
                  {landing.blocks?.hero && <span>🎯 Hero</span>}
                  {landing.blocks?.pricing && <span>💰 Тарифы</span>}
                  {landing.blocks?.trust && <span>📊 Цифры</span>}
                </div>
                
                {/* Действия */}
                <div className="flex gap-2">
                  <button onClick={() => setViewingLanding(landing)}
                    className="flex-1 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200">
                    👁️ Просмотр
                  </button>
                  <button onClick={() => handleExportHTML(landing)}
                    className="flex-1 py-2 bg-green-100 text-green-700 rounded-lg text-sm hover:bg-green-200">
                    📥 HTML
                  </button>
                  <button onClick={() => handleDelete(landing.id)}
                    className="px-3 py-2 bg-red-100 text-red-600 rounded-lg text-sm hover:bg-red-200">
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Модалка просмотра */}
      {viewingLanding && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between">
              <h2 className="font-bold text-lg">{viewingLanding.product_name}</h2>
              <button onClick={() => setViewingLanding(null)} className="text-slate-500 hover:text-slate-700 text-xl">
                ✕
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[70vh]">
              <LandingPreview landing={viewingLanding.blocks} />
            </div>
            <div className="p-4 border-t flex gap-2 justify-end">
              <button onClick={() => handleExportHTML(viewingLanding)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                📥 Скачать HTML
              </button>
              <button onClick={() => setViewingLanding(null)}
                className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg text-sm hover:bg-slate-300">
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Компонент превью лендинга
function LandingPreview({ landing }: { landing: any }) {
  if (!landing) return <div className="text-slate-500">Нет данных</div>;

  return (
    <div className="space-y-4">
      {/* Hero */}
      {landing.hero && (
        <div className="bg-gradient-to-br from-blue-600 to-purple-600 text-white p-6 rounded-xl">
          <h1 className="text-2xl font-bold mb-2">{landing.hero.headline}</h1>
          <p className="opacity-90 mb-4">{landing.hero.subheadline}</p>
          <ul className="space-y-1 mb-4">
            {landing.hero.bullets?.map((b: string, i: number) => (
              <li key={i} className="flex items-center gap-2">
                <span className="text-green-300">✓</span> {b}
              </li>
            ))}
          </ul>
          <button className="px-6 py-2 bg-white text-blue-600 rounded-lg font-medium">
            {landing.hero.cta_text}
          </button>
        </div>
      )}

      {/* Problem */}
      {landing.problem && (
        <div className="bg-red-50 p-6 rounded-xl">
          <h2 className="font-bold text-lg mb-3">{landing.problem.title}</h2>
          <div className="space-y-2">
            {landing.problem.problems?.map((p: any, i: number) => (
              <div key={i} className="flex items-center gap-3 bg-white p-3 rounded-lg">
                <span className="text-2xl">{p.icon}</span>
                <span>{p.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Solution */}
      {landing.solution && (
        <div className="bg-green-50 p-6 rounded-xl">
          <h2 className="font-bold text-lg mb-3">{landing.solution.title}</h2>
          <div className="grid grid-cols-2 gap-3">
            {landing.solution.benefits?.map((b: any, i: number) => (
              <div key={i} className="bg-white p-4 rounded-lg text-center">
                <div className="text-3xl mb-2">{b.icon}</div>
                <div className="font-medium">{b.title}</div>
                <div className="text-sm text-slate-600">{b.text}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trust */}
      {landing.trust && (
        <div className="bg-slate-800 text-white p-6 rounded-xl">
          <h2 className="font-bold text-lg mb-4 text-center">{landing.trust.title}</h2>
          <div className="flex justify-around">
            {landing.trust.stats?.map((s: any, i: number) => (
              <div key={i} className="text-center">
                <div className="text-3xl font-bold text-blue-400">{s.value}</div>
                <div className="text-sm opacity-70">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pricing */}
      {landing.pricing && (
        <div className="p-6">
          <h2 className="font-bold text-lg mb-4 text-center">{landing.pricing.title}</h2>
          <div className="flex gap-4 justify-center">
            {landing.pricing.plans?.map((p: any, i: number) => (
              <div key={i} className={`flex-1 max-w-xs p-4 rounded-xl border-2 ${p.highlighted ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}>
                <div className="font-medium text-center">{p.name}</div>
                <div className="text-2xl font-bold text-blue-600 text-center my-2">{p.price}</div>
                <ul className="text-sm space-y-1">
                  {p.features?.map((f: string, j: number) => (
                    <li key={j}>✓ {f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Final CTA */}
      {landing.final_cta && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white p-6 rounded-xl text-center">
          <h2 className="text-2xl font-bold mb-2">{landing.final_cta.headline}</h2>
          <p className="opacity-90 mb-3">{landing.final_cta.subheadline}</p>
          {landing.final_cta.urgency && (
            <div className="bg-white/20 inline-block px-4 py-1 rounded-full text-sm mb-3">
              ⏰ {landing.final_cta.urgency}
            </div>
          )}
          <button className="block mx-auto px-8 py-3 bg-white text-red-600 rounded-lg font-medium">
            {landing.final_cta.cta_text}
          </button>
        </div>
      )}
    </div>
  );
}
