import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

const API_URL = 'https://api.avacloude.com';

// Функция для получения заголовков с токеном

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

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
  name: string;
  description: string;
  product_id?: string;
  product_name?: string;
  avatar_count: number;
  selected?: boolean;
}

interface Avatar {
  id: string;
  name: string;
  age: number;
  gender: string;
  city: string;
  profession: string;
  segment: string;
  segment_id?: string;
  segment_name?: string;
  business_id?: string;
  product_id?: string;
  product_name?: string;
  income: string;
  interests: string;
  psychotype: string;
  pains: string;
  gains: string;
  values: string;
  motivations: string;
  fears?: string;
  objections?: string;
  life_experience?: string;
  buying_behavior?: string;
  decision_triggers?: string;
  consumption_channels?: string;
  brand_trust?: string;
  emotions_thoughts?: string;
  emotions_pains?: string;
  emotions_goals?: string;
  emotions_feelings?: string;
  role?: string;
}

export default function Avatars() {
  const [searchParams] = useSearchParams();
  const preselectedSegmentId = searchParams.get('segment_id');

  const [activeTab, setActiveTab] = useState<'list' | 'generate-basic' | 'generate-segments'>('list');
  
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  
  // Фильтры для списка
  const [filterBusinessId, setFilterBusinessId] = useState<string>('');
  const [filterProductId, setFilterProductId] = useState<string>('');
  const [filterSegmentId, setFilterSegmentId] = useState<string>('');
  const [filterProducts, setFilterProducts] = useState<Product[]>([]);
  const [filterSegments, setFilterSegments] = useState<Segment[]>([]);
  
  // Генерация по сегментам
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [avatarsPerSegment, setAvatarsPerSegment] = useState(2);
  
  // Базовая генерация
  const [basicBusinessId, setBasicBusinessId] = useState<string>('');
  const [basicProductId, setBasicProductId] = useState<string>('');
  const [basicProducts, setBasicProducts] = useState<Product[]>([]);
  const [basicGender, setBasicGender] = useState('');
  const [basicAgeRange, setBasicAgeRange] = useState('25-34');
  const [basicCity, setBasicCity] = useState('');
  const [basicProfession, setBasicProfession] = useState('');
  const [basicCount, setBasicCount] = useState(3);
  
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState<Avatar | null>(null);

  useEffect(() => {
    fetchBusinesses();
    fetchAvatars();
    if (preselectedSegmentId) setActiveTab('generate-segments');
  }, []);

  // Фильтр: Бизнес → Продукты
  useEffect(() => {
    if (filterBusinessId) {
      fetchFilterProducts();
    } else {
      setFilterProducts([]); setFilterProductId(''); setFilterSegments([]); setFilterSegmentId('');
    }
  }, [filterBusinessId]);

  // Фильтр: Продукт → Сегменты
  useEffect(() => {
    if (filterProductId) {
      fetchFilterSegments();
    } else if (filterBusinessId) {
      fetchFilterSegmentsByBusiness();
    } else {
      setFilterSegments([]); setFilterSegmentId('');
    }
  }, [filterProductId, filterBusinessId]);

  // Загрузка аватаров при смене фильтров
  useEffect(() => { fetchAvatars(); }, [filterBusinessId, filterProductId, filterSegmentId]);

  // Генерация: Бизнес → Продукты
  useEffect(() => {
    if (selectedBusinessId) fetchProducts(selectedBusinessId);
    else { setProducts([]); setSelectedProductId(''); setSegments([]); }
  }, [selectedBusinessId]);

  // Генерация: Продукт → Сегменты
  useEffect(() => {
    if (selectedProductId) fetchSegments(selectedProductId);
    else if (selectedBusinessId) fetchSegmentsByBusiness(selectedBusinessId);
    else setSegments([]);
  }, [selectedProductId, selectedBusinessId]);

  // Базовая генерация: Бизнес → Продукты
  useEffect(() => {
    if (basicBusinessId) fetchBasicProducts();
    else { setBasicProducts([]); setBasicProductId(''); }
  }, [basicBusinessId]);

  const fetchBusinesses = async () => {
    try {
      const res = await fetch(`${API_URL}/api/strategy/profiles`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setBusinesses(data);
      } else {
        console.error('Failed to fetch businesses:', res.status);
      }
    } catch (err) { 
      console.error('Error fetching businesses:', err); 
    }
  };

  const fetchFilterProducts = async () => {
    try {
      const res = await fetch(`${API_URL}/api/products/by-business/${filterBusinessId}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setFilterProducts(data);
        const main = data.find((p: Product) => p.is_main);
        setFilterProductId(main?.id || '');
      }
    } catch (err) { 
      console.error('Error fetching filter products:', err); 
    }
  };

  const fetchFilterSegments = async () => {
    try {
      const res = await fetch(`${API_URL}/api/segments?product_id=${filterProductId}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setFilterSegments(data);
      }
    } catch (err) { 
      console.error('Error fetching filter segments:', err); 
    }
  };

  const fetchFilterSegmentsByBusiness = async () => {
    try {
      const res = await fetch(`${API_URL}/api/segments?business_id=${filterBusinessId}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setFilterSegments(data);
      }
    } catch (err) { 
      console.error('Error fetching filter segments by business:', err); 
    }
  };

  const fetchProducts = async (businessId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/products/by-business/${businessId}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
        const main = data.find((p: Product) => p.is_main);
        setSelectedProductId(main?.id || '');
      }
    } catch (err) { 
      console.error('Error fetching products:', err); 
    }
  };

  const fetchSegments = async (productId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/segments?product_id=${productId}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setSegments(data.map((s: Segment) => ({ 
          ...s, 
          selected: preselectedSegmentId ? s.id === preselectedSegmentId : true 
        })));
      }
    } catch (err) { 
      console.error('Error fetching segments:', err); 
    }
  };

  const fetchSegmentsByBusiness = async (businessId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/segments?business_id=${businessId}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setSegments(data.map((s: Segment) => ({ ...s, selected: true })));
      }
    } catch (err) { 
      console.error('Error fetching segments by business:', err); 
    }
  };

  const fetchBasicProducts = async () => {
    try {
      const res = await fetch(`${API_URL}/api/products/by-business/${basicBusinessId}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setBasicProducts(data);
        const main = data.find((p: Product) => p.is_main);
        setBasicProductId(main?.id || '');
      }
    } catch (err) { 
      console.error('Error fetching basic products:', err); 
    }
  };

  const fetchAvatars = async () => {
    setLoading(true);
    try {
      let url = `${API_URL}/api/avatars/list`;
      const params = new URLSearchParams();
      if (filterBusinessId) params.append('business_id', filterBusinessId);
      if (filterProductId) params.append('product_id', filterProductId);
      if (filterSegmentId) params.append('segment_id', filterSegmentId);
      if (params.toString()) url += `?${params.toString()}`;
      
      const res = await fetch(url, {
        headers: getAuthHeaders()
      });
      
      if (res.ok) {
        const data = await res.json();
        setAvatars(data);
      } else {
        console.error('Failed to fetch avatars:', res.status);
        // Если ошибка авторизации, попробуем без токена (для обратной совместимости)
        if (res.status === 401 || res.status === 403) {
          console.log('Trying without auth token...');
          const res2 = await fetch(url);
          if (res2.ok) {
            const data = await res2.json();
            setAvatars(data);
          }
        }
      }
    } catch (err) { 
      console.error('Error fetching avatars:', err); 
    }
    finally { 
      setLoading(false); 
    }
  };

  const handleGenerateBySegments = async () => {
    const selectedSegments = segments.filter(s => s.selected);
    if (!selectedBusinessId || selectedSegments.length === 0) {
      alert('Выберите бизнес и хотя бы один сегмент');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch(`${API_URL}/api/avatars/generate-by-segments`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          business_id: selectedBusinessId,
          product_id: selectedProductId || undefined,
          segment_ids: selectedSegments.map(s => s.id),
          avatars_per_segment: avatarsPerSegment
        })
      });
      
      const data = await res.json();
      if (data.success) {
        alert(`✅ Создано ${data.total_created || data.generated || 0} аватаров!`);
        setActiveTab('list');
        fetchAvatars();
      } else {
        alert('Ошибка: ' + (data.error || data.detail || 'Неизвестная ошибка'));
      }
    } catch (err) { 
      alert('Ошибка соединения');
      console.error('Error generating by segments:', err); 
    }
    finally { 
      setGenerating(false); 
    }
  };

  const handleGenerateBasic = async () => {
    if (!basicBusinessId) { 
      alert('Выберите бизнес'); 
      return; 
    }
    setGenerating(true);
    try {
      const res = await fetch(`${API_URL}/api/avatars/generate`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          business_id: basicBusinessId,
          product_id: basicProductId || undefined,
          gender: basicGender || undefined,
          age_range: basicAgeRange,
          city: basicCity || undefined,
          profession: basicProfession || undefined,
          count: basicCount
        })
      });
      
      const data = await res.json();
      if (data.avatars) {
        alert(`✅ Создано ${data.avatars.length} аватаров!`);
        setActiveTab('list');
        fetchAvatars();
      } else if (data.success) {
        alert(`✅ Генерация завершена!`);
        setActiveTab('list');
        fetchAvatars();
      } else {
        alert('Ошибка: ' + (data.error || data.detail || 'Неизвестная ошибка'));
      }
    } catch (err) { 
      alert('Ошибка соединения');
      console.error('Error generating basic avatars:', err); 
    }
    finally { 
      setGenerating(false); 
    }
  };

  const handleDelete = async (avatarId: string) => {
    if (!window.confirm('Удалить аватар?')) return;
    try {
      const res = await fetch(`${API_URL}/api/avatars/${avatarId}`, { 
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      
      if (res.ok) {
        fetchAvatars();
        if (selectedAvatar?.id === avatarId) setSelectedAvatar(null);
        alert('✅ Аватар удален');
      } else {
        const data = await res.json();
        alert('Ошибка удаления: ' + (data.detail || res.status));
      }
    } catch (err) { 
      console.error('Error deleting avatar:', err); 
      alert('Ошибка соединения');
    }
  };

  const toggleSegment = (segmentId: string) => {
    setSegments(prev => prev.map(s => 
      s.id === segmentId ? { ...s, selected: !s.selected } : s
    ));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Заголовок + Табы */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">👥 Аватары</h1>
            <p className="text-slate-500">Портреты целевой аудитории</p>
          </div>
          <div className="flex bg-white rounded-lg border border-slate-200 p-1">
            <button 
              onClick={() => setActiveTab('list')} 
              className={`px-4 py-2 rounded-md text-sm font-medium ${activeTab === 'list' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              📋 Список ({avatars.length})
            </button>
            <button 
              onClick={() => setActiveTab('generate-segments')} 
              className={`px-4 py-2 rounded-md text-sm font-medium ${activeTab === 'generate-segments' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              🎯 По сегментам
            </button>
            <button 
              onClick={() => setActiveTab('generate-basic')} 
              className={`px-4 py-2 rounded-md text-sm font-medium ${activeTab === 'generate-basic' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              🎲 Базовая
            </button>
          </div>
        </div>

        {/* ===== СПИСОК ===== */}
        {activeTab === 'list' && (
          <>
            {/* Фильтры: Бизнес → Продукт → Сегмент */}
            <div className="bg-white rounded-xl p-4 border border-slate-200 mb-6">
              <div className="flex items-end gap-4">
                <div className="flex-1">
                  <label className="text-sm font-medium text-slate-700 block mb-1">Бизнес</label>
                  <select 
                    value={filterBusinessId} 
                    onChange={(e) => { 
                      setFilterBusinessId(e.target.value); 
                      setFilterProductId(''); 
                      setFilterSegmentId(''); 
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="">— Все —</option>
                    {businesses.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="text-sm font-medium text-slate-700 block mb-1">Продукт</label>
                  <select 
                    value={filterProductId} 
                    onChange={(e) => { 
                      setFilterProductId(e.target.value); 
                      setFilterSegmentId(''); 
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white" 
                    disabled={!filterBusinessId}
                  >
                    <option value="">— Все —</option>
                    {filterProducts.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.is_main ? '⭐' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="text-sm font-medium text-slate-700 block mb-1">Сегмент</label>
                  <select 
                    value={filterSegmentId} 
                    onChange={(e) => setFilterSegmentId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white" 
                    disabled={!filterBusinessId}
                  >
                    <option value="">— Все —</option>
                    {filterSegments.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="text-sm text-slate-500 whitespace-nowrap">
                  Найдено: <span className="font-bold text-slate-700">{avatars.length}</span>
                </div>
              </div>
            </div>

            {/* Список + Детали */}
            {loading ? (
              <div className="bg-white rounded-xl p-12 border text-center">
                <div className="text-4xl animate-pulse">⏳</div>
                <p className="text-slate-500 mt-2">Загрузка аватаров...</p>
              </div>
            ) : avatars.length === 0 ? (
              <div className="bg-white rounded-xl p-12 border text-center">
                <div className="text-6xl mb-4">👥</div>
                <h3 className="text-lg font-medium mb-2">Аватары не найдены</h3>
                <p className="text-slate-500 mb-6">Создайте аватары по сегментам или базовым параметрам</p>
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-6">
                <div className="col-span-5 space-y-3 max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
                  {avatars.map(a => (
                    <div 
                      key={a.id} 
                      onClick={() => setSelectedAvatar(a)}
                      className={`bg-white rounded-xl p-4 border-2 cursor-pointer ${selectedAvatar?.id === a.id ? 'border-blue-500 shadow-md' : 'border-slate-200 hover:border-slate-300'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-lg font-bold">
                          {a.name?.charAt(0) || '?'}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-slate-800">{a.name}</h3>
                          <p className="text-sm text-slate-500">{a.profession}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-sm text-slate-600">{a.age} лет</span>
                          {a.psychotype && (
                            <span className="block text-xs text-purple-600">{a.psychotype}</span>
                          )}
                        </div>
                      </div>
                      {(a.product_name || a.segment_name) && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {a.product_name && (
                            <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded">
                              📦 {a.product_name}
                            </span>
                          )}
                          {a.segment_name && (
                            <span className="text-xs bg-purple-50 text-purple-600 px-2 py-0.5 rounded">
                              🎯 {a.segment_name}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="col-span-7">
                  {selectedAvatar ? (
                    <div className="bg-white rounded-xl border overflow-hidden">
                      <div className="p-5 bg-gradient-to-r from-blue-50 to-purple-50 border-b">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-2xl font-bold">
                              {selectedAvatar.name?.charAt(0)}
                            </div>
                            <div>
                              <h2 className="text-xl font-bold text-slate-800">{selectedAvatar.name}</h2>
                              <p className="text-slate-600">{selectedAvatar.profession}</p>
                              <div className="flex gap-2 mt-1">
                                {selectedAvatar.product_name && (
                                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                                    📦 {selectedAvatar.product_name}
                                  </span>
                                )}
                                {selectedAvatar.segment_name && (
                                  <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
                                    🎯 {selectedAvatar.segment_name}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <button 
                            onClick={() => handleDelete(selectedAvatar.id)} 
                            className="px-3 py-1.5 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                          >
                            🗑️ Удалить
                          </button>
                        </div>
                      </div>
                      <div className="p-5 space-y-4 max-h-[calc(100vh-400px)] overflow-y-auto">
                        {/* Базовые */}
                        <div className="flex flex-wrap gap-2">
                          <span className="px-3 py-1 bg-slate-100 rounded-lg text-sm">
                            🎂 {selectedAvatar.age} лет
                          </span>
                          <span className="px-3 py-1 bg-slate-100 rounded-lg text-sm">
                            👤 {selectedAvatar.gender}
                          </span>
                          {selectedAvatar.city && (
                            <span className="px-3 py-1 bg-slate-100 rounded-lg text-sm">
                              📍 {selectedAvatar.city}
                            </span>
                          )}
                          {selectedAvatar.income && (
                            <span className="px-3 py-1 bg-green-50 text-green-700 rounded-lg text-sm">
                              💰 {selectedAvatar.income}
                            </span>
                          )}
                          {selectedAvatar.psychotype && (
                            <span className="px-3 py-1 bg-purple-50 text-purple-700 rounded-lg text-sm">
                              🧠 {selectedAvatar.psychotype}
                            </span>
                          )}
                        </div>
                        
                        {/* Интересы */}
                        {selectedAvatar.interests && (
                          <div className="bg-blue-50 rounded-lg p-4">
                            <h4 className="text-sm font-medium text-blue-700 mb-1">🎯 Интересы</h4>
                            <p className="text-sm text-blue-800">{selectedAvatar.interests}</p>
                          </div>
                        )}
                        
                        {/* Боли и Ценности */}
                        <div className="grid grid-cols-2 gap-4">
                          {selectedAvatar.pains && (
                            <div className="bg-red-50 rounded-lg p-4">
                              <h4 className="text-sm font-medium text-red-700 mb-1">😣 Боли</h4>
                              <p className="text-sm text-red-800">{selectedAvatar.pains}</p>
                            </div>
                          )}
                          {selectedAvatar.values && (
                            <div className="bg-green-50 rounded-lg p-4">
                              <h4 className="text-sm font-medium text-green-700 mb-1">💎 Ценности</h4>
                              <p className="text-sm text-green-800">{selectedAvatar.values}</p>
                            </div>
                          )}
                        </div>
                        
                        {/* Мотивации и Выгоды */}
                        <div className="grid grid-cols-2 gap-4">
                          {selectedAvatar.motivations && (
                            <div className="bg-blue-50 rounded-lg p-4">
                              <h4 className="text-sm font-medium text-blue-700 mb-1">🚀 Мотивации</h4>
                              <p className="text-sm text-blue-800">{selectedAvatar.motivations}</p>
                            </div>
                          )}
                          {selectedAvatar.gains && (
                            <div className="bg-emerald-50 rounded-lg p-4">
                              <h4 className="text-sm font-medium text-emerald-700 mb-1">✨ Выгоды</h4>
                              <p className="text-sm text-emerald-800">{selectedAvatar.gains}</p>
                            </div>
                          )}
                        </div>
                        
                        {/* Страхи и Возражения */}
                        {(selectedAvatar.fears || selectedAvatar.objections) && (
                          <div className="grid grid-cols-2 gap-4">
                            {selectedAvatar.fears && (
                              <div className="bg-orange-50 rounded-lg p-4">
                                <h4 className="text-sm font-medium text-orange-700 mb-1">😰 Страхи</h4>
                                <p className="text-sm text-orange-800">{selectedAvatar.fears}</p>
                              </div>
                            )}
                            {selectedAvatar.objections && (
                              <div className="bg-rose-50 rounded-lg p-4">
                                <h4 className="text-sm font-medium text-rose-700 mb-1">🛑 Возражения</h4>
                                <p className="text-sm text-rose-800">{selectedAvatar.objections}</p>
                              </div>
                            )}
                          </div>
                        )}
                        
                        {/* Карта эмпатии */}
                        {(selectedAvatar.emotions_thoughts || selectedAvatar.emotions_feelings) && (
                          <div>
                            <h4 className="text-sm font-medium text-slate-700 mb-2">🧠 Карта эмпатии</h4>
                            <div className="grid grid-cols-2 gap-3">
                              {selectedAvatar.emotions_thoughts && (
                                <div className="bg-violet-50 rounded-lg p-3">
                                  <span className="text-xs font-medium text-violet-600">💭 Думает</span>
                                  <p className="text-xs text-violet-800 mt-1">{selectedAvatar.emotions_thoughts}</p>
                                </div>
                              )}
                              {selectedAvatar.emotions_feelings && (
                                <div className="bg-pink-50 rounded-lg p-3">
                                  <span className="text-xs font-medium text-pink-600">💗 Чувствует</span>
                                  <p className="text-xs text-pink-800 mt-1">{selectedAvatar.emotions_feelings}</p>
                                </div>
                              )}
                              {selectedAvatar.emotions_pains && (
                                <div className="bg-red-50 rounded-lg p-3">
                                  <span className="text-xs font-medium text-red-600">😣 Боль</span>
                                  <p className="text-xs text-red-800 mt-1">{selectedAvatar.emotions_pains}</p>
                                </div>
                              )}
                              {selectedAvatar.emotions_goals && (
                                <div className="bg-teal-50 rounded-lg p-3">
                                  <span className="text-xs font-medium text-teal-600">🎯 Цели</span>
                                  <p className="text-xs text-teal-800 mt-1">{selectedAvatar.emotions_goals}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                        
                        {/* Поведение */}
                        {(selectedAvatar.buying_behavior || selectedAvatar.decision_triggers || selectedAvatar.brand_trust) && (
                          <div>
                            <h4 className="text-sm font-medium text-slate-700 mb-2">🛒 Поведение</h4>
                            <div className="space-y-2">
                              {selectedAvatar.buying_behavior && (
                                <div className="bg-slate-50 rounded-lg p-3">
                                  <span className="text-xs font-medium text-slate-500">Покупательское поведение</span>
                                  <p className="text-sm text-slate-700">{selectedAvatar.buying_behavior}</p>
                                </div>
                              )}
                              {selectedAvatar.decision_triggers && (
                                <div className="bg-amber-50 rounded-lg p-3">
                                  <span className="text-xs font-medium text-amber-600">⚡ Триггеры решений</span>
                                  <p className="text-sm text-amber-800">{selectedAvatar.decision_triggers}</p>
                                </div>
                              )}
                              {selectedAvatar.brand_trust && (
                                <div className="bg-indigo-50 rounded-lg p-3">
                                  <span className="text-xs font-medium text-indigo-600">🤝 Доверие к бренду</span>
                                  <p className="text-sm text-indigo-800">{selectedAvatar.brand_trust}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                        
                        {/* Каналы */}
                        {selectedAvatar.consumption_channels && (
                          <div>
                            <h4 className="text-sm font-medium text-slate-700 mb-2">📱 Каналы</h4>
                            <p className="text-sm text-slate-600">{selectedAvatar.consumption_channels}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl p-12 border text-center h-full flex flex-col items-center justify-center">
                      <div className="text-4xl mb-2">👆</div>
                      <p className="text-slate-500">Выберите аватар из списка слева</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* ===== ПО СЕГМЕНТАМ ===== */}
        {activeTab === 'generate-segments' && (
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">🎯 Генерация по сегментам</h2>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Бизнес</label>
                <select 
                  value={selectedBusinessId} 
                  onChange={(e) => { 
                    setSelectedBusinessId(e.target.value); 
                    setSelectedProductId(''); 
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">— Выберите —</option>
                  {businesses.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Продукт</label>
                <select 
                  value={selectedProductId} 
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white" 
                  disabled={!selectedBusinessId}
                >
                  <option value="">— Все продукты —</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.is_main ? '⭐' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Аватаров на сегмент</label>
                <select 
                  value={avatarsPerSegment} 
                  onChange={(e) => setAvatarsPerSegment(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {[1,2,3,4,5].map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>

            {segments.length > 0 && (
              <>
                <h3 className="font-medium text-slate-700 mb-3">Выберите сегменты:</h3>
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {segments.map(s => (
                    <div 
                      key={s.id} 
                      onClick={() => toggleSegment(s.id)}
                      className={`p-4 rounded-lg border-2 cursor-pointer ${s.selected ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-slate-300'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded border flex items-center justify-center ${s.selected ? 'bg-blue-500 border-blue-500' : 'border-slate-300'}`}>
                          {s.selected && <span className="text-white text-xs">✓</span>}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-slate-800">{s.name}</h4>
                          <p className="text-sm text-slate-500 line-clamp-1">{s.description}</p>
                          {s.product_name && (
                            <span className="text-xs text-blue-600">📦 {s.product_name}</span>
                          )}
                        </div>
                        <span className="text-xs text-slate-400">👤 {s.avatar_count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <button 
              onClick={handleGenerateBySegments} 
              disabled={generating || !selectedBusinessId || segments.filter(s => s.selected).length === 0}
              className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generating ? (
                <span className="flex items-center justify-center">
                  <span className="animate-spin mr-2">⚙️</span> Генерирую...
                </span>
              ) : (
                `🚀 Создать ${segments.filter(s => s.selected).length * avatarsPerSegment} аватаров`
              )}
            </button>
          </div>
        )}

        {/* ===== БАЗОВАЯ ===== */}
        {activeTab === 'generate-basic' && (
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">🎲 Базовая генерация</h2>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Бизнес *</label>
                <select 
                  value={basicBusinessId} 
                  onChange={(e) => { 
                    setBasicBusinessId(e.target.value); 
                    setBasicProductId(''); 
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">— Выберите —</option>
                  {businesses.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Продукт</label>
                <select 
                  value={basicProductId} 
                  onChange={(e) => setBasicProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white" 
                  disabled={!basicBusinessId}
                >
                  <option value="">— Любой —</option>
                  {basicProducts.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.is_main ? '⭐' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Пол</label>
                <select 
                  value={basicGender} 
                  onChange={(e) => setBasicGender(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">Любой</option>
                  <option value="мужской">Мужской</option>
                  <option value="женский">Женский</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Возраст</label>
                <select 
                  value={basicAgeRange} 
                  onChange={(e) => setBasicAgeRange(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="18-24">18-24</option>
                  <option value="25-34">25-34</option>
                  <option value="35-44">35-44</option>
                  <option value="45-54">45-54</option>
                  <option value="55+">55+</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Город</label>
                <input 
                  type="text" 
                  value={basicCity} 
                  onChange={(e) => setBasicCity(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg" 
                  placeholder="Москва" 
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Профессия</label>
                <input 
                  type="text" 
                  value={basicProfession} 
                  onChange={(e) => setBasicProfession(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg" 
                  placeholder="Любая" 
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Количество</label>
                <select 
                  value={basicCount} 
                  onChange={(e) => setBasicCount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {[1,2,3,4,5].map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>
            <button 
              onClick={handleGenerateBasic} 
              disabled={generating || !basicBusinessId}
              className="w-full py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generating ? (
                <span className="flex items-center justify-center">
                  <span className="animate-spin mr-2">⚙️</span> Генерирую...
                </span>
              ) : (
                `🎲 Создать ${basicCount} аватаров`
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}