import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { api } from './utils/api';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Avatars from './pages/Avatars';
import Audiences from './pages/Audiences';
import Segments from './pages/Segments';
import Products from './pages/Products';
import ProductMap from './pages/ProductMap';
import Interviews from './pages/Interviews';
import UTP from './pages/UTP';
import JTBD from './pages/JTBD';
import CJM from './pages/CJM';
import SWOT from './pages/SWOT';
import Experiments from './pages/Experiments';
import Creatives from './pages/Creatives';
import ContentPlan from './pages/ContentPlan';
import Posts from './pages/Posts';
import EmailSequences from './pages/EmailSequences';
import PPCGenerator from './pages/traffic/PPCGenerator';
import VKAds from './pages/traffic/VKAds';
import MetaAds from './pages/traffic/MetaAds';
import GoogleAds from './pages/traffic/GoogleAds';
import LandingGenerator from './pages/LandingGenerator';
import SavedLandings from './pages/SavedLandings';
import LandingBattle from './pages/LandingBattle';
import FunnelBuilder from './pages/FunnelBuilder';
import Account from './pages/Account';
import BotBuilder from './pages/BotBuilder';
import MediaPlanPPC from './pages/MediaPlanPPC';
import MediaPlanOther from './pages/MediaPlanOther';
import UnitEconomics from './pages/UnitEconomics';
import UTMGenerator from './pages/UTMGenerator';
import HeadlineBattle from './pages/HeadlineBattle';
import IdeaValidation from './pages/IdeaValidation';
import Interactive from './pages/Interactive';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';

interface User {
  id: string;
  email: string;
  name: string;
  account_type: string;
  role: string;
  tokens_balance: number;
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Проверяем сохранённую сессию
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    
    if (savedToken && savedUser) {
      // Проверяем токен на сервере
      api.get('/api/auth/me')
        .then(data => {
          if (data.success) {
            setUser(data.user);
            setToken(savedToken);
          } else {
            // Токен невалидный
            localStorage.removeItem('token');
            localStorage.removeItem('user');
          }
        })
        .catch(() => {
          // Ошибка - пробуем использовать сохранённые данные
          try {
            setUser(JSON.parse(savedUser));
            setToken(savedToken);
          } catch {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
          }
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogin = (userData: User, userToken: string) => {
    setUser(userData);
    setToken(userToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setToken(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-pulse">🚀</div>
          <p className="text-slate-500">Загрузка...</p>
        </div>
      </div>
    );
  }

  // Не авторизован - показываем логин
  if (!user) {
    return (
      <Router>
        <Routes>
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    );
  }

  // Авторизован - показываем приложение
  return (
    <Router>
      <div className="flex min-h-screen bg-slate-100">
        <Sidebar user={user} onLogout={handleLogout} />
        <main className="flex-1 overflow-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/segments" element={<Segments />} />
            <Route path="/avatars" element={<Avatars />} />
            <Route path="/audiences" element={<Audiences />} />
            <Route path="/interviews" element={<Interviews />} />
            <Route path="/strategy/utp" element={<UTP />} />
            <Route path="/strategy/products" element={<Products />} />
            <Route path="/strategy/product-map" element={<ProductMap />} />
            <Route path="/strategy/jtbd" element={<JTBD />} />
            <Route path="/strategy/cjm" element={<CJM />} />
            <Route path="/strategy/swot" element={<SWOT />} />
            <Route path="/experiments" element={<Experiments />} />
            <Route path="/creatives" element={<Creatives />} />
            <Route path="/copy/content-plan" element={<ContentPlan />} />
            <Route path="/copy/posts" element={<Posts />} />
            <Route path="/copy/emails" element={<EmailSequences />} />
            <Route path="/copy/headline-battle" element={<HeadlineBattle />} />
            <Route path="/landings" element={<LandingGenerator />} />
            <Route path="/landings/generator" element={<LandingGenerator />} />
            <Route path="/traffic/yandex-direct" element={<PPCGenerator />} />
            <Route path="/traffic/vk-ads" element={<VKAds />} />
            <Route path="/traffic/meta-ads" element={<MetaAds />} />
            <Route path="/traffic/google-ads" element={<GoogleAds />} />
            <Route path="/landings/saved" element={<SavedLandings />} />
            <Route path="/landings/battle" element={<LandingBattle />} />
            <Route path="/funnels" element={<FunnelBuilder />} />
            <Route path="/account" element={<Account />} />
            <Route path="/bots" element={<BotBuilder />} />
            <Route path="/mediaplan/ppc" element={<MediaPlanPPC />} />
            <Route path="/mediaplan/other" element={<MediaPlanOther />} />
            <Route path="/tools/utm" element={<UTMGenerator />} />
            <Route path="/tools/unit-economics" element={<UnitEconomics />} />
            <Route path="/idea-validation" element={<IdeaValidation />} />
            <Route path="/interactive" element={<Interactive />} />
            <Route path="/analytics" element={<ComingSoon title="Аналитика" />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

function ComingSoon({ title }: { title: string }) {
  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <h1 className="text-xl font-semibold text-slate-800">{title}</h1>
      <div className="mt-6 bg-white rounded-lg border border-slate-200 p-12 text-center">
        <p className="text-slate-500">Раздел в разработке</p>
      </div>
    </div>
  );
}

export default App;
