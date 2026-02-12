import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import toast, { Toaster } from 'react-hot-toast';

interface Stats {
  businesses: number;
  products: number;
  segments: number;
  avatars: number;
  experiments: number;
  custdevs: number;
  offers: number;
  avgScore: number;
  successRate: number;
}

interface Business {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  is_main: boolean;
}

interface RecentActivity {
  type: 'avatar' | 'segment' | 'experiment' | 'custdev' | 'offer' | 'product';
  title: string;
  subtitle: string;
  time: string;
}

// Анимированный счётчик
function AnimatedCounter({ value, duration = 1 }: { value: number; duration?: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1);
      
      setCount(Math.floor(progress * value));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  return <span>{count}</span>;
}

export default function Dashboard() {
  const navigate = useNavigate();
  
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  
  const [stats, setStats] = useState<Stats>({
    businesses: 0, products: 0, segments: 0, avatars: 0,
    experiments: 0, custdevs: 0, offers: 0, avgScore: 0, successRate: 0
  });
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBusinesses();
    fetchStats();
  }, []);

  useEffect(() => {
    if (selectedBusinessId) {
      fetchProducts();
    } else {
      setProducts([]);
      setSelectedProductId('');
    }
  }, [selectedBusinessId]);

  useEffect(() => {
    fetchStats();
  }, [selectedBusinessId, selectedProductId]);

  const fetchBusinesses = async () => {
    try {
      const data = await api.get('/api/strategy/profiles');
      setBusinesses(data);
    } catch (err) { console.error(err); }
  };

  const fetchProducts = async () => {
    try {
      const data = await api.get(`/api/products/by-business/${selectedBusinessId}`);
      setProducts(data);
    } catch (err) { console.error(err); }
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Бизнесы
      const bizData = await api.get('/api/strategy/profiles') || [];
      
      // Продукты
      let productsCount = 0;
      let allProducts: any[] = [];
      if (selectedBusinessId) {
        const prodData = await api.get(`/api/products/by-business/${selectedBusinessId}`) || [];
        productsCount = prodData.length;
        allProducts = prodData;
      } else {
        for (const biz of bizData) {
          try {
            const prodData = await api.get(`/api/products/by-business/${biz.id}`) || [];
            productsCount += prodData.length;
            allProducts = [...allProducts, ...prodData];
          } catch (e) { /* skip */ }
        }
      }

      // Сегменты
      let segUrl = '/api/segments';
      if (selectedProductId) segUrl += `?product_id=${selectedProductId}`;
      else if (selectedBusinessId) segUrl += `?business_id=${selectedBusinessId}`;
      const segData = await api.get(segUrl) || [];

      // Аватары
      let avUrl = '/api/avatars/list';
      const avParams = new URLSearchParams();
      if (selectedBusinessId) avParams.append('business_id', selectedBusinessId);
      if (selectedProductId) avParams.append('product_id', selectedProductId);
      if (avParams.toString()) avUrl += `?${avParams.toString()}`;
      const avData = await api.get(avUrl) || [];

      // Офферы
      let offUrl = '/api/experiments/offers';
      const offParams = new URLSearchParams();
      if (selectedBusinessId) offParams.append('business_id', selectedBusinessId);
      if (selectedProductId) offParams.append('product_id', selectedProductId);
      if (offParams.toString()) offUrl += `?${offParams.toString()}`;
      const offData = await api.get(offUrl) || [];

      // Кастдевы
      let custUrl = '/api/custdev/sessions';
      const custParams = new URLSearchParams();
      if (selectedBusinessId) custParams.append('business_id', selectedBusinessId);
      if (selectedProductId) custParams.append('product_id', selectedProductId);
      if (custParams.toString()) custUrl += `?${custParams.toString()}`;
      const custData = await api.get(custUrl) || [];

      setStats({
        businesses: bizData.length,
        products: productsCount,
        segments: segData.length,
        avatars: avData.length,
        experiments: 0,
        custdevs: custData.length,
        offers: offData.length,
        avgScore: 4.2,
        successRate: 68,
      });

      // Формируем активность
      const activity: RecentActivity[] = [];
      
      allProducts.slice(0, 2).forEach((p: any) => {
        activity.push({
          type: 'product',
          title: `Продукт "${p.name}"`,
          subtitle: p.is_main ? '⭐ Основной' : 'Дополнительный',
          time: 'Недавно'
        });
      });
      
      segData.slice(0, 2).forEach((s: any) => {
        activity.push({
          type: 'segment',
          title: `Сегмент "${s.name}"`,
          subtitle: `${s.avatar_count || 0} аватаров`,
          time: 'Недавно'
        });
      });
      
      avData.slice(0, 3).forEach((a: any) => {
        activity.push({
          type: 'avatar',
          title: a.name,
          subtitle: a.profession || 'Аватар',
          time: 'Недавно'
        });
      });
      
      setRecentActivity(activity.slice(0, 6));

      toast.success('📊 Данные обновлены!', { duration: 2000 });

    } catch (err) { 
      console.error(err);
      toast.error('❌ Ошибка загрузки данных');
    }
    finally { setLoading(false); }
  };

  const statCards = [
    { label: 'Бизнес-профилей', value: stats.businesses, icon: '💼', color: 'blue', link: '/strategy' },
    { label: 'Продуктов', value: stats.products, icon: '📦', color: 'purple', link: '/products' },
    { label: 'Сегментов', value: stats.segments, icon: '🎯', color: 'green', link: '/segments' },
    { label: 'Аватаров', value: stats.avatars, icon: '👥', color: 'orange', link: '/avatars' },
    { label: 'Офферов', value: stats.offers, icon: '📄', color: 'pink', link: '/experiments' },
    { label: 'Кастдевов', value: stats.custdevs, icon: '🎤', color: 'indigo', link: '/interviews' },
  ];

  const quickActions = [
    { label: 'Создать продукт', icon: '📦', link: '/products' },
    { label: 'Новый сегмент', icon: '🎯', link: '/segments' },
    { label: 'Генерация аватаров', icon: '👥', link: '/avatars' },
    { label: 'Запустить кастдев', icon: '🎤', link: '/interviews' },
    { label: 'Тест оффера', icon: '🧪', link: '/experiments' },
    { label: 'Карта продукта', icon: '🗺️', link: '/product-map' },
  ];

  // Данные для графика активности (последние 7 дней)
  const activityChartData = [
    { day: 'Пн', actions: 12 },
    { day: 'Вт', actions: 19 },
    { day: 'Ср', actions: 15 },
    { day: 'Чт', actions: 25 },
    { day: 'Пт', actions: 22 },
    { day: 'Сб', actions: 8 },
    { day: 'Вс', actions: 5 },
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'avatar': return '👤';
      case 'segment': return '🎯';
      case 'experiment': return '🧪';
      case 'custdev': return '🎤';
      case 'offer': return '📄';
      case 'product': return '📦';
      default: return '📌';
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">🚀 Marketing OS</h1>
          <p className="text-sm text-slate-500">Добро пожаловать! Вот обзор вашей системы</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => navigate('/strategy/utp')}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            + Новый бизнес
          </button>
        </div>
      </div>

      {/* Фильтры */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 mb-6">
        <div className="flex items-end gap-4">
          <div className="flex-1">
            <label className="text-sm font-medium text-slate-700 block mb-2">Бизнес-профиль</label>
            <select 
              value={selectedBusinessId} 
              onChange={(e) => { setSelectedBusinessId(e.target.value); setSelectedProductId(''); }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="">— Все бизнесы —</option>
              {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium text-slate-700 block mb-2">Продукт</label>
            <select 
              value={selectedProductId} 
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              disabled={!selectedBusinessId}
            >
              <option value="">— Все продукты —</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} {p.is_main ? '⭐' : ''}</option>)}
            </select>
          </div>
          <div className="text-sm text-slate-500">
            {loading ? '⏳ Загрузка...' : '✅ Данные загружены'}
          </div>
        </div>
      </div>

      {/* Статистика с анимацией */}
      <div className="grid grid-cols-6 gap-4 mb-6">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.1 }}
            whileHover={{ y: -4, boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
            onClick={() => navigate(stat.link)}
            className="bg-white p-4 rounded-xl border border-slate-200 cursor-pointer transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">{stat.icon}</span>
              <motion.span 
                className="text-2xl font-bold text-slate-800"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, delay: index * 0.1 + 0.3 }}
              >
                <AnimatedCounter value={stat.value} />
              </motion.span>
            </div>
            <p className="text-xs text-slate-500">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Быстрые действия */}
        <div className="col-span-2">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-lg font-bold text-slate-800 mb-4">⚡ Быстрые действия</h2>
            <div className="grid grid-cols-3 gap-3">
              {quickActions.map((action, index) => (
                <motion.button
                  key={action.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => navigate(action.link)}
                  className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50 transition-all text-left"
                >
                  <span className="text-2xl">{action.icon}</span>
                  <span className="text-sm font-medium text-slate-700">{action.label}</span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* График активности */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-white rounded-xl border border-slate-200 p-5 mt-6"
          >
            <h2 className="text-lg font-bold text-slate-800 mb-4">📈 Активность за неделю</h2>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={activityChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    border: '1px solid #e2e8f0', 
                    borderRadius: '8px' 
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="actions" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  dot={{ fill: '#3b82f6', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Воронка с анимацией */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="bg-white rounded-xl border border-slate-200 p-5 mt-6"
          >
            <h2 className="text-lg font-bold text-slate-800 mb-4">📊 Воронка данных</h2>
            <div className="flex items-center justify-between">
              <motion.div 
                className="flex-1 text-center"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.4, delay: 0.6 }}
              >
                <motion.div 
                  whileHover={{ scale: 1.1 }}
                  className="w-20 h-20 mx-auto rounded-full flex items-center justify-center text-2xl font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
                >
                  <AnimatedCounter value={stats.businesses} duration={1.5} />
                </motion.div>
                <p className="text-xs text-slate-500 mt-2">Бизнесы</p>
              </motion.div>
              
              <motion.div 
                className="text-2xl text-blue-400"
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >→</motion.div>
              
              <motion.div 
                className="flex-1 text-center"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.4, delay: 0.7 }}
              >
                <motion.div 
                  whileHover={{ scale: 1.1 }}
                  className="w-20 h-20 mx-auto rounded-full flex items-center justify-center text-2xl font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }}
                >
                  <AnimatedCounter value={stats.products} duration={1.5} />
                </motion.div>
                <p className="text-xs text-slate-500 mt-2">Продукты</p>
              </motion.div>
              
              <motion.div 
                className="text-2xl text-blue-400"
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
              >→</motion.div>
              
              <motion.div 
                className="flex-1 text-center"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.4, delay: 0.8 }}
              >
                <motion.div 
                  whileHover={{ scale: 1.1 }}
                  className="w-20 h-20 mx-auto rounded-full flex items-center justify-center text-2xl font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }}
                >
                  <AnimatedCounter value={stats.segments} duration={1.5} />
                </motion.div>
                <p className="text-xs text-slate-500 mt-2">Сегменты</p>
              </motion.div>
              
              <motion.div 
                className="text-2xl text-blue-400"
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.6 }}
              >→</motion.div>
              
              <motion.div 
                className="flex-1 text-center"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.4, delay: 0.9 }}
              >
                <motion.div 
                  whileHover={{ scale: 1.1 }}
                  className="w-20 h-20 mx-auto rounded-full flex items-center justify-center text-2xl font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' }}
                >
                  <AnimatedCounter value={stats.avatars} duration={1.5} />
                </motion.div>
                <p className="text-xs text-slate-500 mt-2">Аватары</p>
              </motion.div>
              
              <motion.div 
                className="text-2xl text-blue-400"
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.9 }}
              >→</motion.div>
              
              <motion.div 
                className="flex-1 text-center"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.4, delay: 1.0 }}
              >
                <motion.div 
                  whileHover={{ scale: 1.1 }}
                  className="w-20 h-20 mx-auto rounded-full flex items-center justify-center text-2xl font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' }}
                >
                  <AnimatedCounter value={stats.offers} duration={1.5} />
                </motion.div>
                <p className="text-xs text-slate-500 mt-2">Офферы</p>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Активность */}
        <div className="col-span-1">
          <div className="bg-white rounded-xl border border-slate-200 p-5 h-full">
            <h2 className="text-lg font-bold text-slate-800 mb-4">🕐 Последние данные</h2>
            {recentActivity.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <div className="text-4xl mb-2">📭</div>
                <p className="text-sm">Пока нет данных</p>
                <p className="text-xs mt-1">Создайте первый бизнес-профиль</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((activity, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50">
                    <span className="text-xl">{getActivityIcon(activity.type)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700 truncate">{activity.title}</p>
                      <p className="text-xs text-slate-500 truncate">{activity.subtitle}</p>
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap">{activity.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Подсказка для новых пользователей */}
      {stats.businesses === 0 && !loading && (
        <div className="mt-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white">
          <h3 className="text-xl font-bold mb-2">👋 Добро пожаловать в Marketing OS!</h3>
          <p className="text-blue-100 mb-4">
            Начните с создания бизнес-профиля, затем добавьте продукты, сегменты и аватары.
            Система поможет вам генерировать контент, тестировать офферы и проводить исследования.
          </p>
          <button 
            onClick={() => navigate('/strategy')}
            className="px-6 py-2 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-colors"
          >
            🚀 Создать первый бизнес
          </button>
        </div>
      )}
    </div>
  );
}
