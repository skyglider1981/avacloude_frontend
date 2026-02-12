import React from 'react';

const GoogleAds: React.FC = () => (
  <div className="p-6">
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
          <span className="text-red-600 font-bold">G</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-800">Google Ads</h1>
      </div>
      <div className="bg-white rounded-lg border border-slate-200 p-8 text-center">
        <div className="text-4xl mb-4">🔧</div>
        <h2 className="text-xl font-semibold text-slate-800 mb-2">В разработке</h2>
        <p className="text-slate-600">Генератор объявлений для Google Рекламы будет доступен позже</p>
      </div>
    </div>
  </div>
);

export default GoogleAds;