import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface BusinessProfile {
  id: string;
  name: string;
}

interface Email {
  id: string;
  name: string;
  text_content: string;
  cta: string;
  status: string;
  created_at: string;
}

const EMAIL_TYPES = [
  { key: 'welcome', name: 'Приветственная серия', description: 'Для новых подписчиков' },
  { key: 'nurturing', name: 'Прогревающая серия', description: 'Знакомство с продуктом' },
  { key: 'sales', name: 'Продающая серия', description: 'Ведёт к покупке' },
  { key: 'reactivation', name: 'Реактивация', description: 'Возвращение неактивных' },
];

export default function EmailSequences() {
  const [activeTab, setActiveTab] = useState<'generate' | 'emails'>('generate');
  
  // Данные
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [emails, setEmails] = useState<Email[]>([]);
  
  // Форма
  const [selectedBusiness, setSelectedBusiness] = useState('');
  const [selectedTov, setSelectedTov] = useState('Дружелюбный');
  const [selectedType, setSelectedType] = useState('welcome');
  const [emailsCount, setEmailsCount] = useState(5);
  
  // Состояние
  const [generating, setGenerating] = useState(false);
  const [generatedSequence, setGeneratedSequence] = useState<any>(null);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBusinesses();
    fetchEmails();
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

  const fetchEmails = async () => {
    try {
      const data = await api.get('/api/copywriter/posts?limit=100');
      // Фильтруем только email
      setEmails(data.filter((p: any) => p.platform === 'Email'));
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleGenerate = async () => {
    if (!selectedBusiness) {
      setError('Выберите бизнес-профиль');
      return;
    }

    setGenerating(true);
    setError(null);
    setGeneratedSequence(null);

    try {
      const data = await api.post('/api/copywriter/email-sequence/generate', {
          business_id: selectedBusiness,
          tov: selectedTov,
          sequence_type: selectedType,
          emails_count: emailsCount,
        });

      if (data.success) {
        setGeneratedSequence(data.sequence);
        fetchEmails();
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

  const handleDeleteEmail = async (id: string) => {
    if (!window.confirm('Удалить письмо?')) return;
    
    try {
      await fetch(`/api/copywriter/posts/${id}`, {
        method: 'DELETE',
      });
      setEmails(prev => prev.filter(e => e.id !== id));
      if (selectedEmail?.id === id) setSelectedEmail(null);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const selectedTypeInfo = EMAIL_TYPES.find(t => t.key === selectedType);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">📧 Email-цепочки</h1>
            <p className="text-slate-500">Генерация автоматических email-серий</p>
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
              onClick={() => setActiveTab('emails')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'emails' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              📋 Все письма ({emails.length})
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
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">Выберите...</option>
                  {businesses.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <label className="text-sm font-medium text-slate-700 block mb-2">ТИП ЦЕПОЧКИ</label>
                <div className="space-y-2">
                  {EMAIL_TYPES.map(type => (
                    <button
                      key={type.key}
                      onClick={() => setSelectedType(type.key)}
                      className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                        selectedType === type.key
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="font-medium text-sm">{type.name}</div>
                      <div className="text-xs text-slate-500">{type.description}</div>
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
                <label className="text-sm font-medium text-slate-700 block mb-2">КОЛИЧЕСТВО ПИСЕМ</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="3"
                    max="10"
                    value={emailsCount}
                    onChange={(e) => setEmailsCount(parseInt(e.target.value))}
                    className="flex-1"
                  />
                  <span className="w-8 text-center font-medium">{emailsCount}</span>
                </div>
              </div>

              <button
                onClick={handleGenerate}
                disabled={generating || !selectedBusiness}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {generating ? '⏳ Генерация...' : '✨ Сгенерировать цепочку'}
              </button>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}
            </div>

            {/* Результат */}
            <div className="col-span-8">
              {generating ? (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4 animate-pulse">📧</div>
                  <p className="text-slate-600">Генерируем email-цепочку...</p>
                  <p className="text-sm text-slate-400 mt-2">Это может занять минуту</p>
                </div>
              ) : generatedSequence ? (
                <div className="space-y-4">
                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <h3 className="font-medium text-slate-800 mb-1">{generatedSequence.sequence_name}</h3>
                    <p className="text-sm text-slate-500">{generatedSequence.goal}</p>
                  </div>

                  <div className="space-y-3">
                    {generatedSequence.emails?.map((email: any, i: number) => (
                      <div key={i} className="bg-white rounded-xl p-4 border border-slate-200">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-8 h-8 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-medium">
                            {email.day}
                          </div>
                          <div>
                            <div className="font-medium text-slate-800">День {email.day}</div>
                            <div className="text-sm text-slate-500">{email.subject}</div>
                          </div>
                        </div>
                        
                        {email.preview && (
                          <div className="text-xs text-slate-400 mb-2">Прехедер: {email.preview}</div>
                        )}
                        
                        <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-line bg-slate-50 p-3 rounded-lg">
                          {email.body}
                        </div>
                        
                        {email.cta && (
                          <div className="mt-3 p-2 bg-blue-50 rounded text-sm">
                            <span className="font-medium">CTA:</span> {email.cta}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">📧</div>
                  <p className="text-slate-500">Выберите тип цепочки и нажмите "Сгенерировать"</p>
                  <div className="mt-4 p-4 bg-slate-50 rounded-lg text-left max-w-md mx-auto">
                    <div className="font-medium text-slate-700 mb-2">{selectedTypeInfo?.name}</div>
                    <div className="text-sm text-slate-500">{selectedTypeInfo?.description}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Вкладка Все письма */}
        {activeTab === 'emails' && (
          <div className="grid grid-cols-12 gap-6">
            <div className={selectedEmail ? 'col-span-5' : 'col-span-12'}>
              {emails.length === 0 ? (
                <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
                  <div className="text-6xl mb-4">📭</div>
                  <p className="text-slate-500">Нет сохранённых писем</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
                  {emails.map(email => (
                    <div
                      key={email.id}
                      onClick={() => setSelectedEmail(email)}
                      className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                        selectedEmail?.id === email.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="font-medium text-slate-800 line-clamp-1">{email.name}</div>
                      <div className="text-sm text-slate-500 line-clamp-2 mt-1">{email.text_content}</div>
                      <div className="text-xs text-slate-400 mt-2">
                        {new Date(email.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedEmail && (
              <div className="col-span-7 space-y-4">
                <div className="bg-white rounded-xl p-4 border border-slate-200">
                  <h2 className="text-lg font-medium text-slate-800 mb-3">{selectedEmail.name}</h2>
                  <div className="prose prose-sm max-w-none whitespace-pre-line text-slate-700">
                    {selectedEmail.text_content}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(selectedEmail.text_content);
                      window.alert('Скопировано!');
                    }}
                    className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200"
                  >
                    📋 Копировать
                  </button>
                  <button
                    onClick={() => handleDeleteEmail(selectedEmail.id)}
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
