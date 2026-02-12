import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface BusinessProfile {
  id: string;
  name: string;
  status: string;
  utp: string;
  created_at: string;
}

interface GenerationResult {
  success: boolean;
  utp: string;
  key_message: string;
  main_mechanism: string;
  hidden_benefits: string[];
  not_for: string;
  target_audience: string;
  recommendations: string;
  offers: Array<{
    type: string;
    name: string;
    text: string;
  }>;
  analysis: string;
}

const SPHERE_OPTIONS = ['B2B', 'B2C', 'B2B2C', 'B2G', 'D2C'];

export default function UTP() {
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
  const [profiles, setProfiles] = useState<BusinessProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const [expandedExtra, setExpandedExtra] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);

  // Форма
  const [formData, setFormData] = useState({
    name: '',
    sphere: 'B2C',
    direction: '',
    price: '',
    location: '',
    product: '',
    // Дополнительные поля
    how_helps: '',
    key_advantage: '',
    purchase_reason: '',
    characteristics: '',
    hidden_benefits: '',
    cases: '',
    proof: '',
    emotion_before: '',
    emotion_after: '',
  });

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      setProfiles(data);
    } catch (error) {
      console.error('Error fetching profiles:', error);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = async () => {
    if (!formData.name.trim() || !formData.product.trim()) {
      window.alert('Заполните название бизнеса и описание продукта');
      return;
    }

    setLoading(true);
    try {
      const data = await api.post('/api/strategy/profiles', formData);
      
      if (data.success) {
        setSelectedProfile(data.id);
        fetchProfiles();
        window.alert('Профиль сохранён!');
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      window.alert('Ошибка сохранения');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateUTP = async () => {
    if (!formData.name.trim() || !formData.product.trim()) {
      window.alert('Заполните название бизнеса и описание продукта');
      return;
    }

    setGenerating(true);
    setResult(null);

    try {
      // Сначала сохраняем профиль
      const saveData = await api.post('/api/strategy/profiles', formData);

      if (!saveData.success) {
        throw new Error('Не удалось сохранить профиль');
      }

      const profileId = saveData.id;
      setSelectedProfile(profileId);

      // Генерируем УТП
      const genData = await api.post(`/api/strategy/generate-utp/${profileId}`);

      if (genData.success) {
        setResult(genData);
        fetchProfiles();
      } else {
        window.alert('Ошибка генерации: ' + (genData.error || 'Неизвестная ошибка'));
      }
    } catch (error) {
      console.error('Error generating UTP:', error);
      window.alert('Ошибка генерации УТП');
    } finally {
      setGenerating(false);
    }
  };

  const loadProfile = async (profileId: string) => {
    try {
      const data = await api.get(`/api/strategy/profiles/${profileId}`);
      
      if (data) {
        setFormData({
          name: data.name || '',
          sphere: data.sphere || 'B2C',
          direction: data.direction || '',
          price: data.price || '',
          location: data.location || '',
          product: data.product || '',
          how_helps: data.how_helps || '',
          key_advantage: data.key_advantage || '',
          purchase_reason: data.purchase_reason || '',
          characteristics: data.characteristics || '',
          hidden_benefits: data.hidden_benefits || '',
          cases: data.cases || '',
          proof: data.proof || '',
          emotion_before: data.emotion_before || '',
          emotion_after: data.emotion_after || '',
        });
        setSelectedProfile(profileId);
        
        // Если есть результаты анализа
        if (data.utp || data.draft_offers) {
          setResult({
            success: true,
            utp: data.utp || '',
            key_message: data.key_message || '',
            main_mechanism: '',
            hidden_benefits: [],
            not_for: '',
            target_audience: data.target_audience || '',
            recommendations: '',
            offers: data.draft_offers || [],
            analysis: '',
          });
        }
        
        setActiveTab('new');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-800">📌 Генератор УТП</h1>
        <p className="text-sm text-slate-500">Создание уникального торгового предложения и офферов</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('new')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'new'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          📝 Новый профиль
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          📚 История ({profiles.length})
        </button>
      </div>

      {activeTab === 'new' ? (
        <div className="grid grid-cols-2 gap-6">
          {/* Левая колонка — форма */}
          <div className="space-y-4">
            {/* Основная информация */}
            <div className="bg-white p-4 rounded-lg border border-slate-200">
              <h3 className="text-sm font-medium text-slate-700 mb-4">📋 Информация о бизнесе</h3>
              <p className="text-xs text-slate-500 mb-4">Чем больше информации вы предоставите, тем точнее будет УТП и офферы</p>
              
              <div className="space-y-4">
                {/* Название */}
                <div>
                  <label className="text-sm text-slate-600 block mb-1">Название бизнеса *</label>
                  <input
                    type="text"
                    placeholder="Например: Marketing OS"
                    className="w-full px-3 py-2 border border-slate-200 rounded"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                  />
                </div>

                {/* Сфера и Направление */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Сфера</label>
                    <select
                      className="w-full px-3 py-2 border border-slate-200 rounded"
                      value={formData.sphere}
                      onChange={(e) => handleInputChange('sphere', e.target.value)}
                    >
                      {SPHERE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Направление/Отрасль</label>
                    <input
                      type="text"
                      placeholder="Например: MarTech, EdTech"
                      className="w-full px-3 py-2 border border-slate-200 rounded"
                      value={formData.direction}
                      onChange={(e) => handleInputChange('direction', e.target.value)}
                    />
                  </div>
                </div>

                {/* Цена и Локация */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Цена продукта/услуги</label>
                    <input
                      type="text"
                      placeholder="Укажите средний чек"
                      className="w-full px-3 py-2 border border-slate-200 rounded"
                      value={formData.price}
                      onChange={(e) => handleInputChange('price', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Локация</label>
                    <input
                      type="text"
                      placeholder="Россия, СНГ, мир"
                      className="w-full px-3 py-2 border border-slate-200 rounded"
                      value={formData.location}
                      onChange={(e) => handleInputChange('location', e.target.value)}
                    />
                  </div>
                </div>

                {/* Описание продукта */}
                <div>
                  <label className="text-sm text-slate-600 block mb-1">Описание продукта/услуги *</label>
                  <textarea
                    rows={5}
                    placeholder="Подробно опишите ваш продукт, его функции, для кого он предназначен..."
                    className="w-full px-3 py-2 border border-slate-200 rounded resize-none"
                    value={formData.product}
                    onChange={(e) => handleInputChange('product', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Дополнительная информация — гармошка */}
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
              <button
                onClick={() => setExpandedExtra(!expandedExtra)}
                className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50"
              >
                <div>
                  <span className="text-sm font-medium text-slate-700">➕ Дополнительная информация</span>
                  <span className="text-xs text-slate-400 ml-2">(рекомендуется)</span>
                </div>
                <span className={`transition-transform ${expandedExtra ? 'rotate-180' : ''}`}>▼</span>
              </button>

              {expandedExtra && (
                <div className="p-4 pt-0 space-y-4 border-t border-slate-100">
                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Как продукт помогает клиенту?</label>
                    <textarea
                      rows={2}
                      placeholder="Какую проблему решает, какой результат даёт..."
                      className="w-full px-3 py-2 border border-slate-200 rounded resize-none text-sm"
                      value={formData.how_helps}
                      onChange={(e) => handleInputChange('how_helps', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Ключевое преимущество</label>
                    <input
                      type="text"
                      placeholder="Что отличает от конкурентов..."
                      className="w-full px-3 py-2 border border-slate-200 rounded text-sm"
                      value={formData.key_advantage}
                      onChange={(e) => handleInputChange('key_advantage', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Причина покупки</label>
                    <input
                      type="text"
                      placeholder="Почему клиенты покупают..."
                      className="w-full px-3 py-2 border border-slate-200 rounded text-sm"
                      value={formData.purchase_reason}
                      onChange={(e) => handleInputChange('purchase_reason', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Характеристики</label>
                    <input
                      type="text"
                      placeholder="Технические характеристики, состав..."
                      className="w-full px-3 py-2 border border-slate-200 rounded text-sm"
                      value={formData.characteristics}
                      onChange={(e) => handleInputChange('characteristics', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Скрытые выгоды</label>
                    <input
                      type="text"
                      placeholder="Что ещё получает клиент помимо основного..."
                      className="w-full px-3 py-2 border border-slate-200 rounded text-sm"
                      value={formData.hidden_benefits}
                      onChange={(e) => handleInputChange('hidden_benefits', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Кейсы</label>
                    <textarea
                      rows={2}
                      placeholder="Примеры успешного использования..."
                      className="w-full px-3 py-2 border border-slate-200 rounded resize-none text-sm"
                      value={formData.cases}
                      onChange={(e) => handleInputChange('cases', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-sm text-slate-600 block mb-1">Доказательства</label>
                    <input
                      type="text"
                      placeholder="Сертификаты, награды, отзывы..."
                      className="w-full px-3 py-2 border border-slate-200 rounded text-sm"
                      value={formData.proof}
                      onChange={(e) => handleInputChange('proof', e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-slate-600 block mb-1">Эмоция ДО</label>
                      <input
                        type="text"
                        placeholder="Что чувствует клиент до..."
                        className="w-full px-3 py-2 border border-slate-200 rounded text-sm"
                        value={formData.emotion_before}
                        onChange={(e) => handleInputChange('emotion_before', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-sm text-slate-600 block mb-1">Эмоция ПОСЛЕ</label>
                      <input
                        type="text"
                        placeholder="Что чувствует клиент после..."
                        className="w-full px-3 py-2 border border-slate-200 rounded text-sm"
                        value={formData.emotion_after}
                        onChange={(e) => handleInputChange('emotion_after', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Кнопки */}
            <div className="flex gap-3">
              <button
                onClick={handleSaveProfile}
                disabled={loading}
                className="flex-1 py-3 border border-blue-600 text-blue-600 rounded-lg font-medium hover:bg-blue-50 disabled:opacity-50 transition-colors"
              >
                {loading ? '💾 Сохранение...' : '💾 Сохранить профиль'}
              </button>
              <button
                onClick={handleGenerateUTP}
                disabled={generating}
                className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {generating ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin">⏳</span> Генерация...
                  </span>
                ) : (
                  '🚀 Сгенерировать УТП'
                )}
              </button>
            </div>
          </div>

          {/* Правая колонка — результаты */}
          <div className="space-y-4">
            {generating ? (
              <div className="bg-white p-8 rounded-lg border border-slate-200 text-center">
                <div className="text-4xl mb-4 animate-pulse">🧠</div>
                <p className="text-slate-600">AI анализирует бизнес и формирует УТП...</p>
                <p className="text-sm text-slate-400 mt-2">Это может занять 30-60 секунд</p>
              </div>
            ) : result ? (
              <>
                {/* УТП */}
                <div className="bg-white p-4 rounded-lg border border-slate-200">
                  <h3 className="text-sm font-medium text-slate-700 mb-3">📌 Уникальное торговое предложение</h3>
                  <p className="text-slate-800 bg-blue-50 p-3 rounded border border-blue-100">
                    {result.utp}
                  </p>
                </div>

                {/* Ключевое сообщение */}
                {result.key_message && (
                  <div className="bg-white p-4 rounded-lg border border-slate-200">
                    <h3 className="text-sm font-medium text-slate-700 mb-3">🎯 Ключевое сообщение</h3>
                    <p className="text-slate-800 bg-green-50 p-3 rounded border border-green-100">
                      {result.key_message}
                    </p>
                  </div>
                )}

                {/* Целевая аудитория */}
                {result.target_audience && (
                  <div className="bg-white p-4 rounded-lg border border-slate-200">
                    <h3 className="text-sm font-medium text-slate-700 mb-3">👥 Целевая аудитория</h3>
                    <p className="text-slate-700 text-sm">{result.target_audience}</p>
                  </div>
                )}

                {/* Скрытые выгоды */}
                {result.hidden_benefits && result.hidden_benefits.length > 0 && (
                  <div className="bg-white p-4 rounded-lg border border-slate-200">
                    <h3 className="text-sm font-medium text-slate-700 mb-3">✨ Скрытые выгоды</h3>
                    <ul className="space-y-1">
                      {result.hidden_benefits.map((b, i) => (
                        <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                          <span className="text-green-500">•</span> {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Офферы */}
                {result.offers && result.offers.length > 0 && (
                  <div className="bg-white p-4 rounded-lg border border-slate-200">
                    <h3 className="text-sm font-medium text-slate-700 mb-3">📝 Офферы ({result.offers.length})</h3>
                    <div className="space-y-3">
                      {result.offers.map((offer, i) => (
                        <div key={i} className="p-3 bg-slate-50 rounded border border-slate-100">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              offer.type === 'cold' ? 'bg-blue-100 text-blue-700' :
                              offer.type === 'warm' ? 'bg-orange-100 text-orange-700' :
                              offer.type === 'promo' ? 'bg-purple-100 text-purple-700' :
                              'bg-green-100 text-green-700'
                            }`}>
                              {offer.type}
                            </span>
                            <span className="text-sm font-medium text-slate-700">{offer.name}</span>
                          </div>
                          <p className="text-sm text-slate-600">{offer.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Для кого НЕ подходит */}
                {result.not_for && (
                  <div className="bg-white p-4 rounded-lg border border-slate-200">
                    <h3 className="text-sm font-medium text-slate-700 mb-3">⛔ Для кого НЕ подходит</h3>
                    <p className="text-slate-700 text-sm">{result.not_for}</p>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white p-8 rounded-lg border border-slate-200 text-center">
                <div className="text-4xl mb-4">📌</div>
                <p className="text-slate-500">Заполните информацию о бизнесе и нажмите "Сгенерировать УТП"</p>
                <p className="text-sm text-slate-400 mt-2">AI проанализирует данные и создаст УТП + 4 оффера</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* История профилей */
        <div className="space-y-3">
          {profiles.length === 0 ? (
            <div className="bg-white p-12 rounded-lg border border-slate-200 text-center">
              <div className="text-4xl mb-4">📭</div>
              <p className="text-slate-500">Пока нет сохранённых профилей</p>
            </div>
          ) : (
            profiles.map(profile => (
              <div
                key={profile.id}
                onClick={() => loadProfile(profile.id)}
                className="bg-white p-4 rounded-lg border border-slate-200 hover:border-blue-300 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-slate-800">{profile.name}</h3>
                    <p className="text-sm text-slate-500">
                      Создан: {formatDate(profile.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-1 rounded ${
                      profile.status === 'УТП готово' 
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {profile.status || 'Новый'}
                    </span>
                    {profile.utp && (
                      <span className="text-green-500">✓ УТП</span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
