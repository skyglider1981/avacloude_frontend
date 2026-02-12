import React, { useState, useEffect } from 'react';
import { api } from '../../utils/api';
import YandexAdPreview from './YandexAdPreview';

interface Business {
  id: string;
  name: string;
}

interface CampaignType {
  id: string;
  name: string;
  description: string;
}

interface GeneratedAd {
  id: number;
  title1: string;
  title2?: string;
  text: string;
  landing_url?: string;
  display_url?: string;
  clarifications: string[];
  fast_links: Array<{
    title: string;
    description: string;
    url: string;
  }>;
  image_url?: string;
  image_prompt?: string;
  platform: string;
  campaign_type: string;
}

interface LibraryCampaign {
  id: string;
  name: string;
  platform: string;
  campaign_type: string;
  ads_count: number;
  created_at: string;
}

interface LibraryAd extends GeneratedAd {
  db_id: string;
}

const PPCGenerator: React.FC = () => {
  // === ОСНОВНЫЕ СОСТОЯНИЯ ===
  const [activeTab, setActiveTab] = useState<'generator' | 'library'>('generator');
  
  // === СОСТОЯНИЯ ДЛЯ ГЕНЕРАТОРА ===
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<string>('');
  const [campaignTypes, setCampaignTypes] = useState<CampaignType[]>([]);
  const [selectedCampaignType, setSelectedCampaignType] = useState<string>('search');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedAds, setGeneratedAds] = useState<GeneratedAd[]>([]);
  const [expandedAd, setExpandedAd] = useState<number | null>(null);
  const [exportLoading, setExportLoading] = useState<boolean>(false);
  const [saveName, setSaveName] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  
  // === РЕДАКТИРОВАНИЕ ===
  const [editingAd, setEditingAd] = useState<{id: number; field: string} | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  
  // === СОСТОЯНИЯ ДЛЯ БИБЛИОТЕКИ ===
  const [libraryCampaigns, setLibraryCampaigns] = useState<LibraryCampaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string>('');
  const [campaignAds, setCampaignAds] = useState<LibraryAd[]>([]);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState<boolean>(false);
  const [campaignToDelete, setCampaignToDelete] = useState<string | null>(null);
  const [expandedLibAd, setExpandedLibAd] = useState<string | null>(null);
  
  // === ФОРМА ===
  const [formData, setFormData] = useState({
    description: '',
    landing_url: '',
    count: 3,
    include_images: false,
  });
  
  // === UTM ПАРАМЕТРЫ ===
  const [showUtm, setShowUtm] = useState(false);
  const [utmParams, setUtmParams] = useState({
    utm_source: 'yandex',
    utm_medium: 'cpc',
    utm_campaign: 'campaign_name',
    utm_content: 'ad_1'
  });

  // === ЗАГРУЗКА ДАННЫХ ===
  useEffect(() => {
    fetchBusinesses();
    fetchCampaignTypes();
  }, []);

  useEffect(() => {
    if (activeTab === 'library') {
      loadLibraryCampaigns();
    }
  }, [activeTab]);

  const fetchBusinesses = async () => {
    try {
      const data = await api.get('/api/business-profiles');
      setBusinesses(data);
      if (data.length > 0) {
        setSelectedBusiness(data[0].id);
      }
    } catch (error) {
      console.error('Error fetching businesses:', error);
    }
  };

  const fetchCampaignTypes = async () => {
    try {
      const data = await api.get('/api/ppc/campaign-types/yandex');
      setCampaignTypes(data);
    } catch (error) {
      console.error('Error fetching campaign types:', error);
      setCampaignTypes([
        { id: 'search', name: 'Поиск', description: 'Текстовые объявления в поиске Яндекс' },
        { id: 'rsya', name: 'РСЯ', description: 'Рекламная сеть Яндекс (текст + картинка)' },
        { id: 'epk', name: 'ЕПК', description: 'Единая перформанс-кампания' }
      ]);
    }
  };

  const loadLibraryCampaigns = async () => {
    setIsLoadingLibrary(true);
    try {
      const response = await api.get('/api/ppc/library?limit=20');
      setLibraryCampaigns(response.campaigns);
      
      if (response.campaigns.length > 0 && !selectedCampaign) {
        setSelectedCampaign(response.campaigns[0].id);
        loadCampaignAds(response.campaigns[0].id);
      }
    } catch (error) {
      console.error('Error loading library:', error);
    } finally {
      setIsLoadingLibrary(false);
    }
  };

  const loadCampaignAds = async (campaignId: string) => {
    try {
      const ads = await api.get(`/api/ppc/library/${campaignId}`);
      
      const processedAds: LibraryAd[] = ads.map((ad: any, index: number) => ({
        id: index + 1,
        db_id: ad.id || ad.db_id,
        title1: ad.title1 || '',
        title2: ad.title2 || '',
        text: ad.text || '',
        clarifications: Array.isArray(ad.clarifications) ? ad.clarifications : [],
        fast_links: Array.isArray(ad.fast_links) ? ad.fast_links : [],
        image_url: ad.image_url,
        image_prompt: ad.image_prompt,
        platform: ad.platform || 'yandex',
        campaign_type: ad.campaign_type || 'search'
      }));
      
      setCampaignAds(processedAds);
    } catch (error) {
      console.error('Error loading campaign ads:', error);
      setCampaignAds([]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };

  // === ГЕНЕРАЦИЯ ОБЪЯВЛЕНИЙ ===
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    
    try {
      const requestData = {
        platform: 'yandex',
        campaign_type: selectedCampaignType,
        description: formData.description,
        landing_url: formData.landing_url,
        count: parseInt(formData.count.toString()),
        include_images: formData.include_images && selectedCampaignType !== 'search',
        utm_params: utmParams
      };

      if (selectedBusiness) {
        (requestData as any).business_id = selectedBusiness;
      }

      const response = await api.post('/api/ppc/generate', requestData);
      setGeneratedAds(response.ads);
      setExpandedAd(0);
      
      // Автоимя для сохранения
      const now = new Date();
      const dateStr = `${now.getDate()}.${now.getMonth()+1}.${now.getFullYear()} ${now.getHours()}:${now.getMinutes()}`;
      setSaveName(`Кампания ${dateStr}`);
      
    } catch (error) {
      console.error('Error generating ads:', error);
      alert('Ошибка генерации объявлений');
    } finally {
      setIsGenerating(false);
    }
  };

  // === РЕДАКТИРОВАНИЕ ===
  const handleEditField = (adId: number, field: string, currentValue: string) => {
    setEditingAd({ id: adId, field });
    setEditValue(currentValue);
  };

  const handleSaveEdit = () => {
    if (!editingAd) return;
    
    const updated = generatedAds.map(ad => 
      ad.id === editingAd.id 
        ? { ...ad, [editingAd.field]: editValue }
        : ad
    );
    setGeneratedAds(updated);
    setEditingAd(null);
    setEditValue('');
  };

  const handleCancelEdit = () => {
    setEditingAd(null);
    setEditValue('');
  };

  // === СОХРАНЕНИЕ В БИБЛИОТЕКУ ===
  const handleSaveToLibrary = async () => {
    if (!saveName.trim()) {
      alert('Введите название для сохранения');
      return;
    }
    
    if (generatedAds.length === 0) {
      alert('Нет объявлений для сохранения');
      return;
    }
    
    setIsSaving(true);
    try {
      const response = await api.post('/api/ppc/save-to-library', {
        name: saveName,
        ads: generatedAds,
        platform: 'yandex',
        campaign_type: selectedCampaignType
      });
      
      if (response.success) {
        alert(`Кампания сохранена! Сохранено объявлений: ${response.saved_ads}`);
        setActiveTab('library');
        loadLibraryCampaigns();
      } else {
        alert('Ошибка сохранения');
      }
      
    } catch (error) {
      console.error('Error saving to library:', error);
      alert('Ошибка сохранения в библиотеку');
    } finally {
      setIsSaving(false);
    }
  };

  // === УДАЛЕНИЕ КАМПАНИИ ===
  const handleDeleteCampaign = async () => {
    if (!campaignToDelete) return;
    
    try {
      await api.delete(`/api/ppc/library/${campaignToDelete}`);
      
      // Обновляем состояние
      setLibraryCampaigns(prev => prev.filter(c => c.id !== campaignToDelete));
      if (selectedCampaign === campaignToDelete) {
        setSelectedCampaign('');
        setCampaignAds([]);
      }
      
      alert('Кампания удалена');
    } catch (error) {
      console.error('Error deleting campaign:', error);
      alert('Ошибка удаления');
    } finally {
      setCampaignToDelete(null);
    }
  };

  // === ЭКСПОРТ В CSV ===
  const handleExportCSV = async () => {
    if (generatedAds.length === 0) return;
    
    setExportLoading(true);
    try {
      const response = await fetch('/api/ppc/export/csv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          ads: generatedAds, 
          platform: 'yandex' 
        })
      });
      
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `yandex_ads_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Ошибка экспорта');
    } finally {
      setExportLoading(false);
    }
  };

  // === РЕНДЕР КОМПОНЕНТОВ ===
  const renderAdPreview = (ad: GeneratedAd | LibraryAd) => {
    return (
      <div className="border border-slate-200 rounded-lg p-4 bg-white">
        {/* Заголовки */}
        <div className="space-y-1">
          {editingAd?.id === ad.id && editingAd?.field === 'title1' ? (
            <div className="flex gap-2">
              <input
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="flex-1 px-2 py-1 border border-blue-500 rounded font-medium text-lg"
                maxLength={56}
                autoFocus
              />
              <button onClick={handleSaveEdit} className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600">✓</button>
              <button onClick={handleCancelEdit} className="px-3 py-1 bg-slate-200 rounded text-sm hover:bg-slate-300">✗</button>
            </div>
          ) : (
            <div 
              className="text-blue-600 font-medium text-lg cursor-pointer hover:bg-blue-50 p-1 rounded"
              onClick={() => handleEditField(ad.id, 'title1', ad.title1)}
            >
              {ad.title1}
            </div>
          )}
          
          {ad.title2 && (
            editingAd?.id === ad.id && editingAd?.field === 'title2' ? (
              <div className="flex gap-2">
                <input
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="flex-1 px-2 py-1 border border-blue-500 rounded font-medium"
                  maxLength={30}
                  autoFocus
                />
                <button onClick={handleSaveEdit} className="px-3 py-1 bg-green-500 text-white rounded text-sm">✓</button>
                <button onClick={handleCancelEdit} className="px-3 py-1 bg-slate-200 rounded text-sm">✗</button>
              </div>
            ) : (
              <div 
                className="text-slate-700 font-medium cursor-pointer hover:bg-slate-50 p-1 rounded"
                onClick={() => handleEditField(ad.id, 'title2', ad.title2 || '')}
              >
                {ad.title2}
              </div>
            )
          )}
        </div>
        
        <div className="my-2 border-t border-slate-200"></div>
        
        {/* Текст */}
        <div className="mb-2">
          {editingAd?.id === ad.id && editingAd?.field === 'text' ? (
            <div className="flex gap-2">
              <textarea
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="flex-1 px-2 py-1 border border-blue-500 rounded"
                maxLength={81}
                rows={3}
                autoFocus
              />
              <div className="flex flex-col gap-1">
                <button onClick={handleSaveEdit} className="px-3 py-1 bg-green-500 text-white rounded text-sm">✓</button>
                <button onClick={handleCancelEdit} className="px-3 py-1 bg-slate-200 rounded text-sm">✗</button>
              </div>
            </div>
          ) : (
            <div 
              className="text-slate-600 whitespace-pre-line break-words overflow-wrap-anywhere cursor-pointer hover:bg-slate-50 p-1 rounded"
              onClick={() => handleEditField(ad.id, 'text', ad.text)}
            >
              {ad.text}
            </div>
          )}
          <div className="text-xs text-slate-400 mt-1">
            {ad.text.length}/81 символов • {ad.text.split(' ').length} слов
          </div>
        </div>        
        {/* Уточнения */}
        {ad.clarifications && ad.clarifications.length > 0 && (
          <div className="mt-2">
            <div className="text-sm text-slate-500 mb-1">Уточнения:</div>
            <div className="flex flex-wrap gap-1">
              {ad.clarifications.map((clar, idx) => (
                <span key={idx} className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">
                  {clar}
                </span>
              ))}
            </div>
          </div>
        )}
        
        {/* Быстрые ссылки */}
        {ad.fast_links && ad.fast_links.length > 0 && (
          <div className="mt-3">
            <div className="text-sm text-slate-500 mb-1">Быстрые ссылки ({ad.fast_links.length}):</div>
            <div className="space-y-1">
              {ad.fast_links.map((link, idx) => (
                <div key={idx} className="p-2 bg-slate-50 rounded border border-slate-100">
                  <div className="font-medium text-sm">{link.title}</div>
                  <div className="text-xs text-slate-600">{link.description}</div>
                  <div className="text-xs text-blue-600 break-all">{link.url}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Картинка */}
        {ad.image_url && (
          <div className="mt-3">
            <div className="text-sm text-slate-500 mb-2">Креатив:</div>
            <img 
              src={ad.image_url} 
              alt="Рекламный креатив" 
              className="w-full rounded border border-slate-200 max-h-48 object-contain"
            />
          </div>
        )}
      </div>
    );
  };

  const renderLibraryCampaigns = () => {
    if (isLoadingLibrary) {
      return (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="text-slate-500 mt-2">Загрузка библиотеки...</p>
        </div>
      );
    }

    if (libraryCampaigns.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="text-4xl mb-4">📚</div>
          <h3 className="text-lg font-medium text-slate-800 mb-2">Библиотека пуста</h3>
          <p className="text-slate-600">
            Сохраните сгенерированные объявления, чтобы они появились здесь
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {libraryCampaigns.map(campaign => (
          <div 
            key={campaign.id}
            className={`border rounded-lg p-4 cursor-pointer transition-all ${
              selectedCampaign === campaign.id 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-slate-200 hover:border-slate-300'
            }`}
            onClick={() => {
              setSelectedCampaign(campaign.id);
              loadCampaignAds(campaign.id);
            }}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="font-medium text-slate-800">{campaign.name}</div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded">
                    {campaign.platform === 'yandex' ? 'Яндекс' : 'VK'}
                  </span>
                  <span className="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded">
                    {campaign.campaign_type}
                  </span>
                  <span className="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded">
                    {campaign.ads_count} объявлений
                  </span>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setCampaignToDelete(campaign.id);
                }}
                className="text-red-500 hover:text-red-700 p-1"
                title="Удалить"
              >
                🗑️
              </button>
            </div>
            <div className="mt-2 text-xs text-slate-500">
              {new Date(campaign.created_at).toLocaleDateString('ru-RU')}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Заголовок и вкладки */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📢</span>
            <h1 className="text-2xl font-bold text-slate-800">PPC - Яндекс.Директ</h1>
          </div>
          
          {/* Вкладки */}
          <div className="flex border border-slate-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setActiveTab('generator')}
              className={`px-4 py-2 font-medium ${
                activeTab === 'generator'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              🎯 Генератор
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className={`px-4 py-2 font-medium ${
                activeTab === 'library'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              📚 Библиотека
            </button>
          </div>
        </div>
      </div>

      {/* Контент вкладок */}
      {activeTab === 'generator' ? (
        /* === ВКЛАДКА ГЕНЕРАТОРА === */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Форма */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Параметры</h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Бизнес */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Бизнес-профиль
                  </label>
                  <select
                    value={selectedBusiness}
                    onChange={(e) => setSelectedBusiness(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  >
                    <option value="">— Не выбирать —</option>
                    {businesses.map(business => (
                      <option key={business.id} value={business.id}>
                        {business.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Тип кампании */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Тип кампании
                  </label>
                  <select
                    value={selectedCampaignType}
                    onChange={(e) => setSelectedCampaignType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  >
                    {campaignTypes.map(type => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Описание */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Описание продукта *
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={5}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Например: Квартиры в новостройке бизнес-класса в центре Москвы. Срок сдачи - 2024 год. Рядом метро, парк, школа. Ипотека от 6%. Скидки до 10%."
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    💡 Укажите УТП, преимущества, особенности, целевое действие
                  </p>
                </div>

                {/* Ссылка */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Ссылка на лендинг *
                  </label>
                  <input
                    type="url"
                    name="landing_url"
                    value={formData.landing_url}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="https://example.com"
                  />
                </div>

                {/* UTM метки - раскрывающийся блок */}
                <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setShowUtm(!showUtm)}
                    className="flex items-center justify-between w-full text-sm font-medium text-slate-700"
                  >
                    <span>🔗 UTM-метки для отслеживания</span>
                    <svg
                      className={`w-4 h-4 transition-transform ${showUtm ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  
                  {showUtm && (
                    <div className="mt-3 space-y-2">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <label className="text-slate-600">utm_source:</label>
                          <input
                            type="text"
                            value={utmParams.utm_source}
                            onChange={(e) => setUtmParams({...utmParams, utm_source: e.target.value})}
                            className="w-full px-2 py-1 border border-slate-200 rounded mt-1"
                            placeholder="yandex"
                          />
                        </div>
                        <div>
                          <label className="text-slate-600">utm_medium:</label>
                          <input
                            type="text"
                            value={utmParams.utm_medium}
                            onChange={(e) => setUtmParams({...utmParams, utm_medium: e.target.value})}
                            className="w-full px-2 py-1 border border-slate-200 rounded mt-1"
                            placeholder="cpc"
                          />
                        </div>
                        <div>
                          <label className="text-slate-600">utm_campaign:</label>
                          <input
                            type="text"
                            value={utmParams.utm_campaign}
                            onChange={(e) => setUtmParams({...utmParams, utm_campaign: e.target.value})}
                            className="w-full px-2 py-1 border border-slate-200 rounded mt-1"
                            placeholder="campaign_name"
                          />
                        </div>
                        <div>
                          <label className="text-slate-600">utm_content:</label>
                          <input
                            type="text"
                            value={utmParams.utm_content}
                            onChange={(e) => setUtmParams({...utmParams, utm_content: e.target.value})}
                            className="w-full px-2 py-1 border border-slate-200 rounded mt-1"
                            placeholder="ad_1"
                          />
                        </div>
                      </div>
                      <p className="text-xs text-slate-500">
                        💡 Быстрые ссылки автоматически получат utm_content=bs_1, bs_2 и т.д.
                      </p>
                    </div>
                  )}
                </div>

                {/* Количество */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Количество: {formData.count}
                  </label>
                  <input
                    type="range"
                    name="count"
                    min="1"
                    max="10"
                    value={formData.count}
                    onChange={handleInputChange}
                    className="w-full"
                  />
                </div>

                {/* Картинки */}
                {(selectedCampaignType === 'rsya' || selectedCampaignType === 'epk') && (
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="include_images"
                      name="include_images"
                      checked={formData.include_images}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-slate-300 rounded"
                    />
                    <label htmlFor="include_images" className="ml-2 text-sm text-slate-700">
                      Генерировать картинки
                    </label>
                  </div>
                )}

                {/* Кнопка */}
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg disabled:opacity-50"
                >
                  {isGenerating ? 'Генерация...' : '⚡ Сгенерировать'}
                </button>
              </form>
            </div>
          </div>

          {/* Результаты */}
          <div className="lg:col-span-2">
            {generatedAds.length > 0 ? (
              <div className="space-y-6">
                {/* Заголовок */}
                <div className="flex flex-wrap gap-3 justify-between items-center">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">
                      Результаты ({generatedAds.length})
                    </h2>
                  </div>
                  
                  <div className="flex gap-3">
                    {/* Сохранение */}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={saveName}
                        onChange={(e) => setSaveName(e.target.value)}
                        placeholder="Название"
                        className="px-3 py-2 border border-slate-300 rounded text-sm"
                      />
                      <button
                        onClick={handleSaveToLibrary}
                        disabled={isSaving || !saveName.trim()}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-sm disabled:opacity-50"
                      >
                        {isSaving ? '...' : '💾'}
                      </button>
                    </div>
                    
                    <button
                      onClick={handleExportCSV}
                      disabled={exportLoading}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded text-sm disabled:opacity-50"
                    >
                      {exportLoading ? '...' : '📥 CSV'}
                    </button>
                  </div>
                </div>

                {/* Список объявлений */}
                <div className="space-y-4">
                  {generatedAds.map((ad, index) => (
                    <div key={ad.id} className="border border-slate-200 rounded-xl overflow-hidden">
                      {/* Заголовок */}
                      <div 
                        className="flex justify-between items-center p-4 bg-slate-50 hover:bg-slate-100 cursor-pointer"
                        onClick={() => setExpandedAd(expandedAd === index ? null : index)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                            {index + 1}
                          </div>
                          <div className="font-medium text-slate-800">
                            {ad.title1?.substring(0, 50)}...
                          </div>
                        </div>
                        <div className="text-slate-400">
                          {expandedAd === index ? '▲' : '▼'}
                        </div>
                      </div>

                      {/* Контент */}
                      {expandedAd === index && (
                        <div className="p-4">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Левая колонка - детали для редактирования */}
                            <div>
                              {renderAdPreview(ad)}
                            </div>
                            
                            {/* Правая колонка - превью как в Яндексе */}
                            <div>
                              <YandexAdPreview
                                title1={ad.title1}
                                title2={ad.title2}
                                text={ad.text}
                                display_url={ad.display_url}
                                fast_links={ad.fast_links}
                                image_url={ad.image_url}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Пустое состояние */
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-2xl">🎯</span>
                </div>
                <h3 className="text-lg font-medium text-slate-800 mb-2">Начните генерацию</h3>
                <p className="text-slate-600">
                  Заполните форму и нажмите «Сгенерировать»
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* === ВКЛАДКА БИБЛИОТЕКИ === */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Список кампаний */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Кампании</h2>
              {renderLibraryCampaigns()}
            </div>
          </div>

          {/* Объявления */}
          <div className="lg:col-span-2">
            {selectedCampaign && campaignAds.length > 0 ? (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">
                      Объявления ({campaignAds.length})
                    </h2>
                    <p className="text-slate-600 text-sm">
                      {libraryCampaigns.find(c => c.id === selectedCampaign)?.name}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setGeneratedAds(campaignAds);
                      setActiveTab('generator');
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm"
                  >
                    📋 Загрузить
                  </button>
                </div>

                <div className="space-y-3">
                  {campaignAds.map((ad, index) => {
                    const adKey = ad.db_id || String(ad.id);
                    const isExpanded = expandedLibAd === adKey;
                    
                    return (
                      <div key={adKey} className="border border-slate-200 rounded-xl overflow-hidden">
                        {/* Header - кликабельный */}
                        <div
                          onClick={() => setExpandedLibAd(isExpanded ? null : adKey)}
                          className="p-4 cursor-pointer hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="font-medium text-slate-800">Объявление #{index + 1}</div>
                              <div className="text-sm text-slate-600 mt-1 line-clamp-1">{ad.title1}</div>
                            </div>
                            <svg
                              className={`w-5 h-5 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </div>
                        </div>

                        {/* Content - раскрывается */}
                        {isExpanded && (
                          <div className="border-t border-slate-100 p-4 bg-slate-50">
                            {renderAdPreview(ad)}
                            
                            {/* Кнопки копирования */}
                            <div className="mt-4 flex gap-2 flex-wrap">
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(JSON.stringify(ad, null, 2));
                                  alert('JSON скопирован!');
                                }}
                                className="px-3 py-1 bg-slate-100 text-slate-700 rounded text-sm hover:bg-slate-200"
                              >
                                📋 JSON
                              </button>
                              <button
                                onClick={() => {
                                  const text = `${ad.title1}\n${ad.title2 || ''}\n${ad.text}`;
                                  navigator.clipboard.writeText(text);
                                  alert('Текст скопирован!');
                                }}
                                className="px-3 py-1 bg-slate-100 text-slate-700 rounded text-sm hover:bg-slate-200"
                              >
                                📝 Текст
                              </button>
                              {ad.fast_links && ad.fast_links.length > 0 && (
                                <button
                                  onClick={() => {
                                    const urls = ad.fast_links.map(l => l.url).join('\n');
                                    navigator.clipboard.writeText(urls);
                                    alert('URL скопированы!');
                                  }}
                                  className="px-3 py-1 bg-slate-100 text-slate-700 rounded text-sm hover:bg-slate-200"
                                >
                                  🔗 URL
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <span className="text-2xl">📂</span>
                </div>
                <h3 className="text-lg font-medium text-slate-800 mb-2">
                  {selectedCampaign ? 'Нет объявлений' : 'Выберите кампанию'}
                </h3>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Модалка удаления */}
      {campaignToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm mx-4">
            <h3 className="text-lg font-semibold text-slate-800 mb-3">Удалить кампанию?</h3>
            <p className="text-slate-600 mb-6">
              Это действие нельзя отменить.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setCampaignToDelete(null)}
                className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded hover:bg-slate-50"
              >
                Отмена
              </button>
              <button
                onClick={handleDeleteCampaign}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded"
              >
                Удалить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PPCGenerator;