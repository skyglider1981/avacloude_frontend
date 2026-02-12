import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { api, API_URL } from '../utils/api';

// ==========================================
// ТИПЫ
// ==========================================

interface B2BCalculation {
  type: 'b2b';
  users: number;
  c1: number;
  cpc: number;
  avg_check: number;
  margin: number;
  retention: number;
  // Результаты
  budget: number;
  buyers: number;
  orders: number;
  arppu: number;
  cpl: number;
  cpo: number;
  cpa: number;
  arpu: number;
  revenue: number;
  profit: number;
  roi: number;
  ltv: number;
  cac: number;
  ltv_cac_ratio: number;
}

interface SaaSCalculation {
  type: 'saas';
  // Входные
  visitors: number;
  cpc: number;
  c1_registration: number;  // Конверсия в регистрацию
  c2_trial: number;         // Конверсия в триал
  c3_paid: number;          // Конверсия триал→платная
  monthly_price: number;    // Месячная цена
  avg_lifetime_months: number; // Среднее время жизни клиента
  margin: number;
  // Результаты
  budget: number;
  registrations: number;
  trials: number;
  paid_users: number;
  mrr: number;              // Monthly Recurring Revenue
  arr: number;              // Annual Recurring Revenue
  ltv: number;
  cac: number;
  ltv_cac_ratio: number;
  cpl: number;              // Cost per Lead (регистрация)
  cpt: number;              // Cost per Trial
  cpa: number;              // Cost per Acquisition (платный)
  payback_months: number;   // Срок окупаемости
  profit: number;
  roi: number;
  churn_rate: number;       // Отток
}

interface SavedCalculation {
  id: string;
  name: string;
  calc_type: 'b2b' | 'saas';
  input_data: any;
  result_data: any;
  created_at: string;
}

export default function UnitEconomics() {
  const [mode, setMode] = useState<'b2b' | 'saas'>('b2b');
  const [activeTab, setActiveTab] = useState<'calculator' | 'saved'>('calculator');
  
  // B2B параметры
  const [name, setName] = useState('');
  const [users, setUsers] = useState(40000);
  const [c1, setC1] = useState(1);
  const [cpc, setCpc] = useState(30);
  const [avgCheck, setAvgCheck] = useState(7000);
  const [margin, setMargin] = useState(100);
  const [retention, setRetention] = useState(2);
  
  // SaaS параметры
  const [visitors, setVisitors] = useState(50000);
  const [saasCpc, setSaasCpc] = useState(25);
  const [c1Registration, setC1Registration] = useState(5);
  const [c2Trial, setC2Trial] = useState(30);
  const [c3Paid, setC3Paid] = useState(15);
  const [monthlyPrice, setMonthlyPrice] = useState(1990);
  const [avgLifetime, setAvgLifetime] = useState(8);
  const [saasMargin, setSaasMargin] = useState(80);
  
  // Результаты
  const [b2bResult, setB2bResult] = useState<B2BCalculation | null>(null);
  const [saasResult, setSaasResult] = useState<SaaSCalculation | null>(null);
  const [saving, setSaving] = useState(false);
  
  // Сохранённые
  const [savedCalcs, setSavedCalcs] = useState<SavedCalculation[]>([]);
  const [selectedCalc, setSelectedCalc] = useState<SavedCalculation | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadSaved(); }, []);
  useEffect(() => { calculateB2B(); }, [users, c1, cpc, avgCheck, margin, retention]);
  useEffect(() => { calculateSaaS(); }, [visitors, saasCpc, c1Registration, c2Trial, c3Paid, monthlyPrice, avgLifetime, saasMargin]);

  const loadSaved = async () => {
    setLoading(true);
    try {
      const data = await api.get('/api/unit-economics/list');
      setSavedCalcs(data);
    } catch (err) { console.error('Error loading:', err); }
    finally { setLoading(false); }
  };

  // ==========================================
  // B2B РАСЧЁТ
  // ==========================================
  const calculateB2B = () => {
    const budget = users * cpc;
    const buyers = users * (c1 / 100);
    const orders = buyers * retention;
    const arppu = avgCheck * retention;
    const revenue = buyers * arppu;
    const grossProfit = revenue * (margin / 100);
    const profit = grossProfit - budget;
    const roi = budget > 0 ? ((profit / budget) * 100) : 0;
    
    const cpl = buyers > 0 ? budget / buyers : 0;
    const cpo = orders > 0 ? budget / orders : 0;
    const cpa = buyers > 0 ? budget / buyers : 0;
    const arpu = users > 0 ? revenue / users : 0;
    
    const ltv = avgCheck * retention * (margin / 100);
    const cac = cpa;
    const ltv_cac_ratio = cac > 0 ? ltv / cac : 0;

    setB2bResult({
      type: 'b2b',
      users, c1, cpc, avg_check: avgCheck, margin, retention,
      budget, buyers, orders, arppu, cpl, cpo, cpa, arpu,
      revenue, profit, roi, ltv, cac, ltv_cac_ratio
    });
  };

  // ==========================================
  // SaaS РАСЧЁТ
  // ==========================================
  const calculateSaaS = () => {
    const budget = visitors * saasCpc;
    const registrations = visitors * (c1Registration / 100);
    const trials = registrations * (c2Trial / 100);
    const paid_users = trials * (c3Paid / 100);
    
    const mrr = paid_users * monthlyPrice;
    const arr = mrr * 12;
    const ltv = monthlyPrice * avgLifetime * (saasMargin / 100);
    const cac = paid_users > 0 ? budget / paid_users : 0;
    const ltv_cac_ratio = cac > 0 ? ltv / cac : 0;
    
    const cpl = registrations > 0 ? budget / registrations : 0;
    const cpt = trials > 0 ? budget / trials : 0;
    const cpa = cac;
    
    const payback_months = monthlyPrice > 0 ? cac / (monthlyPrice * (saasMargin / 100)) : 0;
    const churn_rate = avgLifetime > 0 ? (1 / avgLifetime) * 100 : 0;
    
    const total_revenue = paid_users * ltv / (saasMargin / 100);
    const profit = total_revenue * (saasMargin / 100) - budget;
    const roi = budget > 0 ? (profit / budget) * 100 : 0;

    setSaasResult({
      type: 'saas',
      visitors, cpc: saasCpc, c1_registration: c1Registration, c2_trial: c2Trial, c3_paid: c3Paid,
      monthly_price: monthlyPrice, avg_lifetime_months: avgLifetime, margin: saasMargin,
      budget, registrations, trials, paid_users, mrr, arr, ltv, cac, ltv_cac_ratio,
      cpl, cpt, cpa, payback_months, profit, roi, churn_rate
    });
  };

  const handleSave = async () => {
    setSaving(true);
    const calcName = name || `${mode === 'saas' ? 'SaaS' : 'B2B'} ${new Date().toLocaleDateString()}`;
    
    try {
      const inputData = mode === 'saas' 
        ? { visitors, cpc: saasCpc, c1_registration: c1Registration, c2_trial: c2Trial, c3_paid: c3Paid, monthly_price: monthlyPrice, avg_lifetime_months: avgLifetime, margin: saasMargin }
        : { users, c1, cpc, avg_check: avgCheck, margin, retention };
      
      const data = await api.post('/api/unit-economics/save', {
        name: calcName,
        calc_type: mode,
        ...inputData
      });
      
      if (data.success) {
        loadSaved();
        alert('Сохранено!');
      } else {
        alert('Ошибка: ' + data.error);
      }
    } catch (err) { alert('Ошибка соединения'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Удалить расчёт?')) return;
    try {
      await api.delete(`/api/unit-economics/${id}`);
      setSavedCalcs(prev => prev.filter(c => c.id !== id));
      if (selectedCalc?.id === id) setSelectedCalc(null);
    } catch (err) { console.error('Error:', err); }
  };

  const formatCurrency = (value: number) => `${Math.round(value).toLocaleString()} ₽`;
  const formatNumber = (value: number) => Math.round(value).toLocaleString();

  const getHealthColor = (ratio: number) => {
    if (ratio >= 3) return 'bg-green-50 border-green-200 text-green-800';
    if (ratio >= 1) return 'bg-yellow-50 border-yellow-200 text-yellow-800';
    return 'bg-red-50 border-red-200 text-red-800';
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">💰 Unit-экономика</h1>
          <p className="text-sm text-slate-500">Рассчитайте юнит-экономику вашего бизнеса</p>
        </div>
      </div>

      {/* Mode Selector */}
      <div className="bg-white rounded-xl p-2 border border-slate-200 mb-6 inline-flex gap-2">
        <button onClick={() => setMode('b2b')}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${mode === 'b2b' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}>
          🏢 B2B / E-commerce
        </button>
        <button onClick={() => setMode('saas')}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${mode === 'saas' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}>
          🔄 SaaS / Подписки
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button onClick={() => setActiveTab('calculator')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'calculator' ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border'}`}>
          🧮 Калькулятор
        </button>
        <button onClick={() => setActiveTab('saved')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'saved' ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border'}`}>
          📚 Сохранённые ({savedCalcs.length})
        </button>
      </div>

      {activeTab === 'calculator' && (
        <div className="grid grid-cols-12 gap-6">
          {/* Левая панель — Входные данные */}
          <div className="col-span-4 space-y-4">
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <input type="text" placeholder="Название расчёта" value={name} onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg mb-4" />
              
              {mode === 'b2b' ? (
                /* B2B Inputs */
                <div className="space-y-4">
                  <h3 className="font-medium text-slate-700 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs">1</span>
                    Трафик и конверсия
                  </h3>
                  <InputField label="👥 Пользователи (Users)" value={users} onChange={setUsers} suffix="" />
                  <InputField label="🎯 Конверсия в покупку (C1)" value={c1} onChange={setC1} suffix="%" step={0.1} />
                  <InputField label="💵 CPC (стоимость клика)" value={cpc} onChange={setCpc} suffix="₽" />
                  
                  <h3 className="font-medium text-slate-700 flex items-center gap-2 pt-4">
                    <span className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs">2</span>
                    Продажи
                  </h3>
                  <InputField label="🛒 Средний чек" value={avgCheck} onChange={setAvgCheck} suffix="₽" />
                  <InputField label="📈 Маржинальность" value={margin} onChange={setMargin} suffix="%" />
                  <InputField label="🔄 Повторные покупки" value={retention} onChange={setRetention} suffix="×" step={0.1} />
                </div>
              ) : (
                /* SaaS Inputs */
                <div className="space-y-4">
                  <h3 className="font-medium text-slate-700 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs">1</span>
                    Трафик
                  </h3>
                  <InputField label="👥 Визиты на сайт" value={visitors} onChange={setVisitors} suffix="" />
                  <InputField label="💵 CPC (стоимость клика)" value={saasCpc} onChange={setSaasCpc} suffix="₽" />
                  
                  <h3 className="font-medium text-slate-700 flex items-center gap-2 pt-4">
                    <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs">2</span>
                    Воронка конверсий
                  </h3>
                  <InputField label="📝 C1: Визит → Регистрация" value={c1Registration} onChange={setC1Registration} suffix="%" step={0.1} />
                  <InputField label="🎁 C2: Регистрация → Триал" value={c2Trial} onChange={setC2Trial} suffix="%" step={1} />
                  <InputField label="💳 C3: Триал → Оплата" value={c3Paid} onChange={setC3Paid} suffix="%" step={1} />
                  
                  <h3 className="font-medium text-slate-700 flex items-center gap-2 pt-4">
                    <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs">3</span>
                    Подписка
                  </h3>
                  <InputField label="💰 Месячная цена" value={monthlyPrice} onChange={setMonthlyPrice} suffix="₽" />
                  <InputField label="⏱️ Среднее время жизни" value={avgLifetime} onChange={setAvgLifetime} suffix="мес" step={1} />
                  <InputField label="📈 Маржинальность" value={saasMargin} onChange={setSaasMargin} suffix="%" />
                </div>
              )}

              <button onClick={handleSave} disabled={saving}
                className="w-full mt-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
                {saving ? '⏳ Сохраняю...' : '💾 Сохранить расчёт'}
              </button>
            </div>
          </div>

          {/* Правая панель — Результаты */}
          <div className="col-span-8 space-y-4">
            {mode === 'b2b' && b2bResult && <B2BResults result={b2bResult} />}
            {mode === 'saas' && saasResult && <SaaSResults result={saasResult} />}
          </div>
        </div>
      )}

      {activeTab === 'saved' && (
        <SavedList
          calcs={savedCalcs}
          selected={selectedCalc}
          onSelect={setSelectedCalc}
          onDelete={handleDelete}
          loading={loading}
        />
      )}
    </div>
  );
}

// ==========================================
// КОМПОНЕНТЫ
// ==========================================

function InputField({ label, value, onChange, suffix, step = 1 }: {
  label: string; value: number; onChange: (v: number) => void; suffix: string; step?: number;
}) {
  return (
    <div>
      <label className="text-sm text-slate-600 block mb-1">{label}</label>
      <div className="flex">
        <input type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} step={step}
          className="flex-1 px-3 py-2 border border-slate-200 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
        {suffix && <span className="px-3 py-2 bg-slate-100 border border-l-0 border-slate-200 rounded-r-lg text-slate-500">{suffix}</span>}
      </div>
    </div>
  );
}

function B2BResults({ result }: { result: B2BCalculation }) {
  const formatCurrency = (v: number) => `${Math.round(v).toLocaleString()} ₽`;
  const formatNumber = (v: number) => Math.round(v).toLocaleString();

  const getHealthColor = (ratio: number) => {
    if (ratio >= 3) return 'bg-green-50 border-green-200 text-green-800';
    if (ratio >= 1) return 'bg-yellow-50 border-yellow-200 text-yellow-800';
    return 'bg-red-50 border-red-200 text-red-800';
  };

  return (
    <>
      {/* Главные метрики */}
      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Бюджет" value={formatCurrency(result.budget)} icon="💰" />
        <MetricCard label="Выручка" value={formatCurrency(result.revenue)} icon="📈" />
        <MetricCard label="Прибыль" value={formatCurrency(result.profit)} icon="💎" color={result.profit >= 0 ? 'green' : 'red'} />
        <MetricCard label="ROI" value={`${result.roi.toFixed(1)}%`} icon="📊" color={result.roi >= 0 ? 'green' : 'red'} />
      </div>

      {/* LTV/CAC */}
      <div className={`rounded-xl p-4 border ${getHealthColor(result.ltv_cac_ratio)}`}>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm opacity-80">LTV / CAC</div>
            <div className="text-4xl font-bold">{result.ltv_cac_ratio.toFixed(2)}</div>
            <div className="text-sm mt-1">LTV: {formatCurrency(result.ltv)} | CAC: {formatCurrency(result.cac)}</div>
          </div>
          <div className="text-4xl">{result.ltv_cac_ratio >= 3 ? '✅' : result.ltv_cac_ratio >= 1 ? '⚠️' : '❌'}</div>
        </div>
      </div>

      {/* Стоимости */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <h4 className="font-medium text-slate-800 mb-3">📊 Конверсии</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Покупатели</span><span className="font-medium">{formatNumber(result.buyers)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Заказы</span><span className="font-medium">{formatNumber(result.orders)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">ARPPU</span><span className="font-medium">{formatCurrency(result.arppu)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">ARPU</span><span className="font-medium">{formatCurrency(result.arpu)}</span></div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <h4 className="font-medium text-slate-800 mb-3">💵 Стоимости</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">CPL</span><span className="font-medium">{formatCurrency(result.cpl)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">CPO</span><span className="font-medium">{formatCurrency(result.cpo)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">CPA</span><span className="font-medium">{formatCurrency(result.cpa)}</span></div>
            <div className="flex justify-between pt-2 border-t"><span className="text-slate-500">Макс. CPA</span><span className="font-bold text-blue-600">{formatCurrency(result.ltv)}</span></div>
          </div>
        </div>
      </div>

      {/* Воронка */}
      <div className="bg-white rounded-xl p-4 border border-slate-200">
        <h4 className="font-medium text-slate-800 mb-4">🔽 Воронка</h4>
        <div className="flex items-center justify-between gap-2">
          <FunnelStep label="Users" value={formatNumber(result.users)} color="blue" />
          <FunnelArrow label={`C1: ${result.c1}%`} />
          <FunnelStep label="Buyers" value={formatNumber(result.buyers)} color="green" />
          <FunnelArrow label={`×${result.retention}`} />
          <FunnelStep label="Orders" value={formatNumber(result.orders)} color="purple" />
        </div>
      </div>
    </>
  );
}

function SaaSResults({ result }: { result: SaaSCalculation }) {
  const formatCurrency = (v: number) => `${Math.round(v).toLocaleString()} ₽`;
  const formatNumber = (v: number) => Math.round(v).toLocaleString();

  const getHealthColor = (ratio: number) => {
    if (ratio >= 3) return 'bg-green-50 border-green-200 text-green-800';
    if (ratio >= 1) return 'bg-yellow-50 border-yellow-200 text-yellow-800';
    return 'bg-red-50 border-red-200 text-red-800';
  };

  return (
    <>
      {/* Главные SaaS метрики */}
      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Бюджет" value={formatCurrency(result.budget)} icon="💰" />
        <MetricCard label="MRR" value={formatCurrency(result.mrr)} icon="📅" color="purple" />
        <MetricCard label="ARR" value={formatCurrency(result.arr)} icon="📈" color="purple" />
        <MetricCard label="Платящих" value={formatNumber(result.paid_users)} icon="👥" color="green" />
      </div>

      {/* LTV/CAC и Payback */}
      <div className="grid grid-cols-2 gap-4">
        <div className={`rounded-xl p-4 border ${getHealthColor(result.ltv_cac_ratio)}`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm opacity-80">LTV / CAC</div>
              <div className="text-4xl font-bold">{result.ltv_cac_ratio.toFixed(2)}</div>
              <div className="text-sm mt-1">LTV: {formatCurrency(result.ltv)} | CAC: {formatCurrency(result.cac)}</div>
            </div>
            <div className="text-4xl">{result.ltv_cac_ratio >= 3 ? '✅' : result.ltv_cac_ratio >= 1 ? '⚠️' : '❌'}</div>
          </div>
        </div>
        <div className={`rounded-xl p-4 border ${result.payback_months <= 12 ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm opacity-80">Payback Period</div>
              <div className="text-4xl font-bold">{result.payback_months.toFixed(1)} мес</div>
              <div className="text-sm mt-1">Churn: {result.churn_rate.toFixed(1)}% / мес</div>
            </div>
            <div className="text-4xl">{result.payback_months <= 6 ? '🚀' : result.payback_months <= 12 ? '👍' : '⏳'}</div>
          </div>
        </div>
      </div>

      {/* Финансы */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <h4 className="font-medium text-slate-800 mb-3">📊 Стоимости</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">CPL (регистрация)</span><span className="font-medium">{formatCurrency(result.cpl)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">CPT (триал)</span><span className="font-medium">{formatCurrency(result.cpt)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">CPA (платный)</span><span className="font-medium">{formatCurrency(result.cpa)}</span></div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <h4 className="font-medium text-slate-800 mb-3">💰 Доход</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">MRR</span><span className="font-medium">{formatCurrency(result.mrr)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">ARR</span><span className="font-medium">{formatCurrency(result.arr)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">LTV</span><span className="font-medium">{formatCurrency(result.ltv)}</span></div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <h4 className="font-medium text-slate-800 mb-3">📈 Прибыль</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Прибыль</span><span className={`font-medium ${result.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(result.profit)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">ROI</span><span className={`font-medium ${result.roi >= 0 ? 'text-green-600' : 'text-red-600'}`}>{result.roi.toFixed(1)}%</span></div>
          </div>
        </div>
      </div>

      {/* SaaS Воронка */}
      <div className="bg-white rounded-xl p-4 border border-slate-200">
        <h4 className="font-medium text-slate-800 mb-4">🔽 SaaS Воронка</h4>
        <div className="flex items-center justify-between gap-1">
          <FunnelStep label="Визиты" value={formatNumber(result.visitors)} color="blue" />
          <FunnelArrow label={`${result.c1_registration}%`} />
          <FunnelStep label="Регистрации" value={formatNumber(result.registrations)} color="cyan" />
          <FunnelArrow label={`${result.c2_trial}%`} />
          <FunnelStep label="Триал" value={formatNumber(result.trials)} color="orange" />
          <FunnelArrow label={`${result.c3_paid}%`} />
          <FunnelStep label="Платные" value={formatNumber(result.paid_users)} color="green" />
        </div>
      </div>

      {/* Бенчмарки */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-4 border border-purple-200">
        <h4 className="font-medium text-purple-800 mb-3">📚 SaaS Бенчмарки</h4>
        <div className="grid grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-purple-600">LTV/CAC</div>
            <div className="font-medium">&gt;3 — отлично</div>
          </div>
          <div>
            <div className="text-purple-600">Payback</div>
            <div className="font-medium">&lt;12 мес — норма</div>
          </div>
          <div>
            <div className="text-purple-600">Churn</div>
            <div className="font-medium">&lt;5% — хорошо</div>
          </div>
          <div>
            <div className="text-purple-600">Trial→Paid</div>
            <div className="font-medium">&gt;15% — хорошо</div>
          </div>
        </div>
      </div>
    </>
  );
}

function MetricCard({ label, value, icon, color = 'slate' }: { label: string; value: string; icon: string; color?: string }) {
  const colorClasses: Record<string, string> = {
    slate: 'bg-white',
    green: 'bg-green-50 border-green-200',
    red: 'bg-red-50 border-red-200',
    purple: 'bg-purple-50 border-purple-200',
  };
  const textClasses: Record<string, string> = {
    slate: 'text-slate-800',
    green: 'text-green-700',
    red: 'text-red-700',
    purple: 'text-purple-700',
  };
  return (
    <div className={`rounded-xl p-4 border border-slate-200 ${colorClasses[color]}`}>
      <div className="flex items-center gap-2 mb-1">
        <span>{icon}</span>
        <span className="text-sm text-slate-500">{label}</span>
      </div>
      <div className={`text-2xl font-bold ${textClasses[color]}`}>{value}</div>
    </div>
  );
}

function FunnelStep({ label, value, color }: { label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    cyan: 'bg-cyan-50 text-cyan-600',
    green: 'bg-green-50 text-green-600',
    orange: 'bg-orange-50 text-orange-600',
    purple: 'bg-purple-50 text-purple-600',
  };
  return (
    <div className={`flex-1 text-center p-3 rounded-lg ${colors[color]}`}>
      <div className="text-xl font-bold">{value}</div>
      <div className="text-xs">{label}</div>
    </div>
  );
}

function FunnelArrow({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="text-slate-400">→</div>
      <div className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{label}</div>
    </div>
  );
}

function SavedList({ calcs, selected, onSelect, onDelete, loading }: {
  calcs: SavedCalculation[]; selected: SavedCalculation | null;
  onSelect: (c: SavedCalculation) => void; onDelete: (id: string) => void; loading: boolean;
}) {
  const formatCurrency = (v: number) => `${Math.round(v).toLocaleString()} ₽`;

  if (loading) return <div className="bg-white rounded-xl p-12 border text-center"><div className="text-4xl animate-pulse">⏳</div></div>;
  if (calcs.length === 0) return <div className="bg-white rounded-xl p-12 border text-center"><div className="text-6xl mb-4">📭</div><p className="text-slate-500">Нет сохранённых расчётов</p></div>;

  return (
    <div className="grid grid-cols-3 gap-4">
      {calcs.map(calc => (
        <div key={calc.id} onClick={() => onSelect(calc)}
          className={`bg-white rounded-xl p-4 border cursor-pointer hover:shadow-md transition-all ${selected?.id === calc.id ? 'border-blue-500 ring-2 ring-blue-200' : 'border-slate-200'}`}>
          <div className="flex items-center justify-between mb-2">
            <span className={`text-xs px-2 py-0.5 rounded ${calc.calc_type === 'saas' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
              {calc.calc_type === 'saas' ? '🔄 SaaS' : '🏢 B2B'}
            </span>
            <button onClick={(e) => { e.stopPropagation(); onDelete(calc.id); }} className="text-red-400 hover:text-red-600">🗑️</button>
          </div>
          <div className="font-medium text-slate-800 mb-1">{calc.name}</div>
          <div className="flex gap-2">
            <span className={`text-xs px-2 py-0.5 rounded ${(calc.result_data?.profit || 0) >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {formatCurrency(calc.result_data?.profit || 0)}
            </span>
            <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
              LTV/CAC: {(calc.result_data?.ltv_cac_ratio || 0).toFixed(1)}
            </span>
          </div>
          <div className="text-xs text-slate-400 mt-2">{new Date(calc.created_at).toLocaleDateString()}</div>
        </div>
      ))}
    </div>
  );
}
