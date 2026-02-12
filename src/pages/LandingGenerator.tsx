import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface Business {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  description: string;
  utp: string;
  key_benefits: string;
  price: string;
  is_main: boolean;
}

interface LandingData {
  hero: {
    headline: string;
    subheadline: string;
    bullets: string[];
    cta_text: string;
  };
  about: {
    title: string;
    text: string;
    points: string[];
  };
  problem: {
    title: string;
    problems: { icon: string; text: string }[];
  };
  solution: {
    title: string;
    benefits: { icon: string; title: string; text: string }[];
  };
  how_it_works: {
    title: string;
    steps: { number: number; title: string; text: string }[];
  };
  pricing: {
    title: string;
    plans: { name: string; price: string; features: string[]; highlighted?: boolean }[];
  } | null;
  trust: {
    title: string;
    stats: { value: string; label: string }[];
  };
  guarantee: {
    title: string;
    guarantees: { icon: string; title: string; text: string }[];
  };
  team: {
    title: string;
    members: { name: string; role: string }[];
  } | null;
  quiz: {
    title: string;
    subtitle: string;
    questions: { question: string; options: string[] }[];
  } | null;
  final_cta: {
    headline: string;
    subheadline: string;
    cta_text: string;
    urgency: string;
  };
  footer: {
    company: string;
    phone: string;
    email: string;
    address: string;
  };
}

interface BlocksEnabled {
  hero: boolean;
  about: boolean;
  problem: boolean;
  solution: boolean;
  how_it_works: boolean;
  pricing: boolean;
  trust: boolean;
  guarantee: boolean;
  team: boolean;
  quiz: boolean;
  final_cta: boolean;
  footer: boolean;
}

const DEFAULT_BLOCKS_ENABLED: BlocksEnabled = {
  hero: true,
  about: true,
  problem: true,
  solution: true,
  how_it_works: true,
  pricing: true,
  trust: true,
  guarantee: true,
  team: false,
  quiz: false,
  final_cta: true,
  footer: true,
};

export default function LandingGenerator() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [landingData, setLandingData] = useState<LandingData | null>(null);
  const [blocksEnabled, setBlocksEnabled] = useState<BlocksEnabled>(DEFAULT_BLOCKS_ENABLED);
  
  const [activeBlock, setActiveBlock] = useState<string | null>('hero');

  useEffect(() => {
    fetchBusinesses();
  }, []);

  useEffect(() => {
    if (selectedBusinessId) fetchProducts();
    else { setProducts([]); setSelectedProductId(''); }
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
      const main = data.find((p: Product) => p.is_main) || data[0];
      setSelectedProductId(main?.id || '');
    } catch (err) { console.error(err); }
  };

  const handleGenerate = async () => {
    if (!selectedProductId) {
      alert('Выберите продукт');
      return;
    }
    
    setGenerating(true);
    try {
      const data = await api.post('/api/landings/generate-full', {
        product_id: selectedProductId,
        business_id: selectedBusinessId,
        blocks_enabled: blocksEnabled
      });
      
      if (data.success) {
        setLandingData(data.landing);
        setActiveBlock('hero');
      } else {
        alert('Ошибка: ' + (data.error || 'Неизвестная'));
      }
    } catch (err) {
      alert('Ошибка соединения');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!landingData || !selectedProductId) {
      alert('Сначала сгенерируйте лендинг');
      return;
    }
    
    setSaving(true);
    try {
      const data = await api.post('/api/landings/save', {
        product_id: selectedProductId,
        business_id: selectedBusinessId,
        blocks: landingData
      });
      
      if (data.success) {
        alert('✅ Лендинг сохранён!');
      } else {
        alert('Ошибка: ' + (data.error || 'Неизвестная'));
      }
    } catch (err) {
      alert('Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleExportHTML = async () => {
    if (!landingData) return;
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('https://api.avacloude.com/api/landings/export-html', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({ landing: landingData, blocks_enabled: blocksEnabled })
      });
      
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `landing-${Date.now()}.html`;
      a.click();
    } catch (err) {
      alert('Ошибка экспорта');
    }
  };

  const toggleBlock = (block: keyof BlocksEnabled) => {
    setBlocksEnabled(prev => ({ ...prev, [block]: !prev[block] }));
  };

  const selectedProduct = products.find(p => p.id === selectedProductId);

  return (
    <div className="flex h-screen bg-slate-100">
      {/* Левая панель — Мокап */}
      <div className="w-1/2 overflow-y-auto p-4 bg-slate-200">
        <div className="max-w-lg mx-auto">
          {/* Шапка конструктора */}
          <div className="bg-white rounded-t-xl p-3 border-b flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                <div className="w-3 h-3 rounded-full bg-red-400"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                <div className="w-3 h-3 rounded-full bg-green-400"></div>
              </div>
              <span className="text-xs text-slate-500 ml-2">landing-preview.html</span>
            </div>
          </div>
          
          {/* Превью лендинга */}
          <div className="bg-white rounded-b-xl shadow-lg overflow-hidden">
            {!landingData ? (
              <div className="p-12 text-center">
                <div className="text-6xl mb-4">📄</div>
                <p className="text-slate-500">Выберите продукт и нажмите "Сгенерировать"</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {/* HERO */}
                {blocksEnabled.hero && landingData.hero && (
                  <MockupBlock 
                    id="hero" 
                    active={activeBlock === 'hero'} 
                    onClick={() => setActiveBlock('hero')}
                    number={1}
                    label="Главный экран"
                  >
                    <div className="bg-gradient-to-br from-blue-600 to-purple-600 text-white p-6 rounded-lg">
                      <div className="flex gap-4">
                        <div className="flex-1">
                          <h1 className="text-lg font-bold mb-2">{landingData.hero.headline}</h1>
                          <p className="text-sm opacity-90 mb-3">{landingData.hero.subheadline}</p>
                          <ul className="text-xs space-y-1 mb-4">
                            {landingData.hero.bullets?.map((b, i) => (
                              <li key={i} className="flex items-center gap-1">
                                <span className="text-green-300">✓</span> {b}
                              </li>
                            ))}
                          </ul>
                          <button className="px-4 py-2 bg-white text-blue-600 rounded-lg text-sm font-medium">
                            {landingData.hero.cta_text}
                          </button>
                        </div>
                        <div className="w-24 h-24 bg-white/20 rounded-lg flex items-center justify-center">
                          <span className="text-4xl">🖼️</span>
                        </div>
                      </div>
                    </div>
                  </MockupBlock>
                )}

                {/* ABOUT */}
                {blocksEnabled.about && landingData.about && (
                  <MockupBlock 
                    id="about" 
                    active={activeBlock === 'about'} 
                    onClick={() => setActiveBlock('about')}
                    number={2}
                    label="О нас"
                  >
                    <div className="p-4">
                      <h2 className="font-bold text-slate-800 mb-2">{landingData.about.title}</h2>
                      <p className="text-xs text-slate-600 mb-3">{landingData.about.text}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {landingData.about.points?.map((p, i) => (
                          <div key={i} className="text-xs bg-slate-50 p-2 rounded flex items-center gap-1">
                            <span className="text-blue-500">•</span> {p}
                          </div>
                        ))}
                      </div>
                    </div>
                  </MockupBlock>
                )}

                {/* PROBLEM */}
                {blocksEnabled.problem && landingData.problem && (
                  <MockupBlock 
                    id="problem" 
                    active={activeBlock === 'problem'} 
                    onClick={() => setActiveBlock('problem')}
                    number={3}
                    label="Проблема"
                  >
                    <div className="p-4 bg-red-50">
                      <h2 className="font-bold text-slate-800 mb-3">{landingData.problem.title}</h2>
                      <div className="space-y-2">
                        {landingData.problem.problems?.map((p, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs bg-white p-2 rounded">
                            <span className="text-xl">{p.icon}</span>
                            <span className="text-slate-700">{p.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </MockupBlock>
                )}

                {/* SOLUTION */}
                {blocksEnabled.solution && landingData.solution && (
                  <MockupBlock 
                    id="solution" 
                    active={activeBlock === 'solution'} 
                    onClick={() => setActiveBlock('solution')}
                    number={4}
                    label="Решение / JTBD"
                  >
                    <div className="p-4 bg-green-50">
                      <h2 className="font-bold text-slate-800 mb-3">{landingData.solution.title}</h2>
                      <div className="grid grid-cols-2 gap-2">
                        {landingData.solution.benefits?.map((b, i) => (
                          <div key={i} className="bg-white p-3 rounded text-center">
                            <div className="text-2xl mb-1">{b.icon}</div>
                            <div className="text-xs font-medium text-slate-800">{b.title}</div>
                            <div className="text-xs text-slate-500 mt-1">{b.text}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </MockupBlock>
                )}

                {/* HOW IT WORKS */}
                {blocksEnabled.how_it_works && landingData.how_it_works && (
                  <MockupBlock 
                    id="how_it_works" 
                    active={activeBlock === 'how_it_works'} 
                    onClick={() => setActiveBlock('how_it_works')}
                    number={5}
                    label="Схема работы"
                  >
                    <div className="p-4">
                      <h2 className="font-bold text-slate-800 mb-3 text-center">{landingData.how_it_works.title}</h2>
                      <div className="flex items-center justify-between">
                        {landingData.how_it_works.steps?.map((s, i) => (
                          <div key={i} className="flex-1 text-center relative">
                            <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center mx-auto text-sm font-bold">
                              {s.number}
                            </div>
                            <div className="text-xs font-medium mt-2">{s.title}</div>
                            <div className="text-xs text-slate-500 mt-1">{s.text}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </MockupBlock>
                )}

                {/* TRUST */}
                {blocksEnabled.trust && landingData.trust && (
                  <MockupBlock 
                    id="trust" 
                    active={activeBlock === 'trust'} 
                    onClick={() => setActiveBlock('trust')}
                    number={6}
                    label="Триггеры доверия"
                  >
                    <div className="p-4 bg-slate-800 text-white">
                      <h2 className="font-bold mb-3 text-center">{landingData.trust.title}</h2>
                      <div className="flex justify-around">
                        {landingData.trust.stats?.map((s, i) => (
                          <div key={i} className="text-center">
                            <div className="text-2xl font-bold text-blue-400">{s.value}</div>
                            <div className="text-xs opacity-70">{s.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </MockupBlock>
                )}

                {/* PRICING */}
                {blocksEnabled.pricing && landingData.pricing && (
                  <MockupBlock 
                    id="pricing" 
                    active={activeBlock === 'pricing'} 
                    onClick={() => setActiveBlock('pricing')}
                    number={7}
                    label="Тарифы"
                  >
                    <div className="p-4">
                      <h2 className="font-bold text-slate-800 mb-3 text-center">{landingData.pricing.title}</h2>
                      <div className="flex gap-2">
                        {landingData.pricing.plans?.map((p, i) => (
                          <div key={i} className={`flex-1 p-3 rounded-lg border-2 ${p.highlighted ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}>
                            <div className="font-medium text-sm">{p.name}</div>
                            <div className="text-lg font-bold text-blue-600">{p.price}</div>
                            <ul className="mt-2 text-xs space-y-1">
                              {p.features?.slice(0, 3).map((f, j) => (
                                <li key={j} className="text-slate-600">✓ {f}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  </MockupBlock>
                )}

                {/* GUARANTEE */}
                {blocksEnabled.guarantee && landingData.guarantee && (
                  <MockupBlock 
                    id="guarantee" 
                    active={activeBlock === 'guarantee'} 
                    onClick={() => setActiveBlock('guarantee')}
                    number={8}
                    label="Гарантии"
                  >
                    <div className="p-4 bg-green-50">
                      <h2 className="font-bold text-slate-800 mb-3 text-center">{landingData.guarantee.title}</h2>
                      <div className="flex gap-2">
                        {landingData.guarantee.guarantees?.map((g, i) => (
                          <div key={i} className="flex-1 bg-white p-3 rounded-lg text-center">
                            <div className="text-2xl">{g.icon}</div>
                            <div className="text-xs font-medium mt-1">{g.title}</div>
                            <div className="text-xs text-slate-500 mt-1">{g.text}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </MockupBlock>
                )}

                {/* FINAL CTA */}
                {blocksEnabled.final_cta && landingData.final_cta && (
                  <MockupBlock 
                    id="final_cta" 
                    active={activeBlock === 'final_cta'} 
                    onClick={() => setActiveBlock('final_cta')}
                    number={9}
                    label="Финальный CTA"
                  >
                    <div className="p-6 bg-gradient-to-r from-orange-500 to-red-500 text-white text-center">
                      <h2 className="font-bold text-lg mb-2">{landingData.final_cta.headline}</h2>
                      <p className="text-sm opacity-90 mb-3">{landingData.final_cta.subheadline}</p>
                      {landingData.final_cta.urgency && (
                        <div className="text-xs bg-white/20 rounded px-3 py-1 inline-block mb-3">
                          ⏰ {landingData.final_cta.urgency}
                        </div>
                      )}
                      <button className="block mx-auto px-6 py-2 bg-white text-red-600 rounded-lg font-medium">
                        {landingData.final_cta.cta_text}
                      </button>
                    </div>
                  </MockupBlock>
                )}

                {/* FOOTER */}
                {blocksEnabled.footer && landingData.footer && (
                  <MockupBlock 
                    id="footer" 
                    active={activeBlock === 'footer'} 
                    onClick={() => setActiveBlock('footer')}
                    number={10}
                    label="Подвал"
                  >
                    <div className="p-4 bg-slate-800 text-white text-xs">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-bold">{landingData.footer.company}</div>
                          <div className="opacity-70 mt-1">{landingData.footer.address}</div>
                        </div>
                        <div className="text-right">
                          <div>{landingData.footer.phone}</div>
                          <div className="opacity-70">{landingData.footer.email}</div>
                        </div>
                      </div>
                    </div>
                  </MockupBlock>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Правая панель — Настройки и редактирование */}
      <div className="w-1/2 overflow-y-auto p-6 bg-slate-50">
        <div className="max-w-xl">
          {/* Заголовок */}
          <div className="mb-6">
            <h1 className="text-xl font-bold text-slate-800">📄 Генератор лендингов</h1>
            <p className="text-sm text-slate-500">Создайте структуру лендинга на основе данных продукта</p>
          </div>

          {/* Выбор продукта */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 mb-4">
            <h3 className="font-medium text-slate-800 mb-3">📦 Продукт</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500 block mb-1">Бизнес</label>
                <select value={selectedBusinessId} onChange={(e) => setSelectedBusinessId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
                  <option value="">— Выберите —</option>
                  {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Продукт</label>
                <select value={selectedProductId} onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" disabled={!selectedBusinessId}>
                  <option value="">— Выберите —</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} {p.is_main ? '⭐' : ''}</option>)}
                </select>
              </div>
            </div>
            
            {selectedProduct && (
              <div className="mt-3 p-3 bg-blue-50 rounded-lg text-sm">
                <div className="font-medium text-blue-800">{selectedProduct.name}</div>
                {selectedProduct.utp && <div className="text-blue-600 text-xs mt-1">УТП: {selectedProduct.utp}</div>}
              </div>
            )}
          </div>

          {/* Блоки */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 mb-4">
            <h3 className="font-medium text-slate-800 mb-3">🧱 Блоки лендинга</h3>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(blocksEnabled).map(([key, enabled]) => (
                <label key={key} className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer text-sm ${enabled ? 'bg-blue-50 text-blue-700' : 'bg-slate-50 text-slate-500'}`}>
                  <input type="checkbox" checked={enabled} onChange={() => toggleBlock(key as keyof BlocksEnabled)} className="rounded" />
                  {getBlockName(key)}
                </label>
              ))}
            </div>
          </div>

          {/* Кнопка генерации */}
          <button onClick={handleGenerate} disabled={generating || !selectedProductId}
            className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:opacity-90 disabled:opacity-50 mb-4">
            {generating ? '⚡ Генерируем лендинг...' : '✨ Сгенерировать лендинг'}
          </button>

          {/* Редактор активного блока */}
          {landingData && activeBlock && (
            <div className="bg-white rounded-xl p-4 border border-slate-200 mb-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-slate-800">✏️ Редактирование: {getBlockName(activeBlock)}</h3>
              </div>
              <BlockEditor 
                block={activeBlock} 
                data={landingData} 
                onChange={setLandingData} 
              />
            </div>
          )}

          {/* Кнопки действий */}
          {landingData && (
            <div className="space-y-2">
              {/* Кнопка сохранения - главная */}
              <button onClick={handleSave} disabled={saving}
                className="w-full py-3 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 disabled:opacity-50">
                {saving ? '💾 Сохраняем...' : '💾 Сохранить лендинг'}
              </button>
              
              {/* Экспорт */}
              <div className="flex gap-2">
                <button onClick={handleExportHTML} className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700">
                  📥 Скачать HTML
                </button>
                <button onClick={() => {
                  const json = JSON.stringify(landingData, null, 2);
                  const blob = new Blob([json], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'landing-data.json';
                  a.click();
                }} className="flex-1 py-3 bg-slate-600 text-white rounded-xl font-medium hover:bg-slate-700">
                  📄 Скачать JSON
                </button>
              </div>
              
              {/* Кнопка сохранения */}
              <button 
                onClick={handleSave}
                disabled={saving}
                className="w-full py-3 bg-purple-600 text-white rounded-xl font-medium hover:bg-purple-700 disabled:opacity-50 mt-2"
              >
                {saving ? '💾 Сохраняем...' : '💾 Сохранить лендинг'}
              </button>
              
              {/* Ссылка на сохранённые */}
              <a href="/landings/saved" className="block text-center text-sm text-blue-600 hover:underline mt-2">
                📚 Перейти к сохранённым лендингам →
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Компонент блока мокапа
function MockupBlock({ id, active, onClick, number, label, children }: {
  id: string;
  active: boolean;
  onClick: () => void;
  number: number;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div 
      onClick={onClick}
      className={`relative cursor-pointer transition-all ${active ? 'ring-2 ring-blue-500 ring-offset-2' : 'hover:bg-slate-50'}`}
    >
      <div className="absolute -left-8 top-2 flex items-center gap-1 z-10">
        <div className={`w-5 h-5 rounded-full text-xs flex items-center justify-center ${active ? 'bg-blue-600 text-white' : 'bg-slate-300 text-slate-600'}`}>
          {number}
        </div>
      </div>
      {active && (
        <div className="absolute -right-2 top-2 bg-blue-600 text-white text-xs px-2 py-1 rounded-l z-10">
          {label}
        </div>
      )}
      {children}
    </div>
  );
}

// Редактор блока
function BlockEditor({ block, data, onChange }: { block: string; data: LandingData; onChange: (data: LandingData) => void }) {
  const updateField = (path: string, value: any) => {
    const newData = JSON.parse(JSON.stringify(data));
    const keys = path.split('.');
    let obj: any = newData;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!obj[keys[i]]) obj[keys[i]] = {};
      obj = obj[keys[i]];
    }
    obj[keys[keys.length - 1]] = value;
    onChange(newData);
  };

  switch (block) {
    case 'hero':
      return (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-slate-500 block mb-1">Заголовок</label>
            <input type="text" value={data.hero?.headline || ''} onChange={(e) => updateField('hero.headline', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Подзаголовок</label>
            <textarea value={data.hero?.subheadline || ''} onChange={(e) => updateField('hero.subheadline', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm h-20 resize-none" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Буллиты (по одному на строку)</label>
            <textarea value={(data.hero?.bullets || []).join('\n')} onChange={(e) => updateField('hero.bullets', e.target.value.split('\n').filter(b => b.trim()))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm h-24 resize-none" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Текст кнопки CTA</label>
            <input type="text" value={data.hero?.cta_text || ''} onChange={(e) => updateField('hero.cta_text', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
        </div>
      );
    
    case 'trust':
      return (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-slate-500 block mb-1">Заголовок</label>
            <input type="text" value={data.trust?.title || ''} onChange={(e) => updateField('trust.title', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
          {data.trust?.stats?.map((stat, i) => (
            <div key={i} className="flex gap-2">
              <input type="text" value={stat.value} onChange={(e) => {
                const newStats = [...(data.trust?.stats || [])];
                newStats[i] = { ...stat, value: e.target.value };
                updateField('trust.stats', newStats);
              }} className="w-24 px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="Значение" />
              <input type="text" value={stat.label} onChange={(e) => {
                const newStats = [...(data.trust?.stats || [])];
                newStats[i] = { ...stat, label: e.target.value };
                updateField('trust.stats', newStats);
              }} className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="Описание" />
            </div>
          ))}
        </div>
      );

    case 'final_cta':
      return (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-slate-500 block mb-1">Заголовок</label>
            <input type="text" value={data.final_cta?.headline || ''} onChange={(e) => updateField('final_cta.headline', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Подзаголовок</label>
            <input type="text" value={data.final_cta?.subheadline || ''} onChange={(e) => updateField('final_cta.subheadline', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Срочность</label>
            <input type="text" value={data.final_cta?.urgency || ''} onChange={(e) => updateField('final_cta.urgency', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Текст кнопки</label>
            <input type="text" value={data.final_cta?.cta_text || ''} onChange={(e) => updateField('final_cta.cta_text', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
        </div>
      );

    default:
      return (
        <div className="text-sm text-slate-500 text-center py-4">
          Редактор для этого блока в разработке.<br/>
          Можно редактировать JSON напрямую.
        </div>
      );
  }
}

function getBlockName(key: string): string {
  const names: Record<string, string> = {
    hero: '🎯 Главный',
    about: '💼 О нас',
    problem: '😰 Проблема',
    solution: '✅ Решение',
    how_it_works: '📋 Как работаем',
    pricing: '💰 Тарифы',
    trust: '📊 Цифры',
    guarantee: '🛡️ Гарантии',
    team: '👥 Команда',
    quiz: '❓ Квиз',
    final_cta: '🚀 Финал CTA',
    footer: '📍 Подвал',
  };
  return names[key] || key;
}
