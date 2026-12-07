import { useEffect, useMemo, useState } from 'react';
import { Wallet, TrendingUp, TrendingDown, PiggyBank, Plus, Search, LogOut, ArrowUpRight, ArrowDownRight, Trash2, Pencil, X, Menu, LayoutDashboard, ReceiptText, CircleDollarSign } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from './api';

const money = (value) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Number(value || 0));
const today = new Date().toISOString().slice(0, 10);
const emptyForm = { title: '', amount: '', type: 'expense', category: 'Food', transaction_date: today, notes: '' };
const categories = ['Food', 'Transport', 'Housing', 'Utilities', 'Health', 'Shopping', 'Education', 'Entertainment', 'Salary', 'Business', 'Other'];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('fintrack_token'));
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [auth, setAuth] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(Boolean(token));
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [budgetInput, setBudgetInput] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState('');
  const [mobileNav, setMobileNav] = useState(false);

  async function loadDashboard() {
    const [me, sum, tx, cats] = await Promise.all([
      api.get('/auth/me'), api.get('/dashboard/summary', { params: { month } }),
      api.get('/transactions'), api.get('/dashboard/categories', { params: { month } })
    ]);
    setUser(me.data.user); setSummary(sum.data); setBudgetInput(String(sum.data.budget || ''));
    setTransactions(tx.data.transactions); setCategoryData(cats.data.categories);
  }

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    setLoading(true);
    loadDashboard().catch(() => { localStorage.removeItem('fintrack_token'); setToken(null); setUser(null); })
      .finally(() => setLoading(false));
  }, [token, month]);

  async function submitAuth(event) {
    event.preventDefault(); setAuthError('');
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const response = await api.post(endpoint, auth);
      localStorage.setItem('fintrack_token', response.data.token);
      setToken(response.data.token); setUser(response.data.user);
    } catch (error) { setAuthError(error.response?.data?.message || 'Unable to authenticate. Check your connection.'); }
  }

  function logout() {
    localStorage.removeItem('fintrack_token'); setToken(null); setUser(null);
    setSummary(null); setTransactions([]); setCategoryData([]);
  }

  async function saveTransaction(event) {
    event.preventDefault();
    try {
      if (editingId) await api.put(`/transactions/${editingId}`, form);
      else await api.post('/transactions', form);
      setShowForm(false); setEditingId(null); setForm(emptyForm);
      setNotice(editingId ? 'Transaction updated.' : 'Transaction added.');
      await loadDashboard();
    } catch (error) { setNotice(error.response?.data?.message || 'Could not save transaction.'); }
  }

  function editTransaction(item) {
    setEditingId(item.id);
    setForm({ title: item.title, amount: String(item.amount), type: item.type, category: item.category, transaction_date: item.transaction_date, notes: item.notes || '' });
    setShowForm(true);
  }

  async function deleteTransaction(id) {
    if (!window.confirm('Delete this transaction? This cannot be undone.')) return;
    try { await api.delete(`/transactions/${id}`); setNotice('Transaction deleted.'); await loadDashboard(); }
    catch (error) { setNotice(error.response?.data?.message || 'Could not delete transaction.'); }
  }

  async function saveBudget(event) {
    event.preventDefault();
    try { await api.put('/dashboard/budget', { monthly_budget: Number(budgetInput) }); setNotice('Monthly budget saved.'); await loadDashboard(); }
    catch (error) { setNotice(error.response?.data?.message || 'Could not save budget.'); }
  }

  const visibleTransactions = useMemo(() => transactions.filter((item) => {
    const matchesSearch = `${item.title} ${item.category}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || item.type === filter;
    return matchesSearch && matchesFilter;
  }), [transactions, search, filter]);

  if (loading) return <div className="loading-screen"><div className="brand-mark"><Wallet size={22}/></div><p>Preparing your money overview...</p></div>;

  if (!token) return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="brand"><span className="brand-mark"><Wallet size={21}/></span> fintrack</div>
        <div className="auth-copy"><span className="eyebrow">YOUR MONEY, IN FOCUS</span><h1>Make every<br/>naira <em>count.</em></h1><p>Understand your spending, plan with purpose and build healthier financial habits.</p></div>
        <div className="auth-foot">A clearer view of your everyday finances.</div>
      </section>
      <section className="auth-panel">
        <form className="auth-card" onSubmit={submitAuth}>
          <span className="eyebrow">{authMode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span>
          <h2>{authMode === 'login' ? 'Sign in to FinTrack' : 'Create your account'}</h2>
          <p className="muted">{authMode === 'login' ? 'Your financial overview is waiting.' : 'Start building a clearer picture of your money.'}</p>
          {authMode === 'register' && <label>Full name<input required minLength="2" value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})} placeholder="e.g. Ada Okafor"/></label>}
          <label>Email address<input type="email" required value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})} placeholder="you@example.com"/></label>
          <label>Password<input type="password" required minLength="8" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})} placeholder="At least 8 characters"/></label>
          {authError && <div className="error">{authError}</div>}
          <button className="primary-btn full-btn">{authMode === 'login' ? 'Sign in' : 'Create account'} <ArrowUpRight size={17}/></button>
          <p className="switch-auth">{authMode === 'login' ? "New to FinTrack?" : 'Already have an account?'} <button type="button" onClick={()=>{setAuthMode(authMode==='login'?'register':'login');setAuthError('');}}>{authMode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        </form>
      </section>
    </main>
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav?'show-mobile':''}`}>
        <div className="brand"><span className="brand-mark"><Wallet size={21}/></span> fintrack</div>
        <div className="nav-label">WORKSPACE</div>
        <button className="nav-item active"><LayoutDashboard size={18}/> Overview</button>
        <button className="nav-item" onClick={()=>document.getElementById('transactions')?.scrollIntoView({behavior:'smooth'})}><ReceiptText size={18}/> Transactions</button>
        <div className="sidebar-bottom"><div className="user-chip"><div className="avatar">{user?.name?.[0]?.toUpperCase() || 'U'}</div><div className="user-meta"><strong>{user?.name}</strong><span>Personal account</span></div><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={17}/></button></div></div>
      </aside>
      <main className="main-area">
        <header className="topbar"><button className="mobile-menu icon-btn" onClick={()=>setMobileNav(!mobileNav)}><Menu/></button><div><span className="topbar-kicker">PERSONAL FINANCE</span><h1>Overview</h1></div><div className="topbar-right"><span className="live-dot"></span><span className="muted small">Your finances at a glance</span><div className="avatar">{user?.name?.[0]?.toUpperCase()}</div></div></header>
        <div className="content">
          <section className="welcome-row"><div><h2>Good day, {user?.name?.split(' ')[0]} <span>✦</span></h2><p className="muted">Here’s how your money is moving this month.</p></div><div className="month-picker"><label htmlFor="month">REPORTING MONTH</label><input id="month" type="month" value={month} onChange={e=>setMonth(e.target.value)}/></div></section>
          {notice && <div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
          <section className="stat-grid">
            <StatCard title="Total income" value={money(summary?.income)} icon={<TrendingUp/>} tone="green" detail="Income this month"/>
            <StatCard title="Total expenses" value={money(summary?.expenses)} icon={<TrendingDown/>} tone="rose" detail="Spending this month"/>
            <StatCard title="Net balance" value={money(summary?.balance)} icon={<Wallet/>} tone="blue" detail="Income minus expenses"/>
            <StatCard title="Monthly budget" value={money(summary?.budget)} icon={<PiggyBank/>} tone="amber" detail={summary?.budget ? `${money(summary?.remainingBudget)} remaining` : 'Set a spending limit'}/>
          </section>
          <section className="dashboard-grid">
            <div className="panel chart-panel"><div className="panel-heading"><div><span className="eyebrow">SPENDING BREAKDOWN</span><h3>Where your money goes</h3></div><span className="pill">This month</span></div>
              {categoryData.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryData} margin={{top:10,right:8,left:0,bottom:4}}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f4"/><XAxis dataKey="category" tick={{fontSize:11,fill:'#7b8494'}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:11,fill:'#7b8494'}} axisLine={false} tickLine={false} tickFormatter={v=>`₦${v/1000}k`}/><Tooltip formatter={v=>money(v)}/><Bar dataKey="total" fill="#4c72d9" radius={[6,6,0,0]} maxBarSize={44}/></BarChart></ResponsiveContainer></div> : <div className="empty-chart"><div className="empty-icon"><CircleDollarSign/></div><strong>Your spending story starts here</strong><span>Add an expense to see your category breakdown.</span></div>}
            </div>
            <div className="panel budget-panel"><div className="panel-heading"><div><span className="eyebrow">SPENDING PLAN</span><h3>Monthly budget</h3></div><span className="budget-icon"><PiggyBank size={19}/></span></div><p className="muted small">Choose a monthly spending limit to keep your plans on track.</p>
              <form onSubmit={saveBudget} className="budget-form"><label htmlFor="budget">MONTHLY LIMIT (₦)</label><div className="budget-input"><span>₦</span><input id="budget" type="number" min="0" step="0.01" value={budgetInput} onChange={e=>setBudgetInput(e.target.value)} placeholder="e.g. 150000"/></div><button className="secondary-btn">Save budget</button></form>
              {summary?.budget > 0 && <div className="budget-progress"><div className="progress-copy"><span>Budget used</span><strong>{Math.min(100,Math.round(summary.expenses/summary.budget*100))}%</strong></div><div className="progress-track"><div className={`progress-fill ${summary.expenses>summary.budget?'over':''}`} style={{width:`${Math.min(100,summary.expenses/summary.budget*100)}%`}}/></div><p className={summary.remainingBudget<0?'over-text':'muted small'}>{summary.remainingBudget<0?`You are ${money(Math.abs(summary.remainingBudget))} over budget.`:`${money(summary.remainingBudget)} left to spend this month.`}</p></div>}
            </div>
          </section>
          <section className="panel transactions-panel" id="transactions"><div className="panel-heading transactions-heading"><div><span className="eyebrow">YOUR ACTIVITY</span><h3>Recent transactions</h3></div><button className="primary-btn" onClick={()=>{setEditingId(null);setForm(emptyForm);setShowForm(true)}}><Plus size={17}/> Add transaction</button></div>
            <div className="table-tools"><div className="search-box"><Search size={16}/><input placeholder="Search transactions..." value={search} onChange={e=>setSearch(e.target.value)}/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All transactions</option><option value="income">Income</option><option value="expense">Expenses</option></select></div>
            <div className="table-scroll"><table><thead><tr><th>DESCRIPTION</th><th>CATEGORY</th><th>DATE</th><th>TYPE</th><th className="align-right">AMOUNT</th><th></th></tr></thead><tbody>
              {visibleTransactions.map(item=><tr key={item.id}><td><div className="transaction-title"><span className={`transaction-icon ${item.type}`}>{item.type==='income'?<ArrowDownRight size={17}/>:<ArrowUpRight size={17}/>}</span><div><strong>{item.title}</strong><small>{item.notes || 'Personal transaction'}</small></div></div></td><td><span className="category-tag">{item.category}</span></td><td>{new Date(`${item.transaction_date}T00:00:00`).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</td><td><span className={`type-label ${item.type}`}>{item.type}</span></td><td className={`align-right amount ${item.type}`}>{item.type==='income'?'+':'−'}{money(item.amount)}</td><td><div className="row-actions"><button className="icon-btn" title="Edit" onClick={()=>editTransaction(item)}><Pencil size={15}/></button><button className="icon-btn danger-icon" title="Delete" onClick={()=>deleteTransaction(item.id)}><Trash2 size={15}/></button></div></td></tr>)}
              {!visibleTransactions.length && <tr><td colSpan="6"><div className="empty-table">{transactions.length?'No transactions match your search.':'No transactions yet. Add your first income or expense.'}</div></td></tr>}
            </tbody></table></div><div className="table-footer"><span>{visibleTransactions.length} transaction{visibleTransactions.length===1?'':'s'} shown</span><span>Private to your account</span></div>
          </section>
          <footer className="footer">FinTrack <span>·</span> A clearer view of your money.</footer>
        </div>
      </main>
      {showForm && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false)}}><form className="transaction-modal" onSubmit={saveTransaction}><div className="modal-heading"><div><span className="eyebrow">{editingId?'UPDATE ENTRY':'NEW ENTRY'}</span><h3>{editingId?'Edit transaction':'Add a transaction'}</h3></div><button type="button" className="icon-btn" onClick={()=>setShowForm(false)}><X/></button></div>
        <label>Transaction title<input required maxLength="120" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Monthly salary"/></label>
        <div className="form-two"><label>Amount (₦)<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="0.00"/></label><label>Type<select value={form.type} onChange={e=>setForm({...form,type:e.target.value,category:e.target.value==='income'?'Salary':'Food'})}><option value="expense">Expense</option><option value="income">Income</option></select></label></div>
        <div className="form-two"><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Date<input type="date" required value={form.transaction_date} onChange={e=>setForm({...form,transaction_date:e.target.value})}/></label></div>
        <label>Notes (optional)<textarea maxLength="500" rows="3" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Add a short note..."/></label>
        <div className="modal-actions"><button type="button" className="cancel-btn" onClick={()=>setShowForm(false)}>Cancel</button><button className="primary-btn">{editingId?'Save changes':'Add transaction'}</button></div>
      </form></div>}
    </div>
  );
}

function StatCard({title,value,icon,tone,detail}) {
  return <article className="stat-card"><div className="stat-top"><span>{title}</span><span className={`stat-icon ${tone}`}>{icon}</span></div><strong className="stat-value">{value}</strong><span className="stat-detail">{detail}</span></article>;
}
