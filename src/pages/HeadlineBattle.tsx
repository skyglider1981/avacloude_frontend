import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface CopywritingFramework {
  id: string;
  name: string;
  description: string;
}

interface GeneratedOffer {
  name: string;
  headline: string;
  subheadline: string;
  bullets: string[];
  framework: string;
  target_pain: string;
  selected?: boolean;
}

interface Avatar {
  id: string;
  name: string;
  age?: number;
  gender?: string;
  occupation?: string;
  profession?: string;
  income?: string;
  segment?: string;
  segment_name?: string;
  pains?: string;
  interests?: string;
  selected?: boolean;
}

interface ScoreDetail {
  avatar_id: string;
  avatar_name: string;
  score: number;
  reaction: string;
  reasoning: string;
  would_click: boolean;
  click_reason: string;
  strengths: string[];
  weaknesses: string[];
}

interface BattleResult {
  name: string;
  headline: string;
  subheadline: string;
  bullets: string[];
  scores: ScoreDetail[];
  total_score: number;
  rank: number;
}

interface SavedBattle {
  id: string;
  product: string;
  headlines_count: number;
  winner: string;
  winner_score: number;
  created_at: string;
}

// Интерактивная круговая диаграмма
function InteractivePieChart({ data, colors }: { 
  data: { label: string; value: number; headline: string }[];
  colors: string[];
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  
  if (data.length === 0) return null;
  
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const size = 180;
  const center = size / 2;
  const radius = 65;
  const hoverRadius = 78;
  
  let currentAngle = -90;
  
  const segments = data.map((d, i) => {
    const angle = (d.value / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle = endAngle;
    
    const isHovered = hoveredIndex === i;
    const r = isHovered ? hoverRadius : radius;
    
    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;
    
    const x1 = center + r * Math.cos(startRad);
    const y1 = center + r * Math.sin(startRad);
    const x2 = center + r * Math.cos(endRad);
    const y2 = center + r * Math.sin(endRad);
    
    const largeArc = angle > 180 ? 1 : 0;
    const path = `M ${center} ${center} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    
    return {
      path,
      color: colors[i % colors.length],
      label: d.label,
      value: d.value,
      headline: d.headline,
      percentage: Math.round((d.value / total) * 100)
    };
  });

  return (
    <div className="relative">
      <svg width={size} height={size} className="mx-auto">
        {segments.map((seg, i) => (
          <path
            key={i}
            d={seg.path}
            fill={seg.color}
            stroke="white"
            strokeWidth="2"
            className="transition-all duration-200 cursor-pointer"
            style={{
              filter: hoveredIndex === i ? 'brightness(1.1) drop-shadow(0 2px 4px rgba(0,0,0,0.2))' : 'none'
            }}
            onMouseEnter={() => setHoveredIndex(i)}
            onMouseLeave={() => setHoveredIndex(null)}
          />
        ))}
        <circle cx={center} cy={center} r="30" fill="white" />
        <text x={center} y={center + 4} textAnchor="middle" className="text-xs font-bold fill-slate-700">
          {total}
        </text>
      </svg>
      
      {hoveredIndex !== null && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full bg-slate-800 text-white px-3 py-2 rounded-lg text-xs max-w-[180px] z-10">
          <div className="font-medium truncate">{segments[hoveredIndex].headline}</div>
          <div className="text-slate-300">{segments[hoveredIndex].value} баллов</div>
        </div>
      )}
      
      <div className="mt-3 space-y-1">
        {segments.map((seg, i) => (
          <div 
            key={i}
            className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer transition-colors ${
              hoveredIndex === i ? 'bg-slate-100' : ''
            }`}
            onMouseEnter={() => setHoveredIndex(i)}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: seg.color }} />
            <span className="text-xs text-slate-600 truncate flex-1">{seg.label}</span>
            <span className="text-xs font-medium text-slate-800">{seg.percentage}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HeadlineBattle() {
  const [activeTab, setActiveTab] = useState<'battle' | 'history'>('battle');
  const [step, setStep] = useState<'setup' | 'select' | 'battle' | 'results'>('setup');
  
  // Форма
  const [product, setProduct] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [seasonContext, setSeasonContext] = useState('');
  const [promo, setPromo] = useState('');
  const [framework, setFramework] = useState('aida');
  const [frameworks, setFrameworks] = useState<CopywritingFramework[]>([]);
  
  // Офферы
  const [generatedOffers, setGeneratedOffers] = useState<GeneratedOffer[]>([]);
  const [generating, setGenerating] = useState(false);
  
  // Аватары
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [loadingAvatars, setLoadingAvatars] = useState(false);
  
  // Баттл
  const [battleResults, setBattleResults] = useState<BattleResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<BattleResult | null>(null);
  const [expandedAvatar, setExpandedAvatar] = useState<string | null>(null);
  
  // История
  const [savedBattles, setSavedBattles] = useState<SavedBattle[]>([]);
  const [expandedBattleId, setExpandedBattleId] = useState<string | null>(null);
  const [battleDetail, setBattleDetail] = useState<any>(null);

  useEffect(() => {
    fetchFrameworks();
    fetchBattles();
    fetchAllAvatars();
  }, []);

  const fetchFrameworks = async () => {
    try {
      const data = await api.get('/api/headlines/frameworks');
      setFrameworks(data);
    } catch (err) {
      console.error('Error fetching frameworks:', err);
      // Fallback - хардкодим если эндпоинт не работает
      setFrameworks([
        { id: 'aida', name: 'AIDA', description: 'Attention → Interest → Desire → Action' },
        { id: 'pas', name: 'PAS', description: 'Problem → Agitate → Solution' },
        { id: '4u', name: '4U', description: 'Useful + Urgent + Unique + Ultra-specific' },
        { id: 'bab', name: 'BAB', description: 'Before → After → Bridge' },
      ]);
    }
  };

  const fetchAllAvatars = async () => {
    console.log('fetchAllAvatars called');
    setLoadingAvatars(true);
    try {
      const data = await api.get('/api/avatars/list');
      console.log('Avatars count:', data?.length);
      if (Array.isArray(data) && data.length > 0) {
        setAvatars(data.map((a: Avatar) => ({ ...a, selected: true })));
      } else {
        setAvatars([]);
      }
    } catch (err) {
      console.error('Error fetching avatars:', err);
    } finally {
      setLoadingAvatars(false);
    }
  };

  const fetchBattles = async () => {
    try {
      const data = await api.get('/api/headlines/battles');
      setSavedBattles(data);
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const handleGenerate = async () => {
    if (!product.trim()) {
      window.alert('Введите продукт');
      return;
    }
    
    setGenerating(true);
    try {
      const data = await api.post('/api/headlines/generate', {
        product,
        price: price || undefined,
        description: description || undefined,
        season_context: seasonContext || undefined,
        promo: promo || undefined,
        framework,
        count: 4
      });
      
      if (data.success) {
        setGeneratedOffers(data.offers.map((o: GeneratedOffer) => ({ ...o, selected: true })));
        // Принудительно загружаем аватары перед переходом
        await fetchAllAvatars();
        setStep('select');
      } else {
        window.alert('Ошибка: ' + data.error);
      }
    } catch (err) {
      window.alert('Ошибка соединения');
    } finally {
      setGenerating(false);
    }
  };

  const toggleOffer = (index: number) => {
    setGeneratedOffers(prev => prev.map((o, i) => 
      i === index ? { ...o, selected: !o.selected } : o
    ));
  };

  const toggleAvatar = (id: string) => {
    setAvatars(prev => prev.map(a => 
      a.id === id ? { ...a, selected: !a.selected } : a
    ));
  };

  const handleStartBattle = async () => {
    const selectedOffers = generatedOffers.filter(o => o.selected);
    const selectedAvatarIds = avatars.filter(a => a.selected).map(a => a.id);
    
    if (selectedOffers.length < 2) {
      window.alert('Выберите минимум 2 оффера');
      return;
    }
    if (selectedAvatarIds.length < 1) {
      window.alert('Выберите минимум 1 аватар');
      return;
    }
    
    setStep('battle');
    
    try {
      const data = await api.post('/api/headlines/battle', {
        product,
        description: description || null,
        offers: selectedOffers.map(o => ({
          name: o.name,
          headline: o.headline,
          subheadline: o.subheadline,
          bullets: o.bullets
        })),
        avatar_ids: selectedAvatarIds
      });
      
      if (data.success) {
        setBattleResults(data.results);
        setSelectedResult(data.results[0] || null);
        setStep('results');
        fetchBattles();
      } else {
        window.alert('Ошибка: ' + data.error);
        setStep('select');
      }
    } catch (err) {
      window.alert('Ошибка соединения');
      setStep('select');
    }
  };

  const handleReset = () => {
    setStep('setup');
    setProduct('');
    setPrice('');
    setDescription('');
    setSeasonContext('');
    setPromo('');
    setGeneratedOffers([]);
    setBattleResults([]);
    setSelectedResult(null);
    setExpandedAvatar(null);
  };

  const getRankEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `${rank}.`;
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return 'bg-green-500';
    if (score >= 55) return 'bg-yellow-500';
    if (score >= 35) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const chartColors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];
  
  const chartData = battleResults.map(r => ({
    label: r.name,
    value: r.total_score,
    headline: r.headline
  }));

  const getClickStats = (result: BattleResult) => {
    if (!result.scores.length) return { clicks: 0, total: 0, percent: 0 };
    const clicks = result.scores.filter(s => s.would_click).length;
    return { 
      clicks, 
      total: result.scores.length, 
      percent: Math.round((clicks / result.scores.length) * 100) 
    };
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">⚔️ Битва офферов</h1>
            <p className="text-slate-500">Генерация и A/B тестирование рекламных офферов на аватарах</p>
          </div>
          
          <div className="flex bg-white rounded-lg border border-slate-200 p-1">
            <button
              onClick={() => setActiveTab('battle')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'battle' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              ⚔️ Баттл
            </button>
            <button
              onClick={() => { setActiveTab('history'); fetchBattles(); }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'history' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              📋 История ({savedBattles.length})
            </button>
          </div>
        </div>

        {activeTab === 'battle' && (
          <>
            {/* Step 1: Setup */}
            {step === 'setup' && (
              <div className="max-w-3xl mx-auto">
                <div className="bg-white rounded-xl p-6 border border-slate-200">
                  <h2 className="text-lg font-medium text-slate-800 mb-4">1️⃣ Настройка генерации</h2>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-slate-700 block mb-2">Продукт / Услуга *</label>
                        <input
                          type="text"
                          value={product}
                          onChange={(e) => setProduct(e.target.value)}
                          placeholder="Годовой абонемент в фитнес-клуб"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium text-slate-700 block mb-2">Цена</label>
                        <input
                          type="text"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          placeholder="17500 ₽/год или 3900 ₽/мес"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium text-slate-700 block mb-2">Акция / Промо</label>
                        <input
                          type="text"
                          value={promo}
                          onChange={(e) => setPromo(e.target.value)}
                          placeholder="2 персональные тренировки в подарок"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium text-slate-700 block mb-2">Сезонный контекст</label>
                        <input
                          type="text"
                          value={seasonContext}
                          onChange={(e) => setSeasonContext(e.target.value)}
                          placeholder="Новый год, после праздников, лето"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-slate-700 block mb-2">Модель копирайтинга</label>
                        <div className="grid grid-cols-2 gap-2">
                          {frameworks.map(f => (
                            <button
                              key={f.id}
                              onClick={() => setFramework(f.id)}
                              className={`px-3 py-2 rounded-lg border text-sm text-left transition-colors ${
                                framework === f.id
                                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                                  : 'border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <div className="font-medium">{f.name}</div>
                              <div className="text-xs text-slate-500 truncate">{f.description}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-slate-700 block mb-2">Описание / Детали</label>
                        <textarea
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Дополнительные детали: бонусы, ограничения, УТП..."
                          rows={3}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleGenerate}
                    disabled={generating || !product.trim()}
                    className="w-full mt-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50"
                  >
                    {generating ? '🧠 Генерирую офферы...' : '🚀 Сгенерировать офферы'}
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Select */}
            {step === 'select' && (
              <div className="grid grid-cols-12 gap-6">
                {/* Offers */}
                <div className="col-span-7 bg-white rounded-xl p-4 border border-slate-200">
                  <h2 className="text-lg font-medium text-slate-800 mb-4">📝 Сгенерированные офферы</h2>
                  
                  <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                    {generatedOffers.map((offer, idx) => (
                      <div
                        key={idx}
                        onClick={() => toggleOffer(idx)}
                        className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                          offer.selected 
                            ? 'border-blue-500 bg-blue-50/50' 
                            : 'border-slate-200 hover:border-slate-300 opacity-60'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={offer.selected}
                            onChange={() => {}}
                            className="mt-1"
                          />
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="px-2 py-0.5 bg-slate-800 text-white text-xs font-bold rounded">
                                {offer.name}
                              </span>
                              <span className="text-xs text-slate-400">{offer.framework?.toUpperCase()}</span>
                            </div>
                            
                            <h3 className="font-bold text-slate-800 text-lg leading-tight mb-1">
                              {offer.headline}
                            </h3>
                            
                            <p className="text-slate-600 text-sm mb-3">
                              {offer.subheadline}
                            </p>
                            
                            <ul className="space-y-1">
                              {offer.bullets.map((bullet, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                                  <span className="text-blue-500 mt-0.5">•</span>
                                  {bullet}
                                </li>
                              ))}
                            </ul>
                            
                            {offer.target_pain && (
                              <div className="mt-3 text-xs text-slate-400">
                                🎯 {offer.target_pain}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Avatars */}
                <div className="col-span-5 space-y-4">
                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <h2 className="text-lg font-medium text-slate-800 mb-4">👥 Аватары для теста</h2>
                    
                    {loadingAvatars ? (
                      <div className="text-center py-8 text-slate-500">Загрузка...</div>
                    ) : avatars.length === 0 ? (
                      <div className="text-center py-8">
                        <div className="text-4xl mb-2">👤</div>
                        <p className="text-slate-500">Нет аватаров</p>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[350px] overflow-y-auto">
                        {avatars.map(a => (
                          <div
                            key={a.id}
                            onClick={() => toggleAvatar(a.id)}
                            className={`p-4 rounded-lg border cursor-pointer transition-all ${
                              a.selected 
                                ? 'border-green-500 bg-green-50' 
                                : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <input 
                                type="checkbox" 
                                checked={a.selected} 
                                onChange={() => {}}
                                className="mt-1"
                              />
                              <div className="flex-1">
                                {/* Имя и базовая инфа */}
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="font-medium text-slate-800">{a.name}</span>
                                  <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                                    {a.age} {a.gender === 'м' ? '👨' : '👩'}
                                  </span>
                                </div>
                                
                                {/* Профессия и доход */}
                                <div className="text-sm text-slate-600 mb-2">
                                  {a.profession && (
                                    <div className="flex items-center gap-1">
                                      <span>💼</span>
                                      <span>{a.profession}</span>
                                      {a.income && <span className="text-slate-400">• {a.income}</span>}
                                    </div>
                                  )}
                                </div>

                                {/* Сегмент */}
                                {(a.segment || a.segment_name) && (
                                  <div className="text-xs text-slate-500 mb-2">
                                    🎯 {a.segment_name || a.segment}
                                  </div>
                                )}

                                {/* Ключевые боли/интересы - кратко */}
                                <div className="text-xs text-slate-500 space-y-1">
                                  {a.pains && (
                                    <div className="line-clamp-2">
                                      😰 <span className="italic">{a.pains}</span>
                                    </div>
                                  )}
                                  {a.interests && (
                                    <div className="line-clamp-1">
                                      ✨ {a.interests}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setStep('setup')}
                      className="px-4 py-3 bg-slate-100 text-slate-600 rounded-xl font-medium hover:bg-slate-200"
                    >
                      ← Назад
                    </button>
                    <button
                      onClick={handleStartBattle}
                      disabled={generatedOffers.filter(o => o.selected).length < 2 || avatars.filter(a => a.selected).length < 1}
                      className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl font-medium hover:from-orange-600 hover:to-red-600 disabled:opacity-50"
                    >
                      ⚔️ Запустить Battle
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Battle in progress */}
            {step === 'battle' && (
              <div className="max-w-2xl mx-auto text-center py-12">
                <div className="text-6xl mb-4 animate-bounce">⚔️</div>
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Battle идёт!</h2>
                <p className="text-slate-500 mb-4">Аватары оценивают офферы...</p>
                <div className="flex justify-center gap-1">
                  {[1, 2, 3].map(i => (
                    <div
                      key={i}
                      className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"
                      style={{ animationDelay: `${i * 0.2}s` }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Step 4: Results */}
            {step === 'results' && (
              <div className="grid grid-cols-12 gap-6">
                {/* Left: Ranking + Chart */}
                <div className="col-span-4 space-y-4">
                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <h2 className="text-lg font-medium text-slate-800 mb-4">🏆 Результаты</h2>
                    
                    <div className="space-y-3">
                      {battleResults.map((r, idx) => {
                        const clickStats = getClickStats(r);
                        return (
                          <div
                            key={idx}
                            onClick={() => { setSelectedResult(r); setExpandedAvatar(null); }}
                            className={`p-3 rounded-lg border cursor-pointer transition-all ${
                              selectedResult?.name === r.name
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <div className="text-2xl">{getRankEmoji(r.rank)}</div>
                              <div className="flex-1 min-w-0">
                                <div className="font-bold text-slate-800 text-xs mb-1">{r.name}</div>
                                <div className="text-slate-600 text-sm leading-tight truncate">{r.headline}</div>
                                <div className="flex items-center gap-2 mt-2">
                                  <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full ${getScoreColor(r.total_score)}`}
                                      style={{ width: `${r.total_score}%` }}
                                    />
                                  </div>
                                  <span className="text-sm font-bold text-slate-700 w-10">{r.total_score}</span>
                                </div>
                                <div className="text-xs text-slate-500 mt-1">
                                  👆 {clickStats.clicks}/{clickStats.total} кликнули бы ({clickStats.percent}%)
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <h3 className="text-sm font-medium text-slate-800 mb-3">📊 Распределение</h3>
                    <InteractivePieChart data={chartData} colors={chartColors} />
                  </div>

                  <button
                    onClick={handleReset}
                    className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700"
                  >
                    🔄 Новый Battle
                  </button>
                </div>

                {/* Right: Details */}
                <div className="col-span-8">
                  {selectedResult ? (
                    <div className="bg-white rounded-xl p-5 border border-slate-200">
                      {/* Winner card */}
                      <div className="mb-5 pb-5 border-b border-slate-100">
                        <div className="flex items-start gap-3">
                          <div className="text-4xl">{getRankEmoji(selectedResult.rank)}</div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="px-2 py-0.5 bg-slate-800 text-white text-xs font-bold rounded">
                                {selectedResult.name}
                              </span>
                              <span className="text-2xl font-bold text-blue-600">{selectedResult.total_score}/100</span>
                            </div>
                            <h3 className="font-bold text-slate-800 text-xl mb-1">{selectedResult.headline}</h3>
                            <p className="text-slate-600 mb-3">{selectedResult.subheadline}</p>
                            <ul className="space-y-1">
                              {selectedResult.bullets.map((b, i) => (
                                <li key={i} className="flex items-start gap-2 text-slate-700">
                                  <span className="text-blue-500">•</span>{b}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      {/* Avatar opinions */}
                      <h3 className="font-medium text-slate-800 mb-4">💭 Мнения аватаров</h3>
                      
                      <div className="space-y-3">
                        {selectedResult.scores.map((s, idx) => (
                          <div 
                            key={idx} 
                            className={`rounded-xl border transition-all ${
                              expandedAvatar === s.avatar_id 
                                ? 'border-blue-300 bg-blue-50/50' 
                                : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <div 
                              className="p-4 cursor-pointer"
                              onClick={() => setExpandedAvatar(expandedAvatar === s.avatar_id ? null : s.avatar_id)}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                                    s.would_click ? 'bg-green-500' : 'bg-slate-400'
                                  }`}>
                                    {s.avatar_name.charAt(0)}
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-medium text-slate-800">{s.avatar_name}</span>
                                      {s.would_click ? (
                                        <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded">👆 Кликнул бы</span>
                                      ) : (
                                        <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-500 rounded">Не кликнул бы</span>
                                      )}
                                    </div>
                                    <div className="text-sm text-slate-500 italic">"{s.reaction}"</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className={`text-xl font-bold ${
                                    s.score >= 70 ? 'text-green-600' : 
                                    s.score >= 50 ? 'text-yellow-600' : 'text-red-600'
                                  }`}>
                                    {s.score}
                                  </span>
                                  <svg 
                                    className={`w-5 h-5 text-slate-400 transition-transform ${expandedAvatar === s.avatar_id ? 'rotate-180' : ''}`}
                                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                                  >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </div>
                              </div>
                            </div>
                            
                            {expandedAvatar === s.avatar_id && (
                              <div className="px-4 pb-4 space-y-3">
                                {s.reasoning && (
                                  <div className="bg-white rounded-lg p-3 border border-slate-200">
                                    <div className="text-xs font-medium text-slate-500 mb-1">💭 Внутренний монолог:</div>
                                    <p className="text-sm text-slate-700 italic">"{s.reasoning}"</p>
                                  </div>
                                )}
                                
                                {s.click_reason && (
                                  <div className={`rounded-lg p-3 ${s.would_click ? 'bg-green-50' : 'bg-slate-100'}`}>
                                    <div className="text-xs font-medium text-slate-500 mb-1">
                                      {s.would_click ? '✓ Почему кликнул бы:' : '✗ Почему не кликнул бы:'}
                                    </div>
                                    <p className="text-sm text-slate-700">{s.click_reason}</p>
                                  </div>
                                )}
                                
                                <div className="grid grid-cols-2 gap-3">
                                  {s.strengths.length > 0 && (
                                    <div className="bg-green-50 rounded-lg p-3">
                                      <div className="text-xs font-medium text-green-700 mb-2">✓ Зацепило:</div>
                                      <ul className="space-y-1">
                                        {s.strengths.map((str, i) => (
                                          <li key={i} className="text-sm text-green-800">• {str}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                  {s.weaknesses.length > 0 && (
                                    <div className="bg-red-50 rounded-lg p-3">
                                      <div className="text-xs font-medium text-red-700 mb-2">✗ Смутило:</div>
                                      <ul className="space-y-1">
                                        {s.weaknesses.map((w, i) => (
                                          <li key={i} className="text-sm text-red-800">• {w}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                      <div className="text-4xl mb-2">👆</div>
                      <p className="text-slate-500">Выберите оффер для деталей</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* History */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {savedBattles.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
                <div className="text-6xl mb-4">📭</div>
                <p className="text-slate-500">Нет сохранённых баттлов</p>
              </div>
            ) : (
              savedBattles.map(b => {
                const isExpanded = expandedBattleId === b.id;
                
                return (
                  <div key={b.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    {/* Header - всегда видимый */}
                    <div 
                      className="p-4 cursor-pointer hover:bg-slate-50 transition-colors"
                      onClick={async () => {
                        if (isExpanded) {
                          setExpandedBattleId(null);
                          setBattleDetail(null);
                        } else {
                          setExpandedBattleId(b.id);
                          // Загружаем детали
                          try {
                            const data = await api.get(`/api/headlines/battles/${b.id}`);
                            if (data.success) {
                              setBattleDetail(data.battle);
                            }
                          } catch (err) {
                            console.error(err);
                          }
                        }
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <div className="font-bold text-lg text-slate-800">{b.product}</div>
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded">
                              {b.headlines_count} офферов
                            </span>
                          </div>
                          <div className="text-sm text-slate-500 mt-1">
                            🏆 Победитель: <span className="font-medium text-green-600">{b.winner}</span> • {b.winner_score}/100
                          </div>
                          <div className="text-xs text-slate-400 mt-1">
                            {new Date(b.created_at).toLocaleString('ru-RU', { 
                              day: 'numeric', 
                              month: 'long', 
                              year: 'numeric',
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </div>
                        </div>
                        <svg 
                          className={`w-6 h-6 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>

                    {/* Expanded content */}
                    {isExpanded && battleDetail && (
                      <div className="border-t border-slate-100 bg-slate-50">
                        <div className="p-6">
                          {/* Круговая диаграмма победителя */}
                          <div className="bg-white rounded-xl p-6 mb-6 border border-slate-200">
                            <h3 className="font-bold text-slate-800 mb-4">🏆 Победитель</h3>
                            <div className="flex items-start gap-6">
                              {/* Круговая диаграмма */}
                              <div className="flex-shrink-0">
                                <svg width="120" height="120" viewBox="0 0 120 120">
                                  <circle cx="60" cy="60" r="50" fill="none" stroke="#e2e8f0" strokeWidth="20"/>
                                  <circle 
                                    cx="60" 
                                    cy="60" 
                                    r="50" 
                                    fill="none" 
                                    stroke="#10b981" 
                                    strokeWidth="20"
                                    strokeDasharray={`${(battleDetail.results[0]?.total_score || 0) * 3.14} 314`}
                                    strokeDashoffset="78.5"
                                    transform="rotate(-90 60 60)"
                                    strokeLinecap="round"
                                  />
                                  <text x="60" y="60" textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="bold" fill="#059669">
                                    {battleDetail.results[0]?.total_score || 0}
                                  </text>
                                  <text x="60" y="75" textAnchor="middle" fontSize="10" fill="#64748b">
                                    /100
                                  </text>
                                </svg>
                              </div>
                              
                              {/* Оффер */}
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="text-2xl">{getRankEmoji(1)}</span>
                                  <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded">
                                    {battleDetail.results[0]?.name || 'Оффер #1'}
                                  </span>
                                </div>
                                <h4 className="font-bold text-slate-800 text-lg mb-1">
                                  {battleDetail.results[0]?.headline || ''}
                                </h4>
                                <p className="text-slate-600 mb-3">
                                  {battleDetail.results[0]?.subheadline || ''}
                                </p>
                                <ul className="space-y-1">
                                  {(battleDetail.results[0]?.bullets || []).map((bullet: string, i: number) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                                      <span className="text-green-500">•</span>
                                      <span>{bullet}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>

                          {/* Все участники батла */}
                          <div className="bg-white rounded-xl p-6 border border-slate-200">
                            <h3 className="font-bold text-slate-800 mb-4">📊 Все участники</h3>
                            <div className="space-y-3">
                              {battleDetail.results.map((result: any, idx: number) => {
                                const percentage = result.total_score;
                                const bgColor = 
                                  percentage >= 70 ? 'bg-green-500' : 
                                  percentage >= 50 ? 'bg-yellow-500' : 
                                  percentage >= 30 ? 'bg-orange-500' : 'bg-red-500';
                                
                                return (
                                  <div key={idx} className="border border-slate-200 rounded-lg p-4">
                                    <div className="flex items-center gap-4 mb-3">
                                      <div className="text-2xl">{getRankEmoji(idx + 1)}</div>
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                          <span className="font-medium text-slate-800">{result.name}</span>
                                          <span className="text-lg font-bold text-slate-700">{result.total_score}/100</span>
                                        </div>
                                        <div className="font-medium text-slate-800 text-sm mb-1">{result.headline}</div>
                                        <div className="text-xs text-slate-500">{result.subheadline}</div>
                                      </div>
                                    </div>
                                    
                                    {/* Прогресс бар */}
                                    <div className="w-full bg-slate-100 rounded-full h-2 mb-3">
                                      <div 
                                        className={`${bgColor} h-2 rounded-full transition-all duration-500`}
                                        style={{ width: `${percentage}%` }}
                                      />
                                    </div>

                                    {/* Мини-статистика по аватарам */}
                                    <div className="flex items-center gap-4 text-xs text-slate-600">
                                      <div className="flex items-center gap-1">
                                        <span>👆</span>
                                        <span>{result.scores.filter((s: any) => s.would_click).length} кликов</span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <span>👥</span>
                                        <span>{result.scores.length} аватаров</span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <span>⭐</span>
                                        <span>Средний: {Math.round(result.scores.reduce((sum: number, s: any) => sum + s.score, 0) / result.scores.length)}</span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
