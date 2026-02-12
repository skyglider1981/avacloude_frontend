import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HomeIcon,
  LightBulbIcon,
  BuildingOfficeIcon,
  UserGroupIcon,
  MegaphoneIcon,
  DocumentTextIcon,
  PresentationChartLineIcon,
  RocketLaunchIcon,
  BeakerIcon,
  FunnelIcon,
  WrenchIcon,
  ChevronDownIcon,
  TvIcon,
} from '@heroicons/react/24/outline';

interface User {
  id: string;
  email: string;
  name: string;
  account_type: string;
  role: string;
  tokens_balance: number;
}

interface SidebarProps {
  user: User;
  onLogout: () => void;
}

// Компонент раскрывающейся секции
function ExpandableSection({ 
  icon: Icon, 
  title, 
  sectionKey, 
  expanded, 
  onToggle, 
  children 
}: { 
  icon: any; 
  title: string; 
  sectionKey: string; 
  expanded: Set<string>; 
  onToggle: (key: string) => void; 
  children: React.ReactNode;
}) {
  const isExpanded = expanded.has(sectionKey);
  
  return (
    <div>
      <motion.button
        whileHover={{ x: 4 }}
        onClick={() => onToggle(sectionKey)}
        className="w-full flex items-center justify-between px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
      >
        <span className="flex items-center gap-3">
          <Icon className="w-5 h-5" />
          {title}
        </span>
        <motion.div
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.3 }}
        >
          <ChevronDownIcon className="w-4 h-4" />
        </motion.div>
      </motion.button>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-1 space-y-1 overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Sidebar({ user, onLogout }: SidebarProps) {
  const [expanded, setExpanded] = useState<Set<string>>(
    new Set(['/business', '/segments', '/copywriter', '/landings', '/traffic'])
  );

  const toggleSection = (section: string) => {
    setExpanded(prev => {
      const newSet = new Set(prev);
      if (newSet.has(section)) {
        newSet.delete(section);
      } else {
        newSet.add(section);
      }
      return newSet;
    });
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-700 font-medium'
        : 'text-slate-600 hover:bg-slate-50'
    }`;

  const subLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2 ml-4 rounded-lg text-sm transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-700 font-medium'
        : 'text-slate-500 hover:bg-slate-50'
    }`;

  const getAccountTypeLabel = (type: string) => {
    switch (type) {
      case 'agency': return '🏢 Агентство';
      case 'marketer': return '🧑‍💻 Маркетолог';
      case 'business': return '💼 Бизнес';
      default: return type;
    }
  };

  return (
    <aside className="w-56 bg-white border-r border-slate-200 flex flex-col">
      {/* Логотип с анимацией */}
      <motion.div 
        className="p-4 border-b border-slate-100"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-2">
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
          >
            <RocketLaunchIcon className="w-7 h-7 text-blue-600" />
          </motion.div>
          <div>
            <span className="font-bold text-slate-800 text-lg">Avacloude</span>
            <div className="text-xs text-slate-500">Marketing OS</div>
          </div>
        </div>
      </motion.div>

      {/* Навигация */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {/* Дашборд */}
        <motion.div whileHover={{ x: 4 }} transition={{ duration: 0.2 }}>
          <NavLink to="/" className={linkClass}>
            <HomeIcon className="w-5 h-5" /> Дашборд
          </NavLink>
        </motion.div>

        {/* Валидация идеи */}
        <motion.div whileHover={{ x: 4 }} transition={{ duration: 0.2 }}>
          <NavLink to="/idea-validation" className={linkClass}>
            <LightBulbIcon className="w-5 h-5" /> Валидация идеи
          </NavLink>
        </motion.div>

        {/* Бизнес-профиль */}
        <ExpandableSection 
          icon={BuildingOfficeIcon} 
          title="Бизнес-профиль" 
          sectionKey="/business" 
          expanded={expanded} 
          onToggle={toggleSection}
        >
          <NavLink to="/strategy/utp" className={subLinkClass}>УТП</NavLink>
          <NavLink to="/strategy/products" className={subLinkClass}>Продукты</NavLink>
          <NavLink to="/strategy/product-map" className={subLinkClass}>Карта продукта</NavLink>
          <NavLink to="/strategy/jtbd" className={subLinkClass}>JTBD</NavLink>
          <NavLink to="/strategy/cjm" className={subLinkClass}>CJM</NavLink>
          <NavLink to="/strategy/swot" className={subLinkClass}>SWOT-TOWS</NavLink>
        </ExpandableSection>

        {/* Сегменты и ЦА */}
        <ExpandableSection 
          icon={UserGroupIcon} 
          title="Сегменты и ЦА" 
          sectionKey="/segments" 
          expanded={expanded} 
          onToggle={toggleSection}
        >
          <NavLink to="/segments" className={subLinkClass}>Сегменты</NavLink>
          <NavLink to="/avatars" className={subLinkClass}>Аватары</NavLink>
        </ExpandableSection>

        {/* Исследования */}
        <ExpandableSection 
          icon={BeakerIcon} 
          title="Исследования" 
          sectionKey="/research" 
          expanded={expanded} 
          onToggle={toggleSection}
        >
          <NavLink to="/interviews" className={subLinkClass}>Интервью</NavLink>
          <NavLink to="/experiments" className={subLinkClass}>Эксперименты</NavLink>
          <NavLink to="/interactive" className={subLinkClass}>💬 Интерактив</NavLink>
          <NavLink to="/copy/headline-battle" className={subLinkClass}>⚔️ Битва офферов</NavLink>
        </ExpandableSection>

        {/* Копирайтер */}
        <ExpandableSection 
          icon={DocumentTextIcon} 
          title="Копирайтер" 
          sectionKey="/copywriter" 
          expanded={expanded} 
          onToggle={toggleSection}
        >
          <NavLink to="/copy/content-plan" className={subLinkClass}>Контент-план</NavLink>
          <NavLink to="/copy/posts" className={subLinkClass}>Посты</NavLink>
          <NavLink to="/copy/scripts" className={subLinkClass}>Скрипты</NavLink>
          <NavLink to="/copy/emails" className={subLinkClass}>Email-рассылки</NavLink>
        </ExpandableSection>

        {/* Лендинги */}
        <ExpandableSection 
          icon={PresentationChartLineIcon} 
          title="Лендинги" 
          sectionKey="/landings" 
          expanded={expanded} 
          onToggle={toggleSection}
        >
          <NavLink to="/landings/generator" className={subLinkClass}>Генератор</NavLink>
          <NavLink to="/landings/saved" className={subLinkClass}>Сохранённые</NavLink>
          <NavLink to="/landings/battle" className={subLinkClass}>⚔️ Битва</NavLink>
        </ExpandableSection>

        {/* Трафик (PPC) */}
        <ExpandableSection 
          icon={MegaphoneIcon} 
          title="Трафик (PPC)" 
          sectionKey="/traffic" 
          expanded={expanded} 
          onToggle={toggleSection}
        >
          <NavLink to="/traffic/yandex-direct" className={subLinkClass}>
            <span className="flex items-center gap-2">
              <span className="text-yellow-600 font-bold">Я</span> Яндекс.Директ
            </span>
          </NavLink>
          <NavLink to="/traffic/vk-ads" className={subLinkClass}>
            <span className="flex items-center gap-2">
              <span className="text-blue-600 font-bold">VK</span> VK Реклама <span className="text-xs text-slate-400">(скоро)</span>
            </span>
          </NavLink>
          <NavLink to="/traffic/meta-ads" className={subLinkClass}>
            <span className="flex items-center gap-2">
              <span className="text-blue-800 font-bold">M</span> Meta Ads <span className="text-xs text-slate-400">(в разработке)</span>
            </span>
          </NavLink>
          <NavLink to="/traffic/google-ads" className={subLinkClass}>
            <span className="flex items-center gap-2">
              <span className="text-red-600 font-bold">G</span> Google Ads <span className="text-xs text-slate-400">(в разработке)</span>
            </span>
          </NavLink>
        </ExpandableSection>

        {/* Воронки */}
        <motion.div whileHover={{ x: 4 }} transition={{ duration: 0.2 }}>
          <NavLink to="/funnels" className={linkClass}>
            <FunnelIcon className="w-5 h-5" /> Воронки
          </NavLink>
        </motion.div>

        {/* Telegram Боты */}
        <motion.div whileHover={{ x: 4 }} transition={{ duration: 0.2 }}>
          <NavLink to="/bots" className={linkClass}>
            <span>🤖</span> Telegram Боты
          </NavLink>
        </motion.div>

        {/* Креативы */}
        <motion.div whileHover={{ x: 4 }} transition={{ duration: 0.2 }}>
          <NavLink to="/creatives" className={linkClass}>
            <span>🖼️</span> Креативы
          </NavLink>
        </motion.div>

        {/* Медиапланирование */}
        <ExpandableSection 
          icon={TvIcon} 
          title="Медиапланирование" 
          sectionKey="/mediaplan" 
          expanded={expanded} 
          onToggle={toggleSection}
        >
          <NavLink to="/mediaplan/ppc" className={subLinkClass}>PPC (Яндекс/VK)</NavLink>
          <NavLink to="/mediaplan/other" className={subLinkClass}>Другие каналы</NavLink>
        </ExpandableSection>

        {/* Инструменты */}
        <ExpandableSection 
          icon={WrenchIcon} 
          title="Инструменты" 
          sectionKey="/tools" 
          expanded={expanded} 
          onToggle={toggleSection}
        >
          <NavLink to="/tools/utm" className={subLinkClass}>UTM-генератор</NavLink>
          <NavLink to="/tools/unit-economics" className={subLinkClass}>Юнит-экономика</NavLink>
        </ExpandableSection>
      </nav>

      {/* Профиль пользователя */}
      <motion.div 
        className="p-3 border-t border-slate-100"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <div className="bg-slate-50 rounded-lg p-3">
          <NavLink to="/account" className="flex items-center gap-3 mb-2 hover:opacity-80 transition-opacity">
            <motion.div 
              whileHover={{ scale: 1.1 }}
              className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-medium"
            >
              {user.name?.charAt(0) || user.email?.charAt(0) || '?'}
            </motion.div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-slate-800 truncate">
                {user.name || user.email}
              </div>
              <div className="text-xs text-slate-500">
                {getAccountTypeLabel(user.account_type)}
              </div>
            </div>
          </NavLink>
          
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-500">Токены:</span>
            <motion.span 
              className="font-medium text-slate-700"
              whileHover={{ scale: 1.1 }}
            >
              {user.tokens_balance?.toLocaleString() || 0}
            </motion.span>
          </div>
          
          <div className="flex gap-2">
            <motion.div whileHover={{ scale: 1.05 }} className="flex-1">
              <NavLink
                to="/account"
                className="block px-3 py-1.5 text-xs text-center text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
              >
                ⚙️ Настройки
              </NavLink>
            </motion.div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onLogout}
              className="flex-1 px-3 py-1.5 text-xs text-slate-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
            >
              Выйти
            </motion.button>
          </div>
        </div>
      </motion.div>
    </aside>
  );
}
