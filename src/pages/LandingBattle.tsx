import { useState, useEffect } from 'react';
import { api } from '../utils/api';

interface SavedLanding {
  id: string;
  product_name: string;
  blocks: any;
}

interface VoteDetail {
  avatar_id: string;
  avatar_name: string;
  vote: string;
  score_a: number;
  score_b: number;
  reasoning: string;
}

interface Battle {
  id: string;
  name: string;
  landing_a_id: string;
  landing_b_id: string;
  landing_a_name: string;
  landing_b_name: string;
  landing_a: { blocks: any };
  landing_b: { blocks: any };
  votes_a: number;
  votes_b: number;
  status: string;
  winner: string;
  winner_id?: string;
  scores: { a: number; b: number; votes: VoteDetail[] };
  analysis: string;
  recommendations: { avatar: string; text: string }[];
  created_at: string;
}

export default function LandingBattle() {
  const [landings, setLandings] = useState<SavedLanding[]>([]);
  const [battles, setBattles] = useState<Battle[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Создание батла
  const [showCreate, setShowCreate] = useState(false);
  const [battleName, setBattleName] = useState('');
  const [landingA, setLandingA] = useState('');
  const [landingB, setLandingB] = useState('');
  const [creating, setCreating] = useState(false);
  
  // Просмотр деталей
  const [selectedBattle, setSelectedBattle] = useState<Battle | null>(null);

  useEffect(() => {
    fetchLandings();
    fetchBattles();
  }, []);

  const fetchLandings = async () => {
    try {
      const data = await api.get('/api/landings/list');
      setLandings(data);
    } catch (err) { console.error(err); }
  };

  const fetchBattles = async () => {
    setLoading(true);
    try {
      const data = await api.get('/api/landing-battles/list');
      setBattles(data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleCreateBattle = async () => {
    if (!battleName || !landingA || !landingB) {
      alert('Заполните все поля');
      return;
    }
    if (landingA === landingB) {
      alert('Выберите разные лендинги');
      return;
    }

    setCreating(true);
    try {
      const data = await api.post('/api/landing-battles/create', {
        name: battleName,
        landing_a_id: landingA,
        landing_b_id: landingB
      });
      
      if (data.success) {
        setShowCreate(false);
        setBattleName('');
        setLandingA('');
        setLandingB('');
        fetchBattles();
        alert(`✅ Битва завершена!\n\n${data.result.analysis}`);
      } else {
        alert('Ошибка: ' + data.error);
      }
    } catch (err) {
      alert('Ошибка создания');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteBattle = async (battleId: string) => {
    if (!window.confirm('Удалить битву?')) return;
    try {
      await api.delete(`/api/landing-battles/${battleId}`);
      fetchBattles();
    } catch (err) {
      alert('Ошибка удаления');
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">⚔️ Битва лендингов</h1>
          <p className="text-sm text-slate-500">Аватары голосуют за лучший вариант</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
          + Создать битву
        </button>
      </div>

      {/* Список битв */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin text-4xl">⚔️</div>
          <p className="text-slate-500 mt-2">Загрузка...</p>
        </div>
      ) : battles.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <div className="text-6xl mb-4">⚔️</div>
          <p className="text-slate-500 mb-4">Нет битв</p>
          <p className="text-sm text-slate-400 mb-4">
            Создайте битву — ваши аватары проголосуют за лучший лендинг
          </p>
          <button onClick={() => setShowCreate(true)} className="text-blue-600 hover:underline">
            Создать первую битву →
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {battles.map(battle => {
            const totalVotes = battle.votes_a + battle.votes_b;
            const percentA = totalVotes > 0 ? Math.round((battle.votes_a / totalVotes) * 100) : 50;
            const percentB = totalVotes > 0 ? Math.round((battle.votes_b / totalVotes) * 100) : 50;

            return (
              <div key={battle.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {/* Header */}
                <div className="p-4 border-b flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800">{battle.name}</h3>
                    <p className="text-sm text-slate-500">{battle.analysis}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setSelectedBattle(battle)}
                      className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-sm hover:bg-blue-200">
                      👁️ Детали
                    </button>
                    <button onClick={() => handleDeleteBattle(battle.id)}
                      className="px-3 py-1.5 bg-red-100 text-red-600 rounded-lg text-sm hover:bg-red-200">
                      🗑️
                    </button>
                  </div>
                </div>

                {/* Сравнение */}
                <div className="grid grid-cols-2 divide-x">
                  {/* Вариант A */}
                  <div className={`p-4 ${battle.winner === 'a' ? 'bg-green-50' : ''}`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-bold text-blue-600">Вариант A</span>
                      {battle.winner === 'a' && (
                        <span className="text-green-600 font-bold text-sm">🏆 Победитель</span>
                      )}
                    </div>
                    <div className="bg-gradient-to-br from-blue-500 to-purple-500 text-white p-4 rounded-lg mb-3">
                      <div className="font-bold line-clamp-2 text-sm">
                        {battle.landing_a?.blocks?.hero?.headline || battle.landing_a_name}
                      </div>
                      <div className="text-xs opacity-80 mt-1 line-clamp-2">
                        {battle.landing_a?.blocks?.hero?.subheadline}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600">{battle.votes_a}</div>
                      <div className="text-sm text-slate-500">голосов ({percentA}%)</div>
                      {battle.scores && (
                        <div className="text-xs text-slate-400 mt-1">Ср. балл: {battle.scores.a}</div>
                      )}
                    </div>
                  </div>

                  {/* Вариант B */}
                  <div className={`p-4 ${battle.winner === 'b' ? 'bg-green-50' : ''}`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-bold text-purple-600">Вариант B</span>
                      {battle.winner === 'b' && (
                        <span className="text-green-600 font-bold text-sm">🏆 Победитель</span>
                      )}
                    </div>
                    <div className="bg-gradient-to-br from-purple-500 to-pink-500 text-white p-4 rounded-lg mb-3">
                      <div className="font-bold line-clamp-2 text-sm">
                        {battle.landing_b?.blocks?.hero?.headline || battle.landing_b_name}
                      </div>
                      <div className="text-xs opacity-80 mt-1 line-clamp-2">
                        {battle.landing_b?.blocks?.hero?.subheadline}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-purple-600">{battle.votes_b}</div>
                      <div className="text-sm text-slate-500">голосов ({percentB}%)</div>
                      {battle.scores && (
                        <div className="text-xs text-slate-400 mt-1">Ср. балл: {battle.scores.b}</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Прогресс бар */}
                <div className="h-3 flex">
                  <div className="bg-blue-500 transition-all flex items-center justify-center text-white text-xs" style={{ width: `${percentA}%` }}>
                    {percentA > 15 && `${percentA}%`}
                  </div>
                  <div className="bg-purple-500 transition-all flex items-center justify-center text-white text-xs" style={{ width: `${percentB}%` }}>
                    {percentB > 15 && `${percentB}%`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Модалка создания */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-2">⚔️ Новая битва</h2>
            <p className="text-sm text-slate-500 mb-4">
              Аватары вашего бизнеса проголосуют за лучший лендинг
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm text-slate-600 block mb-1">Название битвы</label>
                <input type="text" value={battleName} onChange={(e) => setBattleName(e.target.value)}
                  placeholder="Например: Тест заголовков для SaaS"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </div>
              
              <div>
                <label className="text-sm text-slate-600 block mb-1">Вариант A</label>
                <select value={landingA} onChange={(e) => setLandingA(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg">
                  <option value="">— Выберите лендинг —</option>
                  {landings.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.product_name} - {l.blocks?.hero?.headline?.substring(0, 40) || 'Без заголовка'}...
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="text-sm text-slate-600 block mb-1">Вариант B</label>
                <select value={landingB} onChange={(e) => setLandingB(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg">
                  <option value="">— Выберите лендинг —</option>
                  {landings.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.product_name} - {l.blocks?.hero?.headline?.substring(0, 40) || 'Без заголовка'}...
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bg-blue-50 rounded-lg p-3 mt-4 text-sm text-blue-800">
              💡 После создания битвы каждый аватар проанализирует оба лендинга и проголосует за тот, который лучше решает его боли
            </div>

            <div className="flex gap-2 mt-6">
              <button onClick={handleCreateBattle} disabled={creating}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
                {creating ? '⚡ Аватары голосуют...' : '🚀 Запустить битву'}
              </button>
              <button onClick={() => setShowCreate(false)} disabled={creating}
                className="flex-1 py-2 bg-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-300 disabled:opacity-50">
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модалка деталей */}
      {selectedBattle && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between">
              <h2 className="text-xl font-bold">{selectedBattle.name}</h2>
              <button onClick={() => setSelectedBattle(null)} className="text-slate-500 hover:text-slate-700 text-xl">
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[70vh]">
              {/* Результат */}
              <div className="bg-slate-100 rounded-xl p-4 mb-6">
                <div className="text-lg font-bold text-center mb-2">
                  {selectedBattle.winner === 'a' && '🏆 Победил вариант A'}
                  {selectedBattle.winner === 'b' && '🏆 Победил вариант B'}
                  {selectedBattle.winner === 'tie' && '🤝 Ничья'}
                </div>
                <p className="text-center text-slate-600">{selectedBattle.analysis}</p>
              </div>

              {/* Голоса аватаров */}
              <h3 className="font-bold text-slate-800 mb-3">👥 Голоса аватаров</h3>
              <div className="space-y-3">
                {selectedBattle.scores?.votes?.map((vote, i) => (
                  <div key={i} className={`p-4 rounded-xl border-2 ${vote.vote === 'a' ? 'border-blue-200 bg-blue-50' : 'border-purple-200 bg-purple-50'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold">{vote.avatar_name}</span>
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-1 rounded text-sm ${vote.vote === 'a' ? 'bg-blue-500 text-white' : 'bg-purple-500 text-white'}`}>
                          Выбрал {vote.vote.toUpperCase()}
                        </span>
                        <span className="text-sm text-slate-500">
                          A: {vote.score_a}/10 | B: {vote.score_b}/10
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 italic">"{vote.reasoning}"</p>
                  </div>
                ))}
              </div>

              {/* Рекомендации */}
              {selectedBattle.recommendations && selectedBattle.recommendations.length > 0 && (
                <>
                  <h3 className="font-bold text-slate-800 mt-6 mb-3">💡 Инсайты</h3>
                  <div className="space-y-2">
                    {selectedBattle.recommendations.map((rec, i) => (
                      <div key={i} className="p-3 bg-yellow-50 rounded-lg text-sm">
                        <span className="font-medium">{rec.avatar}:</span> {rec.text}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
            
            <div className="p-4 border-t">
              <button onClick={() => setSelectedBattle(null)}
                className="w-full py-2 bg-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-300">
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
