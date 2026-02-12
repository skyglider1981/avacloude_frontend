export default function MediaplanOther() {
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">📣 Медиапланирование: Другие каналы</h1>
          <p className="text-slate-500">Посевы, рассылки, инфлюенсеры</p>
        </div>

        <div className="bg-white rounded-xl p-12 border border-slate-200 text-center">
          <div className="text-6xl mb-4">🚧</div>
          <h2 className="text-xl font-medium text-slate-800 mb-2">Раздел в разработке</h2>
          <p className="text-slate-500 max-w-md mx-auto">
            Здесь будет расчёт медиапланов для:
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">📱 Посевы в Telegram</span>
            <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">📧 Email-рассылки</span>
            <span className="px-3 py-1 bg-pink-100 text-pink-700 rounded-full text-sm">👤 Инфлюенсеры</span>
            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">📰 PR и публикации</span>
          </div>
        </div>
      </div>
    </div>
  );
}
