import { useState, useEffect } from 'react';

interface Format {
  key: string;
  name: string;
  size: string;
  ratio: string;
  description: string;
}

interface Style {
  key: string;
  name: string;
  icon: string;
  prompt_addon: string;
}

interface GeneratedImage {
  id?: string;
  image_url: string;
  revised_prompt: string;
  format: string;
  format_key?: string;
  style: string;
  style_key?: string;
  size: string;
}

interface LibraryCreative {
  id: string;
  prompt: string;
  image_url: string;
  revised_prompt: string;
  format: string;
  style: string;
  size: string;
  model: string;
  created_at: string;
}

export default function Creatives() {
  // Вкладки
  const [activeTab, setActiveTab] = useState<'generate' | 'library'>('generate');
  
  // Данные
  const [formats, setFormats] = useState<Format[]>([]);
  const [styles, setStyles] = useState<Style[]>([]);
  
  // Настройки генерации
  const [prompt, setPrompt] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('square');
  const [selectedStyle, setSelectedStyle] = useState('vibrant');
  const [selectedModel, setSelectedModel] = useState('dall-e-3');
  const [quality, setQuality] = useState('hd');
  const [count, setCount] = useState(2);
  const [saveToLibrary, setSaveToLibrary] = useState(true);
  
  // Референсные изображения
  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  const [activeRefTab, setActiveRefTab] = useState<'style' | 'character' | 'upload'>('style');
  
  // Состояние генерации
  const [generating, setGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  // Библиотека
  const [library, setLibrary] = useState<LibraryCreative[]>([]);
  const [libraryTotal, setLibraryTotal] = useState(0);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [selectedCreative, setSelectedCreative] = useState<LibraryCreative | null>(null);

  useEffect(() => {
    fetchFormats();
    fetchStyles();
  }, []);

  useEffect(() => {
    if (activeTab === 'library') {
      fetchLibrary();
    }
  }, [activeTab]);

  const fetchFormats = async () => {
    try {
      const response = await fetch('https://api.avacloude.com/api/creatives/formats');
      const data = await response.json();
      setFormats(data);
    } catch (error) {
      console.error('Error fetching formats:', error);
      setFormats([
        { key: 'square', name: 'Квадрат 1:1', size: '1024x1024', ratio: '1:1', description: 'Универсальный' },
        { key: 'banner', name: 'Баннер 2:1', size: '1792x1024', ratio: '2:1', description: 'Для рекламы' },
        { key: 'stories', name: 'Stories 9:16', size: '1024x1792', ratio: '9:16', description: 'Для Stories' },
      ]);
    }
  };

  const fetchStyles = async () => {
    try {
      const response = await fetch('https://api.avacloude.com/api/creatives/styles');
      const data = await response.json();
      setStyles(data);
    } catch (error) {
      console.error('Error fetching styles:', error);
      setStyles([
        { key: 'vibrant', name: 'Яркий', icon: '🌈', prompt_addon: '' },
        { key: 'minimal', name: 'Минимализм', icon: '⬜', prompt_addon: '' },
        { key: 'photo', name: 'Фотореализм', icon: '📷', prompt_addon: '' },
      ]);
    }
  };

  const fetchLibrary = async () => {
    setLibraryLoading(true);
    try {
      const response = await fetch('https://api.avacloude.com/api/creatives/library?limit=50');
      const data = await response.json();
      if (data.success) {
        setLibrary(data.creatives);
        setLibraryTotal(data.total);
      }
    } catch (error) {
      console.error('Error fetching library:', error);
    } finally {
      setLibraryLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Введите описание изображения');
      return;
    }

    setGenerating(true);
    setError(null);
    setGeneratedImages([]);

    try {
      const response = await fetch('https://api.avacloude.com/api/creatives/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          format_key: selectedFormat,
          style_key: selectedStyle,
          model: selectedModel,
          quality,
          count,
          reference_images: referenceImages,
          save_to_library: saveToLibrary,
        })
      });

      const data = await response.json();

      if (data.success) {
        setGeneratedImages(data.images);
      } else {
        setError(data.error || 'Ошибка генерации');
      }
    } catch (error) {
      console.error('Error generating:', error);
      setError('Ошибка соединения с сервером');
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteCreative = async (id: string) => {
    if (!window.confirm('Удалить креатив из библиотеки?')) return;
    
    try {
      const response = await fetch(`https://api.avacloude.com/api/creatives/library/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        setLibrary(prev => prev.filter(c => c.id !== id));
        setLibraryTotal(prev => prev - 1);
        if (selectedCreative?.id === id) {
          setSelectedCreative(null);
        }
      }
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setReferenceImages(prev => [...prev, base64]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeReferenceImage = (index: number) => {
    setReferenceImages(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">🎨 Генератор креативов</h1>
            <p className="text-slate-500">Создавайте рекламные изображения с помощью AI</p>
          </div>
          
          {/* Вкладки */}
          <div className="flex bg-white rounded-lg border border-slate-200 p-1">
            <button
              onClick={() => setActiveTab('generate')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'generate'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              ✨ Генерация
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'library'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              📚 Библиотека {libraryTotal > 0 && `(${libraryTotal})`}
            </button>
          </div>
        </div>

        {/* Вкладка Генерация */}
        {activeTab === 'generate' && (
          <div className="grid grid-cols-12 gap-6">
            {/* Левая панель - Настройки */}
            <div className="col-span-4 space-y-4">
              {/* Модель */}
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">МОДЕЛЬ</label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="dall-e-3">DALL-E 3 (OpenAI)</option>
                  <option value="flux">Flux 2 (Replicate)</option>
                </select>
              </div>

              {/* Опорные изображения */}
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-slate-700">ОПОРНЫЕ ИЗОБРАЖЕНИЯ</label>
                </div>
                
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <button
                    onClick={() => setActiveRefTab('style')}
                    className={`p-3 rounded-lg border text-center transition-colors ${
                      activeRefTab === 'style' 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xl mb-1">✨</div>
                    <div className="text-xs text-slate-600">Стиль</div>
                  </button>
                  <button
                    onClick={() => setActiveRefTab('character')}
                    className={`p-3 rounded-lg border text-center transition-colors ${
                      activeRefTab === 'character' 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xl mb-1">👤</div>
                    <div className="text-xs text-slate-600">Персонаж</div>
                  </button>
                  <label
                    className="p-3 rounded-lg border text-center cursor-pointer transition-colors border-slate-200 hover:border-slate-300"
                  >
                    <div className="text-xl mb-1">📤</div>
                    <div className="text-xs text-slate-600">Загрузить</div>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {referenceImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {referenceImages.map((img, i) => (
                      <div key={i} className="relative w-16 h-16">
                        <img 
                          src={img} 
                          alt={`Ref ${i+1}`} 
                          className="w-full h-full object-cover rounded-lg"
                        />
                        <button
                          onClick={() => removeReferenceImage(i)}
                          className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs hover:bg-red-600"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Запрос */}
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">ЗАПРОС</label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Опишите ваше изображение..."
                  rows={5}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {/* Количество и формат */}
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCount(Math.max(1, count - 1))}
                      className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center"
                    >
                      −
                    </button>
                    <span className="w-6 text-center font-medium">{count}</span>
                    <button
                      onClick={() => setCount(Math.min(4, count + 1))}
                      className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>

                  <select
                    value={selectedFormat}
                    onChange={(e) => setSelectedFormat(e.target.value)}
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                  >
                    {formats.map(f => (
                      <option key={f.key} value={f.key}>
                        {f.ratio} - {f.name}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => setQuality(quality === 'hd' ? 'standard' : 'hd')}
                    className={`px-3 py-2 rounded-lg border transition-colors ${
                      quality === 'hd'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    HD {quality === 'hd' ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {/* Сохранять в библиотеку */}
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveToLibrary}
                    onChange={(e) => setSaveToLibrary(e.target.checked)}
                    className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-slate-700">Сохранять в библиотеку</span>
                </label>
              </div>

              {/* Кнопка генерации */}
              <button
                onClick={handleGenerate}
                disabled={generating || !prompt.trim()}
                className="w-full py-3 bg-slate-800 text-white rounded-xl font-medium hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {generating ? (
                  <>
                    <span className="animate-spin">⏳</span>
                    Генерация...
                  </>
                ) : (
                  <>
                    ✨ Создать
                  </>
                )}
              </button>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}
            </div>

            {/* Правая панель - Результаты и стили */}
            <div className="col-span-8 space-y-4">
              {/* Стили */}
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-3">СТИЛЬ</label>
                <div className="flex flex-wrap gap-2">
                  {styles.map(style => (
                    <button
                      key={style.key}
                      onClick={() => setSelectedStyle(style.key)}
                      className={`px-4 py-2 rounded-lg border transition-colors flex items-center gap-2 ${
                        selectedStyle === style.key
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 hover:border-slate-300 text-slate-600'
                      }`}
                    >
                      <span>{style.icon}</span>
                      <span>{style.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Результаты генерации */}
              {generating ? (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4 animate-pulse">🎨</div>
                  <p className="text-slate-600">Генерируем {count} изображений...</p>
                  <p className="text-sm text-slate-400 mt-2">Это может занять 30-60 секунд</p>
                </div>
              ) : generatedImages.length > 0 ? (
                <div className="bg-white rounded-xl p-4 border border-slate-200">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium text-slate-800">✅ Результаты</h3>
                    <span className="text-sm text-slate-500">{generatedImages.length} изображений</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {generatedImages.map((img, i) => (
                      <div key={i} className="relative group">
                        <img
                          src={img.image_url}
                          alt={`Generated ${i + 1}`}
                          className="w-full rounded-lg shadow-sm"
                        />
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="px-2 py-1 bg-black/70 text-white text-xs rounded">
                            {img.size}
                          </span>
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-b-lg">
                          <div className="flex gap-2">
                            <a
                              href={img.image_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-1.5 bg-white text-slate-800 rounded text-sm text-center hover:bg-slate-100"
                            >
                              Открыть
                            </a>
                            <a
                              href={img.image_url}
                              download={`creative-${i + 1}.png`}
                              className="flex-1 py-1.5 bg-blue-600 text-white rounded text-sm text-center hover:bg-blue-700"
                            >
                              Скачать
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">🖼️</div>
                  <p className="text-slate-500">Введите описание и нажмите "Создать"</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Вкладка Библиотека */}
        {activeTab === 'library' && (
          <div className="grid grid-cols-12 gap-6">
            {/* Галерея */}
            <div className={selectedCreative ? 'col-span-8' : 'col-span-12'}>
              {libraryLoading ? (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-4xl animate-spin mb-4">⏳</div>
                  <p className="text-slate-500">Загрузка библиотеки...</p>
                </div>
              ) : library.length === 0 ? (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">📭</div>
                  <p className="text-slate-500">Библиотека пуста</p>
                  <p className="text-sm text-slate-400 mt-2">Сгенерируйте креативы во вкладке "Генерация"</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl p-4 border border-slate-200">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium text-slate-800">📚 Библиотека креативов</h3>
                    <span className="text-sm text-slate-500">{libraryTotal} изображений</span>
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {library.map(creative => (
                      <div 
                        key={creative.id} 
                        className={`relative group cursor-pointer rounded-lg overflow-hidden border-2 transition-colors ${
                          selectedCreative?.id === creative.id 
                            ? 'border-blue-500' 
                            : 'border-transparent hover:border-slate-300'
                        }`}
                        onClick={() => setSelectedCreative(creative)}
                      >
                        <img
                          src={creative.image_url}
                          alt={creative.prompt}
                          className="w-full aspect-square object-cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="text-white text-sm">👁️ Просмотр</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Детали выбранного креатива */}
            {selectedCreative && (
              <div className="col-span-4 space-y-4">
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <img
                    src={selectedCreative.image_url}
                    alt={selectedCreative.prompt}
                    className="w-full"
                  />
                </div>
                
                <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-3">
                  <div>
                    <label className="text-xs text-slate-500">Запрос</label>
                    <p className="text-sm text-slate-700">{selectedCreative.prompt}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-500">Формат</label>
                      <p className="text-sm text-slate-700">{selectedCreative.format || selectedCreative.size}</p>
                    </div>
                    <div>
                      <label className="text-xs text-slate-500">Стиль</label>
                      <p className="text-sm text-slate-700">{selectedCreative.style}</p>
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-xs text-slate-500">Дата</label>
                    <p className="text-sm text-slate-700">
                      {new Date(selectedCreative.created_at).toLocaleDateString('ru-RU')}
                    </p>
                  </div>
                  
                  <div className="flex gap-2 pt-2">
                    <a
                      href={selectedCreative.image_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm text-center hover:bg-slate-200"
                    >
                      Открыть
                    </a>
                    <a
                      href={selectedCreative.image_url}
                      download={`creative-${selectedCreative.id}.png`}
                      className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm text-center hover:bg-blue-700"
                    >
                      Скачать
                    </a>
                  </div>
                  
                  <button
                    onClick={() => handleDeleteCreative(selectedCreative.id)}
                    className="w-full py-2 text-red-600 hover:bg-red-50 rounded-lg text-sm transition-colors"
                  >
                    🗑️ Удалить
                  </button>
                </div>
                
                <button
                  onClick={() => setSelectedCreative(null)}
                  className="w-full py-2 text-slate-500 hover:text-slate-700 text-sm"
                >
                  ← Закрыть
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
