import { useState, useEffect } from 'react';
import { DeleteButton, ClearAllButton } from './DeleteButtons';
import { api } from '../utils/api';

interface Business {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  is_main: boolean;
}

interface Avatar {
  id: string;
  name: string;
  profession: string;
  age: number;
  segment: string;
  segment_name?: string;
  gender: string;
  income: string;
  pains: string;
  values: string;
  motivations: string;
  buying_behavior: string;
  interests: string;
  has_thought_data: boolean;
}

interface Offer {
  id: string;
  profile_id: string;
  profile_name: string;
  business_id?: string;
  product_id?: string;
  name: string;
  text: string;
  price: string;
  source?: string;           // 'database' | 'utp'
  offer_type?: string;       // 'base' | 'improved'
  parent_offer_id?: string;  // ID родительского оффера
  parent_offer_name?: string;
  iteration?: number;
  model_used?: string;
}

interface Psychotype {
  key: string;
  name: string;
  description: string;
}

interface TestResult {
  avatar_id: string;
  avatar_name: string;
  avatar_profession: string;
  psychotype: string;
  score: number;
  score_price: number;
  score_trust: number;
  score_value: number;
  reaction: string;
  detailed_response: string;
  likes: string[];
  concerns: string[];
  objections: string[];
  would_buy: boolean;
  buy_probability: string;
  main_blocker: string;
  needs_for_decision: string;
  status: string;
}

interface TestSummary {
  total: number;
  avg_score: number;
  would_buy_count: number;
  would_buy_percent: number;
  objections: Record<string, number>;
  status_counts: Record<string, number>;
}

interface ImprovedOffer {
  offer_name: string;
  offer_text?: string;
  headline?: string;
  key_changes?: string[];
  closed_objections?: string[];
  expected_improvement?: string;
  improvements_summary?: string;
  target_objection?: string;
  iteration?: number;
  structure?: {
    attention?: { headline?: string };
    interest?: { problem_amplification?: string };
    desire?: { benefits?: string[]; transformation?: string };
    action?: { cta?: string; offer_details?: any; guarantees?: string[] };
  };
}

export default function Experiments() {
  const [activeTab, setActiveTab] = useState<'setup' | 'results' | 'improve'>('setup');
  
  // Фильтры: Бизнес → Продукт
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  
  // Setup state
  const [offers, setOffers] = useState<Offer[]>([]);
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [psychotypes, setPsychotypes] = useState<Psychotype[]>([]);
  
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [selectedAvatarIds, setSelectedAvatarIds] = useState<string[]>([]);
  const [selectedPsychotypes, setSelectedPsychotypes] = useState<string[]>(['Базовый']);
  const [useThought, setUseThought] = useState(true);  // THOUGHT-граф
  const [selectedModel, setSelectedModel] = useState('AIDA');  // Модель копирайтинга
  
  // Фильтры аватаров
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [incomeFilter, setIncomeFilter] = useState<string>('all');
  const [segmentFilter, setSegmentFilter] = useState<string>('all');
  const [expandedAvatars, setExpandedAvatars] = useState<Set<string>>(new Set());
  
  // Форма создания оффера
  const [newOfferName, setNewOfferName] = useState('');
  const [newOfferText, setNewOfferText] = useState('');
  const [newOfferPrice, setNewOfferPrice] = useState('');
  const [savingOffer, setSavingOffer] = useState(false);
  
  // Test state
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [summary, setSummary] = useState<TestSummary | null>(null);
  
  // Improve state
  const [improving, setImproving] = useState(false);
  const [improvedOffer, setImprovedOffer] = useState<ImprovedOffer | null>(null);
  const [improvedOffersList, setImprovedOffersList] = useState<any[]>([]);
  
  // Expanded rows state
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  useEffect(() => {
    fetchBusinesses();
    fetchPsychotypes();
    fetchImprovedOffers();
  }, []);

  useEffect(() => {
    if (selectedBusinessId) {
      fetchProducts();
    } else {
      setProducts([]); setSelectedProductId('');
    }
  }, [selectedBusinessId]);

  useEffect(() => {
    fetchOffers();
    fetchAvatars();
    fetchImprovedOffers();
  }, [selectedBusinessId, selectedProductId]);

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
      const main = data.find((p: Product) => p.is_main) || data[0];
      setSelectedProductId(main?.id || '');
    } catch (err) { console.error(err); setProducts([]); }
  };

  const fetchOffers = async () => {
    try {
      let url = '/api/experiments/offers';
      const params = new URLSearchParams();
      if (selectedBusinessId) params.append('business_id', selectedBusinessId);
      if (selectedProductId) params.append('product_id', selectedProductId);
      if (params.toString()) url += `?${params.toString()}`;
      
      const data = await api.get(url);
      setOffers(data);
    } catch (error) {
      console.error('Error fetching offers:', error);
    }
  };

  const fetchAvatars = async () => {
    try {
      let url = '/api/avatars/list';
      const params = new URLSearchParams();
      if (selectedBusinessId) params.append('business_id', selectedBusinessId);
      if (selectedProductId) params.append('product_id', selectedProductId);
      if (params.toString()) url += `?${params.toString()}`;
      
      const data = await api.get(url);
      setAvatars(data);
    } catch (error) {
      console.error('Error fetching avatars:', error);
    }
  };

  const fetchPsychotypes = async () => {
    try {
      const data = await api.get('/api/experiments/psychotypes');
      setPsychotypes(data);
    } catch (error) {
      console.error('Error fetching psychotypes:', error);
    }
  };

  const fetchImprovedOffers = async () => {
    try {
      let url = '/api/experiments/improved-offers';
      const params = new URLSearchParams();
      if (selectedBusinessId) params.append('business_id', selectedBusinessId);
      if (selectedProductId) params.append('product_id', selectedProductId);
      if (params.toString()) url += `?${params.toString()}`;
      
      const data = await api.get(url);
      setImprovedOffersList(data);
    } catch (error) {
      console.error('Error fetching improved offers:', error);
    }
  };

  const toggleAvatar = (avatarId: string) => {
    setSelectedAvatarIds(prev =>
      prev.includes(avatarId)
        ? prev.filter(id => id !== avatarId)
        : [...prev, avatarId]
    );
  };

  const togglePsychotype = (key: string) => {
    setSelectedPsychotypes(prev =>
      prev.includes(key)
        ? prev.filter(k => k !== key)
        : [...prev, key]
    );
  };

  const selectAllAvatars = () => {
    setSelectedAvatarIds(filteredAvatars.map(a => a.id));
  };

  const deselectAllAvatars = () => {
    setSelectedAvatarIds([]);
  };

  const toggleAvatarExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedAvatars(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Фильтрация аватаров
  const filteredAvatars = avatars.filter(avatar => {
    if (genderFilter !== 'all' && avatar.gender !== genderFilter) return false;
    if (incomeFilter !== 'all' && avatar.income !== incomeFilter) return false;
    if (segmentFilter !== 'all' && avatar.segment !== segmentFilter) return false;
    return true;
  });

  // Уникальные значения для фильтров
  const uniqueGenders = Array.from(new Set(avatars.map(a => a.gender).filter(Boolean)));
  const uniqueIncomes = Array.from(new Set(avatars.map(a => a.income).filter(Boolean)));
  const uniqueSegments = Array.from(new Set(avatars.map(a => a.segment).filter(Boolean)));

  const handleSaveOffer = async () => {
    if (!newOfferName.trim() || !newOfferText.trim()) {
      window.alert('Заполните название и описание оффера');
      return;
    }

    setSavingOffer(true);

    try {
      const data = await api.post('/api/experiments/offers', {
        name: newOfferName,
        text: newOfferText,
        price: newOfferPrice,
        business_id: selectedBusinessId,
        product_id: selectedProductId,
      });

      if (data.success) {
        // Обновляем список офферов
        await fetchOffers();
        // Очищаем форму
        setNewOfferName('');
        setNewOfferText('');
        setNewOfferPrice('');
        window.alert('Оффер сохранён!');
      } else {
        window.alert('Ошибка: ' + (data.error || 'Неизвестная ошибка'));
      }
    } catch (error) {
      console.error('Error saving offer:', error);
      window.alert('Ошибка сохранения оффера');
    } finally {
      setSavingOffer(false);
    }
  };

  const handleRunTest = async () => {
    if (!selectedOffer || selectedAvatarIds.length === 0) {
      window.alert('Выберите оффер и хотя бы одного аватара');
      return;
    }

    setTesting(true);
    setResults([]);
    setSummary(null);
    setActiveTab('results');

    try {
      const data = await api.post('/api/experiments/run-test', {
        offer_id: selectedOffer.id,
        offer_text: selectedOffer.text,
        offer_price: selectedOffer.price,
        avatar_ids: selectedAvatarIds,
        psychotypes: selectedPsychotypes.length > 0 ? selectedPsychotypes : ['Базовый'],
        use_thought: useThought,
      });

      if (data.success) {
        setResults(data.results);
        setSummary(data.summary);
      } else {
        window.alert('Ошибка тестирования: ' + (data.error || 'Неизвестная ошибка'));
      }
    } catch (error) {
      console.error('Error running test:', error);
      window.alert('Ошибка тестирования');
    } finally {
      setTesting(false);
    }
  };

  const handleImprove = async () => {
    if (!results.length || !summary || !selectedOffer) {
      window.alert('Сначала запустите тестирование');
      return;
    }

    setImproving(true);
    setActiveTab('improve');

    try {
      const data = await api.post('/api/experiments/improve-offer', {
        test_results: {
          offer_text: selectedOffer.text,
          offer_price: selectedOffer.price,
          results,
          summary,
        },
        model: selectedModel,
        // Передаём связи для сохранения
        offer_id: selectedOffer.id,
        business_id: selectedBusinessId || selectedOffer.business_id,
        product_id: selectedProductId || selectedOffer.product_id,
      });

      if (data.success) {
        setImprovedOffer(data.improved_offer);
        // Обновляем список улучшенных офферов
        fetchImprovedOffers();
        // Обновляем список офферов (там появится новый для теста)
        fetchOffers();
      } else {
        window.alert('Ошибка улучшения: ' + (data.error || 'Неизвестная ошибка'));
      }
    } catch (error) {
      console.error('Error improving:', error);
      window.alert('Ошибка улучшения оффера');
    } finally {
      setImproving(false);
    }
  };

  const handleTestImproved = async (offerId: string) => {
    try {
      const data = await api.post(`/api/experiments/test-improved/${offerId}`, {});
      
      if (data.success) {
        setSelectedOffer({
          id: data.offer_id,
          profile_id: '',
          profile_name: 'Улучшенный',
          name: data.name,
          text: data.text,
          price: data.price,
        });
        setActiveTab('setup');
      } else {
        window.alert('Ошибка: ' + (data.error || 'Не удалось подготовить оффер'));
      }
    } catch (error) {
      console.error('Error:', error);
      window.alert('Ошибка подготовки оффера');
    }
  };

  const getScoreColor = (score: number): string => {
    if (score >= 8) return 'text-green-600 bg-green-100';
    if (score >= 6) return 'text-blue-600 bg-blue-100';
    if (score >= 4) return 'text-orange-600 bg-orange-100';
    return 'text-red-600 bg-red-100';
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'Готов купить': return 'bg-green-100 text-green-700';
      case 'Заинтересован': return 'bg-blue-100 text-blue-700';
      case 'Сомневается': return 'bg-orange-100 text-orange-700';
      default: return 'bg-red-100 text-red-700';
    }
  };

  const toggleRow = (index: number) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const totalTests = selectedAvatarIds.length * selectedPsychotypes.length;
  const selectedProduct = products.find(p => p.id === selectedProductId);

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-800">🧪 Синтетическое тестирование</h1>
        <p className="text-sm text-slate-500">Тестируйте офферы на виртуальных аватарах с разными психотипами</p>
      </div>

      {/* Фильтры: Бизнес → Продукт */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 mb-6">
        <div className="flex items-end gap-4">
          <div className="flex-1">
            <label className="text-sm font-medium text-slate-700 block mb-2">Бизнес-профиль</label>
            <select value={selectedBusinessId} onChange={(e) => { setSelectedBusinessId(e.target.value); setSelectedProductId(''); setSelectedAvatarIds([]); }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
              <option value="">— Все —</option>
              {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium text-slate-700 block mb-2">Продукт</label>
            <select value={selectedProductId} onChange={(e) => { setSelectedProductId(e.target.value); setSelectedAvatarIds([]); }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white" disabled={!selectedBusinessId || products.length === 0}>
              <option value="">— Все продукты —</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} {p.is_main ? '⭐' : ''}</option>)}
            </select>
          </div>
          <div className="text-sm text-slate-500">
            👥 Аватаров: <span className="font-bold">{avatars.length}</span> | 📄 Офферов: <span className="font-bold">{offers.length}</span>
          </div>
        </div>
        {selectedProduct && (
          <div className="mt-3 text-sm text-blue-600">📦 {selectedProduct.name}</div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('setup')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'setup'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          ⚙️ Настройка теста
        </button>
        <button
          onClick={() => setActiveTab('results')}
          disabled={!results.length}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'results'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 disabled:opacity-50'
          }`}
        >
          📊 Результаты {results.length > 0 && `(${results.length})`}
        </button>
        <button
          onClick={() => setActiveTab('improve')}
          disabled={!results.length}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'improve'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 disabled:opacity-50'
          }`}
        >
          ✨ Улучшение
        </button>
      </div>

      {activeTab === 'setup' && (
        <div className="space-y-6">
          {/* Создание оффера */}
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <h2 className="font-medium text-slate-800 mb-3">📝 Создать оффер для быстрого теста</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="text-sm text-slate-600 block mb-1">Название</label>
                <input
                  type="text"
                  value={newOfferName}
                  onChange={(e) => setNewOfferName(e.target.value)}
                  placeholder="Курс по маркетингу"
                  className="w-full px-3 py-2 border border-slate-200 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-sm text-slate-600 block mb-1">Цена</label>
                <input
                  type="text"
                  value={newOfferPrice}
                  onChange={(e) => setNewOfferPrice(e.target.value)}
                  placeholder="9 900 ₽"
                  className="w-full px-3 py-2 border border-slate-200 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={handleSaveOffer}
                  disabled={savingOffer || !newOfferName.trim() || !newOfferText.trim()}
                  className="w-full px-4 py-2 bg-green-600 text-white rounded font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {savingOffer ? '💾 Сохраняем...' : '💾 Сохранить оффер'}
                </button>
              </div>
            </div>
            
            <div>
              <label className="text-sm text-slate-600 block mb-1">Описание оффера</label>
              <textarea
                value={newOfferText}
                onChange={(e) => setNewOfferText(e.target.value)}
                placeholder="Научитесь привлекать клиентов за 30 дней. Практический курс с гарантией результата..."
                rows={3}
                className="w-full px-3 py-2 border border-slate-200 rounded focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Выбор оффера из списка - две колонки */}
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <h2 className="font-medium text-slate-800 mb-3">📋 Выберите оффер для тестирования</h2>
            
            {offers.length === 0 ? (
              <p className="text-sm text-slate-500">
                Нет сохранённых офферов. Создайте новый выше или сгенерируйте в разделе УТП.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {/* Колонка: Базовые офферы */}
                <div>
                  <h3 className="text-sm font-medium text-slate-600 mb-2 flex items-center gap-2">
                    📄 Базовые офферы
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                      {offers.filter(o => o.offer_type !== 'improved').length}
                    </span>
                  </h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {offers
                      .filter(o => o.offer_type !== 'improved')
                      .map(offer => (
                        <div
                          key={offer.id}
                          className={`p-3 rounded-lg border-2 transition-colors ${
                            selectedOffer?.id === offer.id
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div 
                              className="flex items-center gap-2 flex-1 cursor-pointer"
                              onClick={() => setSelectedOffer(offer)}
                            >
                              <span className={`text-xs px-2 py-0.5 rounded ${
                                offer.source === 'database' 
                                  ? 'bg-green-100 text-green-700' 
                                  : 'bg-blue-100 text-blue-700'
                              }`}>
                                {offer.source === 'database' ? '🎯 Тест' : '📊 УТП'}
                              </span>
                              <span className="font-medium text-slate-800 truncate">{offer.name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-slate-600">{offer.price}</span>
                              {offer.source === 'database' && !offer.id.includes('_offer_') && (
                                <DeleteButton 
                                  entityType="offers" 
                                  entityId={offer.id}
                                  entityName={offer.name}
                                  onDeleted={fetchOffers}
                                />
                              )}
                            </div>
                          </div>
                          <p 
                            className="text-sm text-slate-600 mt-1 line-clamp-2 cursor-pointer"
                            onClick={() => setSelectedOffer(offer)}
                          >
                            {offer.text}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
                
                {/* Колонка: Улучшенные офферы */}
                <div>
                  <h3 className="text-sm font-medium text-slate-600 mb-2 flex items-center gap-2">
                    ✨ Улучшенные офферы
                    <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
                      {offers.filter(o => o.offer_type === 'improved').length}
                    </span>
                  </h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {offers
                      .filter(o => o.offer_type === 'improved')
                      .map(offer => (
                        <div
                          key={offer.id}
                          className={`p-3 rounded-lg border-2 transition-colors ${
                            selectedOffer?.id === offer.id
                              ? 'border-purple-500 bg-purple-50'
                              : 'border-slate-200 hover:border-purple-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div 
                              className="flex items-center gap-2 flex-1 cursor-pointer"
                              onClick={() => setSelectedOffer(offer)}
                            >
                              <span className="text-xs px-2 py-0.5 rounded bg-purple-100 text-purple-700">
                                ✨ v{offer.iteration || 1}
                              </span>
                              <span className="font-medium text-slate-800 truncate">{offer.name}</span>
                              {offer.model_used && (
                                <span className="text-xs px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded">
                                  {offer.model_used}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-slate-600">{offer.price}</span>
                              <DeleteButton 
                                entityType="offers" 
                                entityId={offer.id}
                                entityName={offer.name}
                                onDeleted={fetchOffers}
                              />
                            </div>
                          </div>
                          {offer.parent_offer_name && (
                            <div className="text-xs text-purple-600 mt-1">
                              ← Улучшение: {offer.parent_offer_name}
                            </div>
                          )}
                          <p 
                            className="text-sm text-slate-600 mt-1 line-clamp-2 cursor-pointer"
                            onClick={() => setSelectedOffer(offer)}
                          >
                            {offer.text}
                          </p>
                        </div>
                      ))}
                    {offers.filter(o => o.offer_type === 'improved').length === 0 && (
                      <p className="text-sm text-slate-400 italic p-3 bg-slate-50 rounded">
                        Улучшенные офферы появятся после тестирования и нажатия "Улучшить"
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Выбор аватаров */}
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-medium text-slate-800">👥 Выберите аватаров</h2>
              <div className="flex gap-2">
                <button onClick={selectAllAvatars} className="text-xs text-blue-600 hover:underline">
                  Выбрать всех ({filteredAvatars.length})
                </button>
                <button onClick={deselectAllAvatars} className="text-xs text-slate-500 hover:underline">
                  Снять выбор
                </button>
              </div>
            </div>

            {/* Фильтры */}
            <div className="flex flex-wrap gap-3 mb-4 p-3 bg-slate-50 rounded-lg">
              <div>
                <label className="text-xs text-slate-500 block mb-1">Пол</label>
                <select
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value)}
                  className="text-sm border border-slate-200 rounded px-2 py-1 bg-white"
                >
                  <option value="all">Все</option>
                  {uniqueGenders.map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Доход</label>
                <select
                  value={incomeFilter}
                  onChange={(e) => setIncomeFilter(e.target.value)}
                  className="text-sm border border-slate-200 rounded px-2 py-1 bg-white"
                >
                  <option value="all">Все</option>
                  {uniqueIncomes.map(i => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Сегмент</label>
                <select
                  value={segmentFilter}
                  onChange={(e) => setSegmentFilter(e.target.value)}
                  className="text-sm border border-slate-200 rounded px-2 py-1 bg-white"
                >
                  <option value="all">Все</option>
                  {uniqueSegments.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => {
                    setGenderFilter('all');
                    setIncomeFilter('all');
                    setSegmentFilter('all');
                  }}
                  className="text-xs text-slate-500 hover:text-slate-700 px-2 py-1"
                >
                  Сбросить фильтры
                </button>
              </div>
            </div>
            
            {avatars.length === 0 ? (
              <p className="text-sm text-amber-600">
                ⚠️ Нет аватаров. Создайте аватаров в разделе "Персоны и ЦА → Аватары"
              </p>
            ) : filteredAvatars.length === 0 ? (
              <p className="text-sm text-amber-600">
                ⚠️ Нет аватаров по выбранным фильтрам
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredAvatars.map(avatar => (
                  <div
                    key={avatar.id}
                    className={`rounded-lg border-2 transition-colors ${
                      selectedAvatarIds.includes(avatar.id)
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* Основная строка */}
                    <div
                      onClick={() => toggleAvatar(avatar.id)}
                      className="p-3 cursor-pointer flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={selectedAvatarIds.includes(avatar.id)}
                          onChange={() => {}}
                          className="rounded"
                        />
                        <div>
                          <div className="font-medium text-slate-800 text-sm flex items-center gap-2">
                            {avatar.name}
                            {avatar.gender && (
                              <span className="text-xs">{avatar.gender === 'Мужской' ? '👨' : '👩'}</span>
                            )}
                            {avatar.has_thought_data && (
                              <span className="text-xs px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded">🧠</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            {avatar.profession}, {avatar.age} лет
                            {avatar.income && ` • ${avatar.income}`}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {avatar.segment && (
                          <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                            {avatar.segment}
                          </span>
                        )}
                        <button
                          onClick={(e) => toggleAvatarExpand(avatar.id, e)}
                          className="text-slate-400 hover:text-slate-600 p-1"
                        >
                          <span className={`inline-block transition-transform ${expandedAvatars.has(avatar.id) ? 'rotate-180' : ''}`}>
                            ▼
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Раскрытая информация */}
                    {expandedAvatars.has(avatar.id) && (
                      <div className="px-3 pb-3 border-t border-slate-200 bg-slate-50">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                          {avatar.pains && (
                            <div className="bg-red-50 p-2 rounded border border-red-100">
                              <div className="text-xs font-medium text-red-700 mb-1">😰 Боли</div>
                              <div className="text-xs text-red-600">{avatar.pains}</div>
                            </div>
                          )}
                          {avatar.values && (
                            <div className="bg-green-50 p-2 rounded border border-green-100">
                              <div className="text-xs font-medium text-green-700 mb-1">💎 Ценности</div>
                              <div className="text-xs text-green-600">{avatar.values}</div>
                            </div>
                          )}
                          {avatar.motivations && (
                            <div className="bg-blue-50 p-2 rounded border border-blue-100">
                              <div className="text-xs font-medium text-blue-700 mb-1">🎯 Мотивации</div>
                              <div className="text-xs text-blue-600">{avatar.motivations}</div>
                            </div>
                          )}
                          {avatar.buying_behavior && (
                            <div className="bg-purple-50 p-2 rounded border border-purple-100">
                              <div className="text-xs font-medium text-purple-700 mb-1">🛒 Покупательское поведение</div>
                              <div className="text-xs text-purple-600">{avatar.buying_behavior}</div>
                            </div>
                          )}
                          {avatar.interests && (
                            <div className="bg-orange-50 p-2 rounded border border-orange-100 md:col-span-2">
                              <div className="text-xs font-medium text-orange-700 mb-1">⭐ Интересы</div>
                              <div className="text-xs text-orange-600">{avatar.interests}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            <p className="text-sm text-slate-500 mt-2">
              Выбрано: {selectedAvatarIds.length} из {filteredAvatars.length} аватаров
              {filteredAvatars.length !== avatars.length && (
                <span className="text-slate-400"> (всего {avatars.length})</span>
              )}
            </p>
          </div>

          {/* Выбор психотипов */}
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <h2 className="font-medium text-slate-800 mb-3">🎭 Психотипы (модификаторы Big5)</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {psychotypes.map(pt => (
                <div
                  key={pt.key}
                  onClick={() => togglePsychotype(pt.key)}
                  className={`p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                    selectedPsychotypes.includes(pt.key)
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedPsychotypes.includes(pt.key)}
                      onChange={() => {}}
                      className="rounded"
                    />
                    <div>
                      <div className="font-medium text-slate-800 text-sm">{pt.name}</div>
                      <div className="text-xs text-slate-500">{pt.description}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* THOUGHT-граф */}
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-medium text-slate-800">🧠 THOUGHT-граф (глубинное мышление)</h2>
                <p className="text-sm text-slate-500">
                  Использует страхи, ценности и внутренние конфликты аватаров для более глубоких ответов
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={useThought}
                  onChange={(e) => setUseThought(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>
          </div>

          {/* Сводка и запуск */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-medium text-slate-800">🧪 Запуск тестирования</h2>
                <p className="text-sm text-slate-600">
                  {selectedOffer ? `Оффер: ${selectedOffer.name}` : 'Оффер не выбран'} • 
                  {selectedAvatarIds.length} аватаров × {selectedPsychotypes.length} психотипов = 
                  <span className="font-bold text-blue-600"> {totalTests} тестов</span>
                </p>
              </div>
              
              <button
                onClick={handleRunTest}
                disabled={!selectedOffer || selectedAvatarIds.length === 0 || testing}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {testing ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin">⏳</span> Тестирование...
                  </span>
                ) : (
                  '🚀 Запустить тест'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'results' && (
        <div className="space-y-6">
          {testing ? (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4 animate-pulse">🧪</div>
              <p className="text-slate-600">Тестируем оффер на {totalTests} комбинациях...</p>
              <p className="text-sm text-slate-400 mt-2">Это может занять минуту</p>
            </div>
          ) : summary ? (
            <>
              {/* Сводка */}
              <div className="grid grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-lg border border-slate-200 text-center">
                  <div className={`text-3xl font-bold ${getScoreColor(summary.avg_score).split(' ')[0]}`}>
                    {summary.avg_score}
                  </div>
                  <div className="text-sm text-slate-500">Средний балл</div>
                </div>
                <div className="bg-white p-4 rounded-lg border border-slate-200 text-center">
                  <div className="text-3xl font-bold text-green-600">{summary.would_buy_percent}%</div>
                  <div className="text-sm text-slate-500">Готовы купить</div>
                </div>
                <div className="bg-white p-4 rounded-lg border border-slate-200 text-center">
                  <div className="text-3xl font-bold text-blue-600">{summary.total}</div>
                  <div className="text-sm text-slate-500">Всего тестов</div>
                </div>
                <div className="bg-white p-4 rounded-lg border border-slate-200 text-center">
                  <div className="text-3xl font-bold text-orange-600">
                    {Object.keys(summary.objections).length}
                  </div>
                  <div className="text-sm text-slate-500">Типов возражений</div>
                </div>
              </div>

              {/* Топ возражений */}
              {Object.keys(summary.objections).length > 0 && (
                <div className="bg-white p-4 rounded-lg border border-slate-200">
                  <h2 className="font-medium text-slate-800 mb-3">⚠️ Главные возражения</h2>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(summary.objections).map(([obj, count]) => (
                      <span
                        key={obj}
                        className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm"
                      >
                        {obj}: {count}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Детальные результаты */}
              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-slate-200">
                  <h2 className="font-medium text-slate-800">
                    📊 Детальные результаты <span className="text-sm font-normal text-slate-500">(кликните на строку для подробностей)</span>
                  </h2>
                  <ClearAllButton 
                    entityType="experiments" 
                    entityLabel="эксперименты"
                    onCleared={() => {
                      setResults([]);
                      setSummary(null);
                    }}
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="w-8 p-3"></th>
                        <th className="text-left p-3 text-sm font-medium text-slate-600">Аватар</th>
                        <th className="text-left p-3 text-sm font-medium text-slate-600">Психотип</th>
                        <th className="text-center p-3 text-sm font-medium text-slate-600">Балл</th>
                        <th className="text-center p-3 text-sm font-medium text-slate-600">💰</th>
                        <th className="text-center p-3 text-sm font-medium text-slate-600">🤝</th>
                        <th className="text-center p-3 text-sm font-medium text-slate-600">💎</th>
                        <th className="text-left p-3 text-sm font-medium text-slate-600">Реакция</th>
                        <th className="text-center p-3 text-sm font-medium text-slate-600">Статус</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((r, i) => (
                        <>
                          <tr 
                            key={`row-${i}`} 
                            onClick={() => toggleRow(i)}
                            className={`border-t border-slate-100 cursor-pointer transition-colors ${
                              expandedRows.has(i) ? 'bg-blue-50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="p-3 text-center">
                              <span className={`transition-transform inline-block ${expandedRows.has(i) ? 'rotate-90' : ''}`}>
                                ▶
                              </span>
                            </td>
                            <td className="p-3">
                              <div className="font-medium text-slate-800 text-sm">{r.avatar_name}</div>
                              <div className="text-xs text-slate-500">{r.avatar_profession}</div>
                            </td>
                            <td className="p-3 text-sm text-slate-600">{r.psychotype}</td>
                            <td className="p-3 text-center">
                              <span className={`px-2 py-1 rounded font-bold ${getScoreColor(r.score)}`}>
                                {r.score}
                              </span>
                            </td>
                            <td className="p-3 text-center text-sm">{r.score_price}</td>
                            <td className="p-3 text-center text-sm">{r.score_trust}</td>
                            <td className="p-3 text-center text-sm">{r.score_value}</td>
                            <td className="p-3 text-sm text-slate-600 max-w-xs truncate">
                              {r.reaction}
                            </td>
                            <td className="p-3 text-center">
                              <span className={`px-2 py-1 rounded text-xs ${getStatusColor(r.status)}`}>
                                {r.status}
                              </span>
                            </td>
                          </tr>
                          {expandedRows.has(i) && (
                            <tr key={`detail-${i}`} className="bg-slate-50">
                              <td colSpan={9} className="p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {/* Полный ответ */}
                                  <div className="bg-white p-4 rounded-lg border border-slate-200 md:col-span-2">
                                    <h4 className="font-medium text-slate-700 mb-2">💬 Полный ответ аватара</h4>
                                    <div className="text-sm text-slate-600 whitespace-pre-wrap bg-slate-50 p-3 rounded max-h-64 overflow-y-auto">
                                      {r.detailed_response || r.reaction || 'Нет данных'}
                                    </div>
                                  </div>
                                  
                                  {/* Детали - левая колонка */}
                                  <div className="space-y-3">
                                    {/* Что понравилось */}
                                    {r.likes && r.likes.length > 0 && (
                                      <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                                        <h4 className="font-medium text-green-700 text-sm mb-1">✅ Что понравилось</h4>
                                        <ul className="text-sm text-green-600">
                                          {r.likes.map((like, j) => (
                                            <li key={j}>• {like}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                    
                                    {/* Сомнения */}
                                    {r.concerns && r.concerns.length > 0 && (
                                      <div className="bg-orange-50 p-3 rounded-lg border border-orange-200">
                                        <h4 className="font-medium text-orange-700 text-sm mb-1">🤔 Сомнения</h4>
                                        <ul className="text-sm text-orange-600">
                                          {r.concerns.map((concern, j) => (
                                            <li key={j}>• {concern}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                    
                                    {/* Возражения */}
                                    {r.objections && r.objections.length > 0 && (
                                      <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                                        <h4 className="font-medium text-red-700 text-sm mb-1">⚠️ Возражения</h4>
                                        <div className="flex flex-wrap gap-1">
                                          {r.objections.map((obj, j) => (
                                            <span key={j} className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs">
                                              {obj}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  {/* Детали - правая колонка */}
                                  <div className="space-y-3">
                                    {/* Блокер и что нужно */}
                                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                                      <div className="space-y-2 text-sm">
                                        <div>
                                          <span className="text-blue-700 font-medium">🚫 Главный блокер:</span>
                                          <p className="text-blue-600">{r.main_blocker || '—'}</p>
                                        </div>
                                        <div>
                                          <span className="text-blue-700 font-medium">🎯 Что нужно для решения:</span>
                                          <p className="text-blue-600">{r.needs_for_decision || '—'}</p>
                                        </div>
                                      </div>
                                    </div>
                                    
                                    {/* Вероятность покупки */}
                                    <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
                                      <div className="flex items-center justify-between">
                                        <span className={`px-3 py-1 rounded-full font-medium text-sm ${
                                          r.would_buy ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                          {r.would_buy ? '✅ Готов купить' : '❌ Не готов купить'}
                                        </span>
                                        <span className="text-sm text-purple-700">
                                          Вероятность: <strong>{r.buy_probability}</strong>
                                        </span>
                                      </div>
                                    </div>

                                    {/* Детальные оценки */}
                                    <div className="bg-slate-100 p-3 rounded-lg">
                                      <h4 className="font-medium text-slate-700 text-sm mb-2">📊 Детальные оценки</h4>
                                      <div className="grid grid-cols-3 gap-2 text-center text-sm">
                                        <div>
                                          <div className="text-lg font-bold text-yellow-600">{r.score_price}</div>
                                          <div className="text-xs text-slate-500">💰 Цена</div>
                                        </div>
                                        <div>
                                          <div className="text-lg font-bold text-blue-600">{r.score_trust}</div>
                                          <div className="text-xs text-slate-500">🤝 Доверие</div>
                                        </div>
                                        <div>
                                          <div className="text-lg font-bold text-purple-600">{r.score_value}</div>
                                          <div className="text-xs text-slate-500">💎 Ценность</div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Выбор модели и кнопка улучшения */}
              <div className="bg-gradient-to-r from-purple-50 to-indigo-50 p-4 rounded-lg border border-purple-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-slate-800 mb-2">✨ Улучшить оффер</h3>
                    <div className="flex gap-2">
                      {['AIDA', 'PAS', 'BAB', '4U', 'FAB'].map(model => (
                        <button
                          key={model}
                          onClick={() => setSelectedModel(model)}
                          className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                            selectedModel === model
                              ? 'bg-purple-600 text-white'
                              : 'bg-white text-slate-600 border border-slate-200 hover:border-purple-300'
                          }`}
                        >
                          {model}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={handleImprove}
                    disabled={improving}
                    className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-indigo-700 transition-colors"
                  >
                    {improving ? '⏳ Улучшаем...' : `✨ Улучшить по ${selectedModel}`}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4">📊</div>
              <p className="text-slate-500">Запустите тест чтобы увидеть результаты</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'improve' && (
        <div className="space-y-6">
          {improving ? (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4 animate-pulse">✨</div>
              <p className="text-slate-600">AI анализирует фидбек и улучшает оффер...</p>
            </div>
          ) : improvedOffer ? (
            <>
              {/* Улучшенный оффер */}
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-lg border border-green-200">
                <h2 className="text-lg font-medium text-green-800 mb-2">
                  ✨ {improvedOffer.offer_name}
                </h2>
                <p className="text-xl font-semibold text-slate-800 mb-4">
                  {improvedOffer.headline}
                </p>
                <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-line">
                  {improvedOffer.offer_text}
                </div>
              </div>

              {/* Что изменилось */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-lg border border-slate-200">
                  <h3 className="font-medium text-slate-800 mb-2">🔧 Ключевые изменения</h3>
                  <ul className="space-y-1">
                    {(improvedOffer.key_changes || []).map((change, i) => (
                      <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                        <span className="text-green-500">✓</span> {change}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white p-4 rounded-lg border border-slate-200">
                  <h3 className="font-medium text-slate-800 mb-2">🎯 Закрытые возражения</h3>
                  <div className="flex flex-wrap gap-2">
                    {(improvedOffer.closed_objections || []).map((obj, i) => (
                      <span key={i} className="px-2 py-1 bg-green-100 text-green-700 rounded text-sm">
                        ✓ {obj}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Прогноз */}
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h3 className="font-medium text-blue-800 mb-1">📈 Прогноз улучшения</h3>
                <p className="text-slate-700">{improvedOffer.expected_improvement || improvedOffer.improvements_summary}</p>
              </div>

              {/* Действия */}
              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(improvedOffer.offer_text || JSON.stringify(improvedOffer.structure, null, 2));
                    window.alert('Текст скопирован!');
                  }}
                  className="px-6 py-2 bg-slate-600 text-white rounded-lg font-medium hover:bg-slate-700"
                >
                  📋 Скопировать текст
                </button>
                <button
                  onClick={() => {
                    // Собираем текст из структуры
                    const structure = improvedOffer.structure || {};
                    const textParts = [];
                    if (structure.attention?.headline) textParts.push(structure.attention.headline);
                    if (structure.interest?.problem_amplification) textParts.push(structure.interest.problem_amplification);
                    if (structure.desire?.benefits) textParts.push('✅ ' + structure.desire.benefits.join('\n✅ '));
                    if (structure.action?.cta) textParts.push(structure.action.cta);
                    
                    setSelectedOffer({
                      ...selectedOffer!,
                      name: improvedOffer.offer_name || 'Улучшенный оффер',
                      text: textParts.join('\n\n') || improvedOffer.offer_text || '',
                    });
                    setActiveTab('setup');
                  }}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                >
                  🔄 Протестировать улучшенный
                </button>
              </div>
            </>
          ) : (
            <div className="bg-white p-8 rounded-lg border border-slate-200 text-center">
              <div className="text-5xl mb-4">✨</div>
              <p className="text-slate-500">Сначала запустите тестирование, потом нажмите "Улучшить"</p>
            </div>
          )}

          {/* История улучшенных офферов */}
          {improvedOffersList.length > 0 && (
            <div className="bg-white rounded-lg border border-slate-200">
              <h2 className="font-medium text-slate-800 p-4 border-b border-slate-200">
                📚 История улучшений ({improvedOffersList.length})
              </h2>
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {improvedOffersList.map((offer) => (
                  <div key={offer.id} className="p-4 hover:bg-slate-50">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <span className="font-medium text-slate-800">{offer.name}</span>
                        <span className="text-xs text-slate-400 ml-2">
                          {new Date(offer.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {offer.model_used && (
                          <span className="text-xs px-2 py-0.5 bg-purple-100 text-purple-700 rounded">
                            {offer.model_used}
                          </span>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          offer.status === 'Готов к тесту' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {offer.status}
                        </span>
                      </div>
                    </div>
                    {offer.target_objection && (
                      <p className="text-sm text-slate-500 mb-2">
                        🎯 Закрыто: <span className="text-orange-600">{offer.target_objection}</span>
                      </p>
                    )}
                    {offer.improvements_summary && (
                      <p className="text-sm text-slate-600 mb-2 line-clamp-2">
                        {offer.improvements_summary}
                      </p>
                    )}
                    <button
                      onClick={() => handleTestImproved(offer.id)}
                      className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                    >
                      🔄 Запустить тест →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
