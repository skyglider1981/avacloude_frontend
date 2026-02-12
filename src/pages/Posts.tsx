import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface BusinessProfile {
  id: string;
  name: string;
}

interface Post {
  id: string;
  name: string;
  platform: string;
  tov: string;
  rubric: string;
  text_content: string;
  hashtags: string;
  cta: string;
  media_prompt: string;
  status: string;
  scheduled_date: string | null;
  created_at: string;
}

interface ContentPlan {
  id: string;
  name: string;
  platform: string;
  tov: string;
  period: string;
  posts_plan: any;
}

interface PlanPost {
  day: string;
  rubric: string;
  topic: string;
  hook?: string;
  format?: string;
  week: number;
}

const PLATFORMS = ['VK', 'Telegram', 'Instagram', 'Facebook'];
const RUBRICS = [
  'Экспертный контент',
  'Продающий контент',
  'Вовлекающий контент',
  'Развлекательный контент',
  'Личный бренд',
  'Социальное доказательство',
  'Образовательный контент'
];

export default function Posts() {
  const [activeTab, setActiveTab] = useState<'generate' | 'from-plan' | 'posts'>('generate');
  
  // Данные
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [contentPlans, setContentPlans] = useState<ContentPlan[]>([]);
  
  // Форма генерации
  const [selectedBusiness, setSelectedBusiness] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('Telegram');
  const [selectedTov, setSelectedTov] = useState('Экспертный');
  const [selectedRubric, setSelectedRubric] = useState('Экспертный контент');
  const [topic, setTopic] = useState('');
  
  // Форма из контент-плана
  const [selectedPlan, setSelectedPlan] = useState<ContentPlan | null>(null);
  const [planPosts, setPlanPosts] = useState<PlanPost[]>([]);
  const [selectedPlanPost, setSelectedPlanPost] = useState<PlanPost | null>(null);
  
  // Состояние
  const [generating, setGenerating] = useState(false);
  const [generatedPost, setGeneratedPost] = useState<any>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editingPost, setEditingPost] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBusinesses();
    fetchPosts();
    fetchContentPlans();
  }, []);

  const fetchBusinesses = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      setBusinesses(data);
      if (data.length > 0 && !selectedBusiness) {
        setSelectedBusiness(data[0].id);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const fetchPosts = async () => {
    try {
      const data = await api.get('/api/copywriter/posts?limit=50');
      setPosts(data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const fetchContentPlans = async () => {
    try {
      const data = await api.get('/api/copywriter/content-plans');
      setContentPlans(data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleSelectPlan = (plan: ContentPlan) => {
    setSelectedPlan(plan);
    setSelectedPlanPost(null);
    
    // Извлекаем все посты из плана
    const allPosts: PlanPost[] = [];
    const postsPlan = typeof plan.posts_plan === 'string' 
      ? JSON.parse(plan.posts_plan) 
      : plan.posts_plan;
    
    if (Array.isArray(postsPlan)) {
      postsPlan.forEach((week: any) => {
        if (week.posts) {
          week.posts.forEach((post: any) => {
            allPosts.push({
              ...post,
              week: week.week
            });
          });
        }
      });
    }
    
    setPlanPosts(allPosts);
  };

  const handleGenerate = async () => {
    if (!selectedBusiness) {
      setError('Выберите бизнес-профиль');
      return;
    }

    setGenerating(true);
    setError(null);
    setGeneratedPost(null);

    try {
      const data = await api.post('/api/copywriter/post/generate', {
          business_id: selectedBusiness,
          platform: selectedPlatform,
          tov: selectedTov,
          rubric: selectedRubric,
          topic: topic || null,
        });

      if (data.success) {
        setGeneratedPost(data.post);
        fetchPosts();
      } else {
        setError(data.error || 'Ошибка генерации');
      }
    } catch (error) {
      console.error('Error:', error);
      setError('Ошибка соединения');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateFromPlan = async () => {
    if (!selectedBusiness || !selectedPlan || !selectedPlanPost) {
      setError('Выберите контент-план и тему');
      return;
    }

    setGenerating(true);
    setError(null);
    setGeneratedPost(null);

    try {
      const data = await api.post('/api/copywriter/post/generate', {
          business_id: selectedBusiness,
          platform: selectedPlan.platform,
          tov: selectedPlan.tov,
          rubric: selectedPlanPost.rubric,
          topic: selectedPlanPost.topic,
          content_plan_id: selectedPlan.id,
        });

      if (data.success) {
        setGeneratedPost(data.post);
        fetchPosts();
      } else {
        setError(data.error || 'Ошибка генерации');
      }
    } catch (error) {
      console.error('Error:', error);
      setError('Ошибка соединения');
    } finally {
      setGenerating(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    if (!window.confirm('Удалить пост?')) return;
    
    try {
      await fetch(`/api/copywriter/posts/${id}`, {
        method: 'DELETE',
      });
      setPosts(prev => prev.filter(p => p.id !== id));
      if (selectedPost?.id === id) setSelectedPost(null);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleSaveEdit = async (id: string) => {
    try {
      await fetch(`/api/copywriter/posts/${id}?text_content=${encodeURIComponent(editText)}`, {
        method: 'PUT',
      });
      setPosts(prev => prev.map(p => p.id === id ? { ...p, text_content: editText } : p));
      setEditingPost(null);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Опубликован': return 'bg-green-100 text-green-700';
      case 'Запланирован': return 'bg-blue-100 text-blue-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const renderGeneratedPost = () => {
    if (generating) {
      return (
        <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
          <div className="text-6xl mb-4 animate-pulse">✍️</div>
          <p className="text-slate-600">Генерируем пост...</p>
        </div>
      );
    }
    
    if (generatedPost) {
      return (
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-6 border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-slate-800">{generatedPost.title}</h3>
              <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-sm">Создан</span>
            </div>
            <div className="prose prose-sm max-w-none whitespace-pre-line text-slate-700 mb-4">
              {generatedPost.text}
            </div>
            
            {generatedPost.hashtags?.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-4">
                {generatedPost.hashtags.map((h: string, i: number) => (
                  <span key={i} className="text-blue-600 text-sm">{h}</span>
                ))}
              </div>
            )}

            {generatedPost.cta && (
              <div className="p-3 bg-blue-50 rounded-lg text-sm">
                <span className="font-medium">CTA:</span> {generatedPost.cta}
              </div>
            )}
          </div>

          {generatedPost.media_prompt && (
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <h4 className="font-medium text-slate-700 mb-2">🎨 Промпт для изображения</h4>
              <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded">{generatedPost.media_prompt}</p>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(generatedPost.media_prompt);
                  window.alert('Скопировано!');
                }}
                className="mt-2 text-sm text-blue-600 hover:underline"
              >
                📋 Скопировать
              </button>
            </div>
          )}
        </div>
      );
    }
    
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">📝 Посты</h1>
            <p className="text-slate-500">Генерация и управление постами</p>
          </div>
          
          <div className="flex bg-white rounded-lg border border-slate-200 p-1">
            <button
              onClick={() => setActiveTab('generate')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'generate' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              ✨ Генерация
            </button>
            <button
              onClick={() => setActiveTab('from-plan')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'from-plan' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              📅 Из контент-плана
            </button>
            <button
              onClick={() => setActiveTab('posts')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'posts' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              📋 Все посты ({posts.length})
            </button>
          </div>
        </div>

        {/* Вкладка Генерация */}
        {activeTab === 'generate' && (
          <div className="grid grid-cols-12 gap-6">
            {/* Настройки */}
            <div className="col-span-4 space-y-4">
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">БИЗНЕС-ПРОФИЛЬ</label>
                <select
                  value={selectedBusiness}
                  onChange={(e) => setSelectedBusiness(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">Выберите...</option>
                  {businesses.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">ПЛАТФОРМА</label>
                <div className="grid grid-cols-2 gap-2">
                  {PLATFORMS.map(p => (
                    <button
                      key={p}
                      onClick={() => setSelectedPlatform(p)}
                      className={`px-3 py-2 rounded-lg border text-sm transition-colors ${
                        selectedPlatform === p
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">ТОН ГОЛОСА</label>
                <select
                  value={selectedTov}
                  onChange={(e) => setSelectedTov(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option>Дружелюбный</option>
                  <option>Экспертный</option>
                  <option>Провокационный</option>
                  <option>Официальный</option>
                  <option>Нейтральный</option>
                </select>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">РУБРИКА</label>
                <select
                  value={selectedRubric}
                  onChange={(e) => setSelectedRubric(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {RUBRICS.map(r => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">ТЕМА (опционально)</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Оставьте пустым для автовыбора"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <button
                onClick={handleGenerate}
                disabled={generating || !selectedBusiness}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {generating ? '⏳ Генерация...' : '✨ Сгенерировать пост'}
              </button>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}
            </div>

            {/* Результат */}
            <div className="col-span-8">
              {renderGeneratedPost()}
              {!generating && !generatedPost && (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">📝</div>
                  <p className="text-slate-500">Настройте параметры и нажмите "Сгенерировать"</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Вкладка Из контент-плана */}
        {activeTab === 'from-plan' && (
          <div className="grid grid-cols-12 gap-6">
            {/* Выбор контент-плана */}
            <div className="col-span-4 space-y-4">
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">БИЗНЕС-ПРОФИЛЬ</label>
                <select
                  value={selectedBusiness}
                  onChange={(e) => setSelectedBusiness(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">Выберите...</option>
                  {businesses.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-3">КОНТЕНТ-ПЛАН</label>
                {contentPlans.length === 0 ? (
                  <p className="text-sm text-slate-500">Нет контент-планов. Создайте в разделе "Контент-план"</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {contentPlans.map(plan => (
                      <button
                        key={plan.id}
                        onClick={() => handleSelectPlan(plan)}
                        className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                          selectedPlan?.id === plan.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="font-medium text-sm truncate">{plan.name}</div>
                        <div className="text-xs text-slate-500">{plan.platform} • {plan.tov}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {selectedPlan && (
                <div className="bg-white rounded-xl p-4 border border-slate-200">
                  <label className="text-sm font-medium text-slate-700 block mb-3">ВЫБЕРИТЕ ТЕМУ</label>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {planPosts.map((post, i) => (
                      <button
                        key={i}
                        onClick={() => setSelectedPlanPost(post)}
                        className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                          selectedPlanPost === post
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">Нед {post.week}</span>
                          <span className="text-xs text-slate-500">{post.day}</span>
                        </div>
                        <div className="font-medium text-sm mt-1">{post.topic}</div>
                        <div className="text-xs text-slate-500">{post.rubric}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={handleGenerateFromPlan}
                disabled={generating || !selectedBusiness || !selectedPlan || !selectedPlanPost}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {generating ? '⏳ Генерация...' : '✨ Сгенерировать пост'}
              </button>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}
            </div>

            {/* Превью выбранной темы и результат */}
            <div className="col-span-8 space-y-4">
              {selectedPlanPost && !generatedPost && !generating && (
                <div className="bg-white rounded-xl p-4 border border-slate-200">
                  <h3 className="font-medium text-slate-800 mb-3">📋 Выбранная тема</h3>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm">{selectedPlan?.platform}</span>
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-sm">{selectedPlan?.tov}</span>
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-sm">Неделя {selectedPlanPost.week}</span>
                    </div>
                    <div className="text-lg font-medium text-slate-800 mt-2">{selectedPlanPost.topic}</div>
                    <div className="text-sm text-slate-600">
                      <span className="font-medium">Рубрика:</span> {selectedPlanPost.rubric}
                    </div>
                    {selectedPlanPost.hook && (
                      <div className="text-sm text-slate-600">
                        <span className="font-medium">Хук:</span> {selectedPlanPost.hook}
                      </div>
                    )}
                    {selectedPlanPost.format && (
                      <div className="text-sm text-slate-600">
                        <span className="font-medium">Формат:</span> {selectedPlanPost.format}
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {renderGeneratedPost()}
              
              {!selectedPlanPost && !generatedPost && !generating && (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">📅</div>
                  <p className="text-slate-500">Выберите контент-план и тему для генерации</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Вкладка Все посты */}
        {activeTab === 'posts' && (
          <div className="grid grid-cols-12 gap-6">
            <div className={selectedPost ? 'col-span-5' : 'col-span-12'}>
              {posts.length === 0 ? (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">📭</div>
                  <p className="text-slate-500">Нет сохранённых постов</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
                  {posts.map(post => (
                    <div
                      key={post.id}
                      onClick={() => setSelectedPost(post)}
                      className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                        selectedPost?.id === post.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-slate-800 line-clamp-1">{post.name}</div>
                          <div className="text-sm text-slate-500 line-clamp-2 mt-1">{post.text_content}</div>
                          <div className="flex gap-2 mt-2">
                            <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">{post.platform}</span>
                            <span className={`text-xs px-2 py-0.5 rounded ${getStatusColor(post.status)}`}>{post.status}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedPost && (
              <div className="col-span-7 space-y-4">
                <div className="bg-white rounded-xl p-4 border border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-medium text-slate-800">{selectedPost.name}</h2>
                    <div className="flex gap-2">
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm">{selectedPost.platform}</span>
                      <span className={`px-2 py-1 rounded text-sm ${getStatusColor(selectedPost.status)}`}>{selectedPost.status}</span>
                    </div>
                  </div>
                  
                  {editingPost === selectedPost.id ? (
                    <div>
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        rows={10}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg mb-2"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSaveEdit(selectedPost.id)}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm"
                        >
                          Сохранить
                        </button>
                        <button
                          onClick={() => setEditingPost(null)}
                          className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg text-sm"
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="prose prose-sm max-w-none whitespace-pre-line text-slate-700">
                      {selectedPost.text_content}
                    </div>
                  )}
                </div>

                {selectedPost.hashtags && (
                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <h3 className="font-medium text-slate-700 mb-2"># Хештеги</h3>
                    <p className="text-blue-600">{selectedPost.hashtags}</p>
                  </div>
                )}

                {selectedPost.media_prompt && (
                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <h3 className="font-medium text-slate-700 mb-2">🎨 Промпт для изображения</h3>
                    <p className="text-sm text-slate-600">{selectedPost.media_prompt}</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditText(selectedPost.text_content);
                      setEditingPost(selectedPost.id);
                    }}
                    className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200"
                  >
                    ✏️ Редактировать
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(selectedPost.text_content);
                      window.alert('Скопировано!');
                    }}
                    className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200"
                  >
                    📋 Копировать
                  </button>
                  <button
                    onClick={() => handleDeletePost(selectedPost.id)}
                    className="px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm hover:bg-red-100"
                  >
                    🗑️ Удалить
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
