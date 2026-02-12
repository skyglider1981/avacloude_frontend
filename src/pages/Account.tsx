import { useState, useEffect } from 'react';

const API_URL = 'https://api.avacloude.com';

interface UserProfile {
  user: {
    id: string;
    email: string;
    name: string;
    account_type: string;
    role: string;
    tokens_balance: number;
    created_at: string;
  };
  profile: {
    phone: string;
    company: string;
    position: string;
    timezone: string;
    avatar_url: string;
    notification_settings: {
      email_notifications?: boolean;
      weekly_digest?: boolean;
      experiment_alerts?: boolean;
      low_balance_alert?: boolean;
      low_balance_threshold?: number;
    };
  };
  stats: {
    businesses: number;
    products: number;
    avatars: number;
    experiments: number;
    landings: number;
  };
}

interface Transaction {
  id: string;
  amount: number;
  type: string;
  description: string;
  created_at: string;
}

interface Plan {
  id: string;
  name: string;
  price: number;
  tokens_monthly: number;
  popular?: boolean;
  features: string[];
}

interface Activity {
  type: string;
  icon: string;
  title: string;
  time: string;
}

type TabType = 'profile' | 'balance' | 'subscription' | 'notifications' | 'security';

export default function Account() {
  const [tab, setTab] = useState<TabType>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Данные
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [monthUsage, setMonthUsage] = useState({ spent: 0, added: 0 });
  
  // Формы
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    position: '',
    timezone: 'Europe/Moscow'
  });
  
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  });
  
  const [notifications, setNotifications] = useState({
    email_notifications: true,
    weekly_digest: true,
    experiment_alerts: true,
    low_balance_alert: true,
    low_balance_threshold: 100
  });

  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchProfile();
    fetchBalance();
    fetchSubscription();
    fetchActivity();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API_URL}/api/account/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setProfile(data);
        setFormData({
          name: data.user.name || '',
          email: data.user.email || '',
          phone: data.profile.phone || '',
          company: data.profile.company || '',
          position: data.profile.position || '',
          timezone: data.profile.timezone || 'Europe/Moscow'
        });
        if (data.profile.notification_settings) {
          setNotifications({
            ...notifications,
            ...data.profile.notification_settings
          });
        }
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchBalance = async () => {
    try {
      const res = await fetch(`${API_URL}/api/account/balance`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setTransactions(data.transactions);
        setMonthUsage(data.month_usage);
      }
    } catch (err) { console.error(err); }
  };

  const fetchSubscription = async () => {
    try {
      const res = await fetch(`${API_URL}/api/account/subscription`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setPlans(data.plans);
      }
    } catch (err) { console.error(err); }
  };

  const fetchActivity = async () => {
    try {
      const res = await fetch(`${API_URL}/api/account/activity`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setActivities(data.activities);
      }
    } catch (err) { console.error(err); }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/account/profile`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        alert('✅ Профиль сохранён');
        fetchProfile();
      } else {
        alert('Ошибка: ' + data.error);
      }
    } catch (err) {
      alert('Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (passwords.new !== passwords.confirm) {
      alert('Пароли не совпадают');
      return;
    }
    if (passwords.new.length < 6) {
      alert('Пароль должен быть не менее 6 символов');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/account/password`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          current_password: passwords.current,
          new_password: passwords.new
        })
      });
      const data = await res.json();
      if (data.success) {
        alert('✅ Пароль изменён');
        setPasswords({ current: '', new: '', confirm: '' });
      } else {
        alert('Ошибка: ' + data.error);
      }
    } catch (err) {
      alert('Ошибка');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotifications = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/account/notifications`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(notifications)
      });
      const data = await res.json();
      if (data.success) {
        alert('✅ Настройки сохранены');
      }
    } catch (err) {
      alert('Ошибка');
    } finally {
      setSaving(false);
    }
  };

  const getAccountTypeLabel = (type: string) => {
    const labels: Record<string, { label: string; color: string }> = {
      free: { label: 'Free', color: 'bg-slate-100 text-slate-700' },
      pro: { label: 'Pro', color: 'bg-blue-100 text-blue-700' },
      business: { label: 'Business', color: 'bg-purple-100 text-purple-700' }
    };
    return labels[type] || labels.free;
  };

  if (loading) {
    return (
      <div className="p-6 bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl animate-pulse mb-2">👤</div>
          <p className="text-slate-500">Загрузка...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white mb-6">
          <div className="flex items-center gap-6">
            {/* Аватар */}
            <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center text-4xl">
              {profile?.user.name?.charAt(0).toUpperCase() || '👤'}
            </div>
            
            {/* Инфо */}
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold">{profile?.user.name || 'Пользователь'}</h1>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getAccountTypeLabel(profile?.user.account_type || 'free').color}`}>
                  {getAccountTypeLabel(profile?.user.account_type || 'free').label}
                </span>
              </div>
              <p className="opacity-80">{profile?.user.email}</p>
              <p className="text-sm opacity-60 mt-1">
                {profile?.profile.company && `${profile.profile.company} • `}
                {profile?.profile.position}
              </p>
            </div>
            
            {/* Баланс */}
            <div className="text-right">
              <div className="text-sm opacity-80">Баланс токенов</div>
              <div className="text-3xl font-bold">{profile?.user.tokens_balance?.toLocaleString() || 0}</div>
              <button className="mt-2 px-4 py-1.5 bg-white/20 rounded-lg text-sm hover:bg-white/30 transition-colors">
                + Пополнить
              </button>
            </div>
          </div>
          
          {/* Статистика */}
          <div className="grid grid-cols-5 gap-4 mt-6 pt-6 border-t border-white/20">
            <div className="text-center">
              <div className="text-2xl font-bold">{profile?.stats.businesses || 0}</div>
              <div className="text-sm opacity-70">Бизнесов</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{profile?.stats.products || 0}</div>
              <div className="text-sm opacity-70">Продуктов</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{profile?.stats.avatars || 0}</div>
              <div className="text-sm opacity-70">Аватаров</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{profile?.stats.experiments || 0}</div>
              <div className="text-sm opacity-70">Экспериментов</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{profile?.stats.landings || 0}</div>
              <div className="text-sm opacity-70">Лендингов</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-6">
          {/* Боковое меню */}
          <div className="col-span-1">
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              {[
                { id: 'profile', icon: '👤', label: 'Профиль' },
                { id: 'balance', icon: '💰', label: 'Баланс' },
                { id: 'subscription', icon: '⭐', label: 'Подписка' },
                { id: 'notifications', icon: '🔔', label: 'Уведомления' },
                { id: 'security', icon: '🔒', label: 'Безопасность' },
              ].map(item => (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as TabType)}
                  className={`w-full px-4 py-3 text-left flex items-center gap-3 transition-colors ${
                    tab === item.id 
                      ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{item.icon}</span>
                  <span className="font-medium">{item.label}</span>
                </button>
              ))}
            </div>

            {/* Активность */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 mt-4">
              <h3 className="font-bold text-slate-800 mb-3">📊 Активность</h3>
              <div className="space-y-3">
                {activities.slice(0, 5).map((activity, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-lg">{activity.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-700 truncate">{activity.title}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(activity.time).toLocaleDateString('ru')}
                      </p>
                    </div>
                  </div>
                ))}
                {activities.length === 0 && (
                  <p className="text-sm text-slate-400">Нет активности</p>
                )}
              </div>
            </div>
          </div>

          {/* Основной контент */}
          <div className="col-span-3">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              {/* Профиль */}
              {tab === 'profile' && (
                <div>
                  <h2 className="text-lg font-bold text-slate-800 mb-6">👤 Личные данные</h2>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-slate-600 block mb-1">Имя</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-slate-600 block mb-1">Email</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-slate-600 block mb-1">Телефон</label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                        placeholder="+7 (999) 123-45-67"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-slate-600 block mb-1">Компания</label>
                      <input
                        type="text"
                        value={formData.company}
                        onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                        placeholder="ООО Компания"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-slate-600 block mb-1">Должность</label>
                      <input
                        type="text"
                        value={formData.position}
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                        placeholder="Маркетолог"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-slate-600 block mb-1">Часовой пояс</label>
                      <select
                        value={formData.timezone}
                        onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                      >
                        <option value="Europe/Moscow">Москва (UTC+3)</option>
                        <option value="Europe/Kaliningrad">Калининград (UTC+2)</option>
                        <option value="Asia/Yekaterinburg">Екатеринбург (UTC+5)</option>
                        <option value="Asia/Novosibirsk">Новосибирск (UTC+7)</option>
                        <option value="Asia/Vladivostok">Владивосток (UTC+10)</option>
                      </select>
                    </div>
                  </div>

                  <button
                    onClick={handleSaveProfile}
                    disabled={saving}
                    className="mt-6 px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? 'Сохраняем...' : '💾 Сохранить изменения'}
                  </button>
                </div>
              )}

              {/* Баланс */}
              {tab === 'balance' && (
                <div>
                  <h2 className="text-lg font-bold text-slate-800 mb-6">💰 Баланс и транзакции</h2>
                  
                  {/* Карточки */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl p-4 text-white">
                      <div className="text-sm opacity-80">Текущий баланс</div>
                      <div className="text-3xl font-bold">{profile?.user.tokens_balance?.toLocaleString() || 0}</div>
                      <div className="text-sm opacity-70">токенов</div>
                    </div>
                    <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl p-4 text-white">
                      <div className="text-sm opacity-80">Потрачено за месяц</div>
                      <div className="text-3xl font-bold">{monthUsage.spent}</div>
                      <div className="text-sm opacity-70">токенов</div>
                    </div>
                    <div className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl p-4 text-white">
                      <div className="text-sm opacity-80">Пополнено за месяц</div>
                      <div className="text-3xl font-bold">{monthUsage.added}</div>
                      <div className="text-sm opacity-70">токенов</div>
                    </div>
                  </div>

                  {/* Пополнение */}
                  <div className="bg-slate-50 rounded-xl p-4 mb-6">
                    <h3 className="font-medium text-slate-800 mb-3">Пополнить баланс</h3>
                    <div className="flex gap-2">
                      {[100, 500, 1000, 5000].map(amount => (
                        <button
                          key={amount}
                          className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm hover:border-blue-500 hover:text-blue-600"
                        >
                          +{amount} токенов
                        </button>
                      ))}
                      <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
                        Другая сумма
                      </button>
                    </div>
                  </div>

                  {/* История */}
                  <h3 className="font-medium text-slate-800 mb-3">История операций</h3>
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Дата</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Описание</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-slate-600">Сумма</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {transactions.length === 0 ? (
                          <tr>
                            <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                              Нет транзакций
                            </td>
                          </tr>
                        ) : transactions.map(t => (
                          <tr key={t.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 text-sm text-slate-600">
                              {new Date(t.created_at).toLocaleDateString('ru')}
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-800">{t.description}</td>
                            <td className={`px-4 py-3 text-sm text-right font-medium ${t.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {t.amount > 0 ? '+' : ''}{t.amount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Подписка */}
              {tab === 'subscription' && (
                <div>
                  <h2 className="text-lg font-bold text-slate-800 mb-6">⭐ Тарифы и подписка</h2>
                  
                  <div className="grid grid-cols-3 gap-4">
                    {plans.map(plan => {
                      const isCurrent = profile?.user.account_type === plan.id;
                      return (
                        <div
                          key={plan.id}
                          className={`rounded-xl border-2 p-6 transition-all ${
                            isCurrent
                              ? 'border-blue-500 bg-blue-50'
                              : plan.popular
                                ? 'border-purple-500 bg-purple-50'
                                : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {plan.popular && !isCurrent && (
                            <div className="text-xs font-medium text-purple-600 mb-2">🔥 Популярный</div>
                          )}
                          {isCurrent && (
                            <div className="text-xs font-medium text-blue-600 mb-2">✓ Ваш тариф</div>
                          )}
                          
                          <h3 className="text-xl font-bold text-slate-800">{plan.name}</h3>
                          <div className="mt-2">
                            <span className="text-3xl font-bold">{plan.price === 0 ? 'Бесплатно' : `${plan.price} ₽`}</span>
                            {plan.price > 0 && <span className="text-slate-500">/мес</span>}
                          </div>
                          
                          <div className="text-sm text-slate-600 mt-2">
                            {plan.tokens_monthly.toLocaleString()} токенов/мес
                          </div>
                          
                          <ul className="mt-4 space-y-2">
                            {plan.features.map((feature, i) => (
                              <li key={i} className="flex items-center gap-2 text-sm text-slate-700">
                                <span className="text-green-500">✓</span>
                                {feature}
                              </li>
                            ))}
                          </ul>
                          
                          <button
                            disabled={isCurrent}
                            className={`w-full mt-6 py-2 rounded-lg font-medium transition-colors ${
                              isCurrent
                                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            {isCurrent ? 'Текущий тариф' : 'Выбрать'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Уведомления */}
              {tab === 'notifications' && (
                <div>
                  <h2 className="text-lg font-bold text-slate-800 mb-6">🔔 Настройки уведомлений</h2>
                  
                  <div className="space-y-4">
                    {[
                      { key: 'email_notifications', label: 'Email уведомления', desc: 'Получать уведомления на email' },
                      { key: 'weekly_digest', label: 'Еженедельный дайджест', desc: 'Сводка активности за неделю' },
                      { key: 'experiment_alerts', label: 'Уведомления об экспериментах', desc: 'Результаты A/B тестов' },
                      { key: 'low_balance_alert', label: 'Уведомление о низком балансе', desc: 'Когда баланс ниже порога' },
                    ].map(item => (
                      <div key={item.key} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                        <div>
                          <div className="font-medium text-slate-800">{item.label}</div>
                          <div className="text-sm text-slate-500">{item.desc}</div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={(notifications as any)[item.key]}
                            onChange={(e) => setNotifications({ ...notifications, [item.key]: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                        </label>
                      </div>
                    ))}

                    {notifications.low_balance_alert && (
                      <div className="p-4 bg-slate-50 rounded-xl">
                        <label className="text-sm text-slate-600 block mb-2">Порог низкого баланса (токены)</label>
                        <input
                          type="number"
                          value={notifications.low_balance_threshold}
                          onChange={(e) => setNotifications({ ...notifications, low_balance_threshold: parseInt(e.target.value) || 0 })}
                          className="w-32 px-3 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleSaveNotifications}
                    disabled={saving}
                    className="mt-6 px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? 'Сохраняем...' : '💾 Сохранить настройки'}
                  </button>
                </div>
              )}

              {/* Безопасность */}
              {tab === 'security' && (
                <div>
                  <h2 className="text-lg font-bold text-slate-800 mb-6">🔒 Безопасность</h2>
                  
                  {/* Смена пароля */}
                  <div className="mb-8">
                    <h3 className="font-medium text-slate-800 mb-4">Изменить пароль</h3>
                    <div className="space-y-4 max-w-md">
                      <div>
                        <label className="text-sm text-slate-600 block mb-1">Текущий пароль</label>
                        <input
                          type="password"
                          value={passwords.current}
                          onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                          className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-sm text-slate-600 block mb-1">Новый пароль</label>
                        <input
                          type="password"
                          value={passwords.new}
                          onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                          className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-sm text-slate-600 block mb-1">Подтвердите пароль</label>
                        <input
                          type="password"
                          value={passwords.confirm}
                          onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                          className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                      <button
                        onClick={handleChangePassword}
                        disabled={saving || !passwords.current || !passwords.new}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                      >
                        {saving ? 'Сохраняем...' : 'Изменить пароль'}
                      </button>
                    </div>
                  </div>

                  {/* Сессии */}
                  <div className="mb-8">
                    <h3 className="font-medium text-slate-800 mb-4">Активные сессии</h3>
                    <div className="bg-slate-50 rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">💻</span>
                          <div>
                            <div className="font-medium text-slate-800">Текущая сессия</div>
                            <div className="text-sm text-slate-500">Активна сейчас</div>
                          </div>
                        </div>
                        <span className="text-green-500 text-sm">● Активна</span>
                      </div>
                    </div>
                  </div>

                  {/* Опасная зона */}
                  <div className="border border-red-200 rounded-xl p-4 bg-red-50">
                    <h3 className="font-medium text-red-800 mb-2">⚠️ Опасная зона</h3>
                    <p className="text-sm text-red-600 mb-4">
                      Удаление аккаунта необратимо. Все данные будут потеряны.
                    </p>
                    <button className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700">
                      Удалить аккаунт
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
