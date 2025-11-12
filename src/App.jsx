import React, { useState, useEffect } from 'react'; 
import axios from 'axios';
import './App.css'; // Наш обновленный CSS

// --- Импорты для Графика (без изменений) ---
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

// --- Наш главный компонент ---
function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [view, setView] = useState('login'); 
  const [email, setEmail] = useState(localStorage.getItem('email') || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const API_URL = 'http://127.0.0.1:8000';

  // --- Функции Логина, Регистрации, Выхода (без изменений) ---
  const handleLogin = async (e) => {
    e.preventDefault(); 
    setError(''); 
    try {
      const formData = new URLSearchParams();
      formData.append('username', email); 
      formData.append('password', password);
      const response = await axios.post(`${API_URL}/login`, formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      const newToken = response.data.access_token;
      setToken(newToken);
      localStorage.setItem('token', newToken); 
      localStorage.setItem('email', email); 
    } catch (err) {
      console.error('Ошибка входа:', err);
      setError('Неправильный email или пароль.');
    }
  };
  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const response = await axios.post(`${API_URL}/register`, { email: email, password: password });
      console.log('Успешная регистрация:', response.data);
      setView('login');
      setError('Вы успешно зарегистрированы! Теперь можете войти.');
    } catch (err) {
      console.error('Ошибка регистрации:', err);
      setError('Этот email уже занят или произошла ошибка.');
    }
  };
  const handleLogout = () => {
    setToken(null);
    setAnalytics(null); 
    setEmail(''); 
    setPassword('');
    localStorage.removeItem('token');
    localStorage.removeItem('email'); 
  };

  // --- Загрузка аналитики (без изменений) ---
  useEffect(() => {
    if (token) {
      const fetchAnalytics = async () => {
        setLoading(true);
        setError('');
        try {
          const response = await axios.get(`${API_URL}/dashboard/analytics`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          setAnalytics(response.data); 
        } catch (err) {
          console.error('Ошибка загрузки аналитики:', err);
          setError('Не удалось загрузить аналитику. Ваш токен мог устареть.');
          if (err.response && err.response.status === 401) {
            handleLogout(); 
          }
        }
        setLoading(false);
      };
      fetchAnalytics(); 
    }
  }, [token]); 

  // --- Если мы УЖЕ вошли (есть токен), показываем Дашборд ---
  if (token) {
    const installCode = 
`<script src="${API_URL}/sdk.js" async defer></script>
<script>
  window.MyAnalytics = window.MyAnalytics || {};
  window.MyAnalytics.init = MyAnalytics.init || function() {
    (MyAnalytics.q = MyAnalytics.q || []).push(arguments);
  };
  MyAnalytics.init({
    client_id: "${email}"
  });
</script>`;

    const chartData = {
      labels: ['Просмотры страниц', 'Добавлено в корзину'],
      datasets: [
        {
          label: 'Количество событий',
          data: [
            analytics ? analytics.page_views : 0, 
            analytics ? analytics.add_to_carts : 0
          ],
          backgroundColor: [
            'rgba(54, 162, 235, 0.6)',
            'rgba(75, 192, 192, 0.6)',
          ],
        },
      ],
    };

    const chartOptions = {
      responsive: true,
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: 'Ключевые события',
        },
      },
    };

    // --- 👇 ВОТ ИЗМЕНЕНИЕ: Обернули всё в <main> ---
    return (
      <main className="app-container">
        <h1>Добро пожаловать в Дашборд!</h1>
        <p>Вы вошли как: {email}</p>
        <button onClick={handleLogout} className="secondary">Выйти</button>
        <hr />
        
        <h2>Аналитика (глобальная)</h2>
        {loading && <p>Загрузка...</p>}
        {error && <p style={{ color: 'red' }}>{error}</p>}
        
        {analytics && (
          <div className="analytics-box">
            {/* Мы уберем старые цифры, т.к. они теперь на графике */}
            {/* <p><strong>Всего событий:</strong> {analytics.total_events}</p> */}

            <div style={{ maxWidth: '600px', margin: '40px auto' }}>
              <Bar options={chartOptions} data={chartData} />
            </div>
          </div>
        )}
        
        <hr />
        <h2>Код для установки</h2>
        <pre><code>{installCode}</code></pre>
      </main>
    );
  }

  // --- Формы Логина/Регистрации ---
  // --- 👇 ВОТ ИЗМЕНЕНИЕ: Обернули формы в <main> ---
  return (
    <main className="app-container">
      {view === 'login' ? (
        <form onSubmit={handleLogin}>
          <h2>Вход в Дашборд</h2>
          <label htmlFor="email">Email</label>
          <input type="email" id="email" placeholder="Email (test@example.com)" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label htmlFor="password">Пароль</label>
          <input type="password" id="password" placeholder="Пароль (12345)" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit">Войти</button>
          <p>Нет аккаунта? <a href="#" onClick={() => { setView('register'); setError(''); }}>Зарегистрироваться</a></p>
        </form>
      ) : (
        <form onSubmit={handleRegister}>
          <h2>Регистрация</h2>
          <label htmlFor="email-reg">Email</label>
          <input type="email" id="email-reg" placeholder="Ваш email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label htmlFor="password-reg">Пароль</label>
          <input type="password" id="password-reg" placeholder="Придумайте пароль" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit">Зарегистрироваться</button>
          <p>Уже есть аккаунт? <a href="#" onClick={() => { setView('login'); setError(''); }}>Войти</a></p>
        </form>
      )}
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </main>
  );
}

export default App;