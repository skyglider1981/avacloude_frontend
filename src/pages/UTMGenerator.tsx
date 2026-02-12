import { useState } from 'react';

// Пресеты источников с динамическими переменными
const SOURCE_PRESETS: Record<string, {
  name: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  utm_term: string;
  hints: Record<string, string>;
}> = {
  yandex: {
    name: 'Яндекс.Директ',
    utm_source: 'yandex',
    utm_medium: 'cpc',
    utm_campaign: '{campaign_id}',
    utm_content: '{ad_id}',
    utm_term: '{keyword}',
    hints: {
      utm_campaign: '{campaign_id} — ID кампании',
      utm_content: '{ad_id} — ID объявления',
      utm_term: '{keyword} — ключевое слово'
    }
  },
  vk: {
    name: 'VK Реклама',
    utm_source: 'vk',
    utm_medium: 'cpc',
    utm_campaign: '{campaign_id}',
    utm_content: '{ad_id}',
    utm_term: '',
    hints: {
      utm_campaign: '{campaign_id} — ID кампании',
      utm_content: '{ad_id} — ID объявления'
    }
  },
  google: {
    name: 'Google Ads',
    utm_source: 'google',
    utm_medium: 'cpc',
    utm_campaign: '{campaignid}',
    utm_content: '{creative}',
    utm_term: '{keyword}',
    hints: {
      utm_campaign: '{campaignid} — ID кампании',
      utm_content: '{creative} — ID креатива',
      utm_term: '{keyword} — ключевое слово'
    }
  },
  facebook: {
    name: 'Facebook / Meta',
    utm_source: 'facebook',
    utm_medium: 'cpc',
    utm_campaign: '{{campaign.id}}',
    utm_content: '{{ad.id}}',
    utm_term: '',
    hints: {
      utm_campaign: '{{campaign.id}} — ID кампании',
      utm_content: '{{ad.id}} — ID объявления'
    }
  },
  instagram: {
    name: 'Instagram',
    utm_source: 'instagram',
    utm_medium: 'cpc',
    utm_campaign: '{{campaign.id}}',
    utm_content: '{{ad.id}}',
    utm_term: '',
    hints: {
      utm_campaign: '{{campaign.id}} — ID кампании',
      utm_content: '{{ad.id}} — ID объявления'
    }
  },
  mytarget: {
    name: 'myTarget',
    utm_source: 'mytarget',
    utm_medium: 'cpc',
    utm_campaign: '{{campaign_id}}',
    utm_content: '{{banner_id}}',
    utm_term: '',
    hints: {
      utm_campaign: '{{campaign_id}} — ID кампании',
      utm_content: '{{banner_id}} — ID баннера'
    }
  },
  telegram: {
    name: 'Telegram Ads',
    utm_source: 'telegram',
    utm_medium: 'cpc',
    utm_campaign: '',
    utm_content: '',
    utm_term: '',
    hints: {}
  },
  youtube: {
    name: 'YouTube',
    utm_source: 'youtube',
    utm_medium: 'video',
    utm_campaign: '',
    utm_content: '',
    utm_term: '',
    hints: {}
  },
  email: {
    name: 'Email-рассылка',
    utm_source: 'email',
    utm_medium: 'email',
    utm_campaign: '',
    utm_content: '',
    utm_term: '',
    hints: {}
  },
  custom: {
    name: 'Произвольно',
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    utm_content: '',
    utm_term: '',
    hints: {}
  }
};

export default function UTMGenerator() {
  const [baseUrl, setBaseUrl] = useState('https://site.ru');
  const [selectedSource, setSelectedSource] = useState('yandex');
  
  // UTM параметры
  const [utmSource, setUtmSource] = useState(SOURCE_PRESETS.yandex.utm_source);
  const [utmMedium, setUtmMedium] = useState(SOURCE_PRESETS.yandex.utm_medium);
  const [utmCampaign, setUtmCampaign] = useState(SOURCE_PRESETS.yandex.utm_campaign);
  const [utmContent, setUtmContent] = useState(SOURCE_PRESETS.yandex.utm_content);
  const [utmTerm, setUtmTerm] = useState(SOURCE_PRESETS.yandex.utm_term);
  
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  const handleSourceChange = (source: string) => {
    setSelectedSource(source);
    const preset = SOURCE_PRESETS[source];
    if (preset) {
      setUtmSource(preset.utm_source);
      setUtmMedium(preset.utm_medium);
      setUtmCampaign(preset.utm_campaign);
      setUtmContent(preset.utm_content);
      setUtmTerm(preset.utm_term);
    }
  };

  const buildUrl = () => {
    const params: string[] = [];
    
    if (utmSource) params.push(`utm_source=${utmSource}`);
    if (utmMedium) params.push(`utm_medium=${utmMedium}`);
    if (utmCampaign) params.push(`utm_campaign=${utmCampaign}`);
    if (utmContent) params.push(`utm_content=${utmContent}`);
    if (utmTerm) params.push(`utm_term=${utmTerm}`);
    
    if (params.length === 0) return baseUrl;
    
    const separator = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${separator}${params.join('&')}`;
  };

  const handleCopy = async () => {
    const url = buildUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      
      // Добавляем в историю
      if (!history.includes(url)) {
        setHistory(prev => [url, ...prev].slice(0, 10));
      }
    } catch (err) {
      // Fallback для HTTP
      const textArea = document.createElement('textarea');
      textArea.value = url;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClear = () => {
    setUtmSource('');
    setUtmMedium('');
    setUtmCampaign('');
    setUtmContent('');
    setUtmTerm('');
    setSelectedSource('custom');
  };

  const currentHints = SOURCE_PRESETS[selectedSource]?.hints || {};

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Заголовок */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">🔗 UTM-генератор</h1>
          <p className="text-slate-500">Создание ссылок с UTM-метками для аналитики</p>
        </div>

        {/* Базовый URL */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 mb-4">
          <label className="text-sm font-medium text-slate-700 block mb-2">URL страницы</label>
          <div className="flex gap-2">
            <select 
              className="px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-600"
              value={baseUrl.startsWith('https://') ? 'https://' : 'http://'}
              onChange={(e) => {
                const protocol = e.target.value;
                const domain = baseUrl.replace(/^https?:\/\//, '');
                setBaseUrl(protocol + domain);
              }}
            >
              <option value="https://">https://</option>
              <option value="http://">http://</option>
            </select>
            <input
              type="text"
              value={baseUrl.replace(/^https?:\/\//, '')}
              onChange={(e) => {
                const protocol = baseUrl.startsWith('https://') ? 'https://' : 'http://';
                setBaseUrl(protocol + e.target.value);
              }}
              placeholder="site.ru/page"
              className="flex-1 px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        {/* Источник трафика */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 mb-4">
          <label className="text-sm font-medium text-slate-700 block mb-3">Источник трафика</label>
          <div className="grid grid-cols-5 gap-2">
            {Object.entries(SOURCE_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                onClick={() => handleSourceChange(key)}
                className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                  selectedSource === key
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* Обязательные параметры */}
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <h3 className="font-medium text-slate-800 mb-4">Обязательные параметры</h3>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm text-slate-600">Источник кампании:</label>
                  <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">utm_source</span>
                </div>
                <input
                  type="text"
                  value={utmSource}
                  onChange={(e) => setUtmSource(e.target.value)}
                  placeholder="yandex, google, vk..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm text-slate-600">Тип трафика:</label>
                  <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">utm_medium</span>
                </div>
                <input
                  type="text"
                  value={utmMedium}
                  onChange={(e) => setUtmMedium(e.target.value)}
                  placeholder="cpc, cpm, email, social..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm text-slate-600">Название кампании:</label>
                  <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">utm_campaign</span>
                </div>
                <input
                  type="text"
                  value={utmCampaign}
                  onChange={(e) => setUtmCampaign(e.target.value)}
                  placeholder="sale_2024, promo..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
                {currentHints.utm_campaign && (
                  <p className="text-xs text-slate-400 mt-1">💡 {currentHints.utm_campaign}</p>
                )}
              </div>
            </div>
          </div>

          {/* Необязательные параметры */}
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <h3 className="font-medium text-slate-800 mb-4">Необязательные параметры</h3>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm text-slate-600">Идентификатор объявления:</label>
                  <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded">utm_content</span>
                </div>
                <input
                  type="text"
                  value={utmContent}
                  onChange={(e) => setUtmContent(e.target.value)}
                  placeholder="banner_1, text_ad..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
                {currentHints.utm_content && (
                  <p className="text-xs text-slate-400 mt-1">💡 {currentHints.utm_content}</p>
                )}
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm text-slate-600">Ключевое слово:</label>
                  <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded">utm_term</span>
                </div>
                <input
                  type="text"
                  value={utmTerm}
                  onChange={(e) => setUtmTerm(e.target.value)}
                  placeholder="купить кроссовки..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
                {currentHints.utm_term && (
                  <p className="text-xs text-slate-400 mt-1">💡 {currentHints.utm_term}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Готовая ссылка */}
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-slate-800">Готовая ссылка</h3>
            <div className="flex gap-2">
              <button
                onClick={handleClear}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm flex items-center gap-1"
              >
                ✕ Очистить
              </button>
              <button
                onClick={handleCopy}
                className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors ${
                  copied 
                    ? 'bg-green-500 text-white' 
                    : 'bg-amber-400 text-amber-900 hover:bg-amber-500'
                }`}
              >
                {copied ? '✓ Скопировано!' : '📋 Копировать'}
              </button>
            </div>
          </div>
          
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 break-all font-mono text-sm text-slate-700">
            {buildUrl()}
          </div>
        </div>

        {/* История */}
        {history.length > 0 && (
          <div className="mt-4 bg-white rounded-xl p-4 border border-slate-200">
            <h3 className="font-medium text-slate-800 mb-3">📋 История ({history.length})</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {history.map((url, idx) => (
                <div 
                  key={idx}
                  className="flex items-center justify-between p-2 bg-slate-50 rounded-lg group"
                >
                  <span className="text-sm text-slate-600 truncate flex-1 mr-2 font-mono">{url}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(url);
                    }}
                    className="px-2 py-1 text-xs bg-slate-200 text-slate-600 rounded hover:bg-slate-300 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    📋
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Справка */}
        <div className="mt-4 bg-blue-50 rounded-xl p-4 border border-blue-100">
          <h3 className="font-medium text-blue-800 mb-2">💡 Справка по UTM-меткам</h3>
          <div className="text-sm text-blue-700 space-y-1">
            <p><strong>utm_source</strong> — источник трафика (yandex, google, vk)</p>
            <p><strong>utm_medium</strong> — тип трафика (cpc, cpm, email, social)</p>
            <p><strong>utm_campaign</strong> — название кампании</p>
            <p><strong>utm_content</strong> — идентификатор объявления для A/B тестов</p>
            <p><strong>utm_term</strong> — ключевое слово (для поисковой рекламы)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
