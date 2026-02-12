export default function Audiences() {
  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">Библиотека аудиторий</h1>
          <p className="text-sm text-slate-500">Расширенная фильтрация и сегментация</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 p-12 text-center">
        <div className="text-5xl mb-4">🎯</div>
        <h2 className="text-lg font-medium text-slate-800 mb-2">Раздел в разработке</h2>
        <p className="text-slate-500 max-w-md mx-auto">
          Здесь будет расширенная фильтрация аватаров по интересам, поведению и демографии 
          для формирования целевых аудиторий под рекламные кампании.
        </p>
      </div>
    </div>
  );
}
