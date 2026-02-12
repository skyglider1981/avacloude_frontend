import React from 'react';

interface FastLink {
  title: string;
  description: string;
  url: string;
}

interface YandexAdPreviewProps {
  title1: string;
  title2?: string;
  text: string;
  display_url?: string;
  fast_links?: FastLink[];
  image_url?: string;
}

export default function YandexAdPreview({
  title1,
  title2,
  text,
  display_url,
  fast_links,
  image_url
}: YandexAdPreviewProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm max-w-sm">
      {/* Заголовок секции */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-slate-500 font-medium">Предпросмотр</span>
        <span className="text-xs text-slate-400">Условия показа</span>
      </div>

      {/* Вертикальный вариант */}
      <div className="bg-slate-50 rounded-lg p-3">
        {/* Картинка */}
        {image_url && (
          <div className="relative mb-3 rounded overflow-hidden">
            <img 
              src={image_url} 
              alt="Ad creative" 
              className="w-full h-40 object-cover"
            />
            <div className="absolute top-2 left-2 px-2 py-1 bg-white/90 rounded text-xs font-medium text-red-600">
              РЕКЛАМА
            </div>
            <button className="absolute top-2 right-2 w-6 h-6 bg-white/90 rounded-full flex items-center justify-center text-slate-600 hover:bg-white">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
          </div>
        )}

        {/* Домен */}
        {display_url && (
          <div className="flex items-center gap-1 mb-2">
            <svg className="w-3 h-3 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
            <span className="text-xs text-slate-600">{display_url}</span>
          </div>
        )}

        {/* Заголовок */}
        <div className="mb-2">
          <h3 className="text-base font-medium text-slate-900 leading-snug">
            {title1}
          </h3>
          {title2 && (
            <p className="text-sm text-slate-700 mt-1">
              {title2}
            </p>
          )}
        </div>

        {/* Текст */}
        <p className="text-sm text-slate-600 leading-relaxed mb-3">
          {text}
        </p>

        {/* Быстрые ссылки */}
        {fast_links && fast_links.length > 0 && (
          <div className="space-y-1 border-t border-slate-200 pt-3">
            {fast_links.slice(0, 4).map((link, idx) => (
              <div 
                key={idx}
                className="flex items-start gap-2 p-2 rounded hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <svg className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-800 truncate">
                    {link.title}
                  </div>
                  {link.description && (
                    <div className="text-xs text-slate-500 line-clamp-1">
                      {link.description}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Кнопка CTA */}
        <button className="w-full mt-3 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded transition-colors">
          Узнать больше
        </button>
      </div>
    </div>
  );
}
