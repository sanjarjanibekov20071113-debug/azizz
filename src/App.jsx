import React, { useState, useEffect, useRef } from 'react';

const API_URL = "https://69e50965cfa9394db8daa4cb.mockapi.io/users";

export default function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login'); 
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('clock');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [alarms, setAlarms] = useState([]);
  const [worldClocks, setWorldClocks] = useState([]);
  const [activeAlert, setActiveAlert] = useState(null);

  // Состояния для Секундомера и Таймера
  const [swTime, setSwTime] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  
  const alarmInterval = useRef(null); // Для повторения звука

  // 1. Обновление времени
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // 2. Функция генерации звука (Beep)
  const playBeep = (freq = 880, duration = 0.2) => {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.connect(gain);
    gain.connect(context.destination);
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.2, context.currentTime);
    osc.start();
    osc.stop(context.currentTime + duration);
  };

  // 3. Проверка будильника (каждую секунду)
  useEffect(() => {
    const nowIso = new Date().toISOString().slice(0, 16); // Формат "YYYY-MM-DDTHH:mm"
    const triggered = alarms.find(a => a.datetime === nowIso && !a.dismissed);
    
    if (triggered) {
      setActiveAlert(triggered);
      // Запускаем повторяющийся звук
      alarmInterval.current = setInterval(() => playBeep(900, 0.5), 1000);
      
      const updated = alarms.map(a => a.id === triggered.id ? { ...a, dismissed: true } : a);
      setAlarms(updated);
      saveToCloud(updated, worldClocks);
    }
  }, [currentTime]);

  // 4. Логика Таймера
  useEffect(() => {
    let t;
    if (timerActive && timerSeconds > 0) {
      t = setInterval(() => setTimerSeconds(s => s - 1), 1000);
    } else if (timerActive && timerSeconds === 0) {
      setTimerActive(false);
      playBeep(440, 1); // Звук окончания таймера
      alert("Таймер завершен!");
    }
    return () => clearInterval(t);
  }, [timerActive, timerSeconds]);

  // 5. Логика Секундомера
  useEffect(() => {
    let s;
    if (swRunning) {
      s = setInterval(() => setSwTime(prev => prev + 100), 100);
    }
    return () => clearInterval(s);
  }, [swRunning]);

  // Функции API
  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(API_URL);
      const users = await res.json();
      const found = users.find(u => u.username === formData.username);

      if (authMode === 'login') {
        if (found && found.password === formData.password) {
          setUser(found);
          setAlarms(found.alarms || []);
          setWorldClocks(found.worldClocks || []);
        } else alert("Неверный логин или пароль");
      } else {
        if (found) alert("Логин занят");
        else {
          const create = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...formData, alarms: [], worldClocks: [] })
          });
          setUser(await create.json());
        }
      }
    } catch (e) { alert("Ошибка сервера"); }
    finally { setLoading(false); }
  };

  const saveToCloud = async (newAlarms, newWorld) => {
    if (!user) return;
    await fetch(`${API_URL}/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...user, alarms: newAlarms, worldClocks: newWorld })
    });
  };

  const stopAlarm = () => {
    setActiveAlert(null);
    if (alarmInterval.current) clearInterval(alarmInterval.current);
  };

  if (!user) return (
    <div className="auth-screen">
      <style>{`
        .auth-screen { height: 100vh; display: flex; align-items: center; justify-content: center; background: #000; color: #fff; font-family: sans-serif; }
        .auth-card { background: #0a0a0a; padding: 40px; border-radius: 30px; width: 340px; border: 1px solid #1a1a1a; box-shadow: 0 0 50px rgba(0,210,255,0.1); }
        .auth-tabs { display: flex; background: #111; border-radius: 12px; padding: 4px; margin-bottom: 25px; }
        .auth-tabs button { flex: 1; padding: 10px; border: none; background: none; color: #555; cursor: pointer; }
        .auth-tabs button.active { background: #1a1a1a; color: #00d2ff; border-radius: 10px; }
        input { width: 100%; padding: 14px; margin-bottom: 12px; border-radius: 12px; border: 1px solid #222; background: #000; color: #fff; box-sizing: border-box; outline: none; }
        .btn-neon { width: 100%; padding: 16px; border: none; border-radius: 12px; background: #00d2ff; color: #000; font-weight: 900; cursor: pointer; transition: 0.3s; }
      `}</style>
      <div className="auth-card">
        <h1 style={{textAlign:'center', color:'#00d2ff', letterSpacing:2}}>DIGITAL CLOUD</h1>
        <div className="auth-tabs">
          <button className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>Вход</button>
          <button className={authMode === 'signup' ? 'active' : ''} onClick={() => setAuthMode('signup')}>Регистрация</button>
        </div>
        <form onSubmit={handleAuth}>
          <input placeholder="Логин" required onChange={e => setFormData({...formData, username: e.target.value})} />
          <input type="password" placeholder="Пароль" required onChange={e => setFormData({...formData, password: e.target.value})} />
          <button className="btn-neon">{loading ? "СИНХРОНИЗАЦИЯ..." : "ПРОДОЛЖИТЬ"}</button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="app-main">
      <style>{`
        .app-main { min-height: 100vh; background: #000; color: #fff; font-family: 'Inter', sans-serif; }
        .top-nav { display: flex; justify-content: space-around; padding: 20px; background: #0a0a0a; border-bottom: 1px solid #1a1a1a; position: sticky; top: 0; z-index: 10; }
        .top-nav button { background: none; border: none; color: #444; font-weight: 800; cursor: pointer; }
        .top-nav button.active { color: #00d2ff; }
        .container { max-width: 500px; margin: 0 auto; padding: 20px; text-align: center; }
        .clock-big { font-size: 70px; font-weight: 100; color: #00d2ff; margin: 50px 0; font-variant-numeric: tabular-nums; }
        .card { background: #0a0a0a; border: 1px solid #1a1a1a; border-radius: 20px; padding: 20px; margin-bottom: 15px; text-align: left; }
        .alert-overlay { position: fixed; inset: 0; background: #00d2ff; color: #000; z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
      `}</style>

      {activeAlert && (
        <div className="alert-overlay">
          <div style={{fontSize: 100, animation: 'bounce 1s infinite'}}>🔔</div>
          <h1 style={{fontSize: 40, letterSpacing: 5}}>БУДИЛЬНИК!</h1>
          <h2 style={{margin: '20px 0'}}>{activeAlert.note || "Проснись!"}</h2>
          <button className="btn-neon" style={{background:'#000', color:'#fff', width: 250}} onClick={stopAlarm}>ВЫКЛЮЧИТЬ</button>
        </div>
      )}

      <div className="top-nav">
        <button className={activeTab === 'clock' ? 'active' : ''} onClick={() => setActiveTab('clock')}>ВРЕМЯ</button>
        <button className={activeTab === 'world' ? 'active' : ''} onClick={() => setActiveTab('world')}>МИР</button>
        <button className={activeTab === 'alarms' ? 'active' : ''} onClick={() => setActiveTab('alarms')}>БУДИЛЬНИК</button>
        <button className={activeTab === 'tools' ? 'active' : ''} onClick={() => setActiveTab('tools')}>ТАЙМЕР</button>
      </div>

      <div className="container">
        {activeTab === 'clock' && <div className="clock-big">{currentTime.toLocaleTimeString()}</div>}

        {activeTab === 'world' && (
          <div>
            <form className="card" onSubmit={(e) => {
              e.preventDefault();
              const newW = { id: Date.now(), name: e.target.city.value, zone: e.target.zone.value };
              const upd = [...worldClocks, newW];
              setWorldClocks(upd); saveToCloud(alarms, upd);
              e.target.reset();
            }}>
              <input style={{width:'100%', marginBottom:10}} placeholder="Город/Страна" name="city" required />
              <select style={{width:'100%', padding:10, background:'#000', color:'#fff'}} name="zone">
                <option value="Asia/Bishkek">Бишкек (GMT+6)</option>
                <option value="Asia/Tokyo">Токио (GMT+9)</option>
                <option value="Europe/London">Лондон (GMT+0)</option>
                <option value="America/New_York">Нью-Йорк (GMT-5)</option>
              </select>
              <button className="btn-neon" style={{marginTop:10}}>ДОБАВИТЬ</button>
            </form>
            {worldClocks.map(w => (
              <div key={w.id} className="card" style={{display:'flex', justifyContent:'space-between'}}>
                <span>{w.name}</span>
                <b style={{color:'#00d2ff'}}>{currentTime.toLocaleTimeString('ru-RU', { timeZone: w.zone })}</b>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'alarms' && (
          <div>
            <form className="card" onSubmit={(e) => {
              e.preventDefault();
              const newA = { id: Date.now(), datetime: e.target.dt.value, note: e.target.note.value, dismissed: false };
              const upd = [...alarms, newA];
              setAlarms(upd); saveToCloud(upd, worldClocks);
              e.target.reset();
            }}>
              <input style={{width:'100%', marginBottom:10}} type="datetime-local" name="dt" required />
              <input style={{width:'100%', marginBottom:10}} placeholder="Что сделать?" name="note" />
              <button className="btn-neon">УСТАНОВИТЬ</button>
            </form>
            {alarms.map(a => (
              <div key={a.id} className="card" style={{display:'flex', justifyContent:'space-between'}}>
                <div>
                  <small style={{color:'#444'}}>{new Date(a.datetime).toLocaleDateString()}</small>
                  <div>{new Date(a.datetime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</div>
                  <div style={{fontSize:12, color:'#888'}}>{a.note}</div>
                </div>
                <button style={{color:'red', background:'none', border:'none'}} onClick={() => {
                   const upd = alarms.filter(i => i.id !== a.id);
                   setAlarms(upd); saveToCloud(upd, worldClocks);
                }}>✕</button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'tools' && (
          <div>
            <div className="card" style={{textAlign:'center'}}>
              <h2>Таймер</h2>
              <div style={{fontSize: 50, color: '#00d2ff', margin: '20px 0'}}>
                {Math.floor(timerSeconds/60)}:{Math.floor(timerSeconds%60).toString().padStart(2, '0')}
              </div>
              {!timerActive ? (
                <input style={{width:'60%', textAlign:'center'}} type="number" placeholder="Минуты" onChange={(e) => setTimerSeconds(e.target.value * 60)} />
              ) : null}
              <button className="btn-neon" style={{marginTop: 20}} onClick={() => setTimerActive(!timerActive)}>
                {timerActive ? 'СТОП' : 'СТАРТ'}
              </button>
            </div>

            <div className="card" style={{textAlign:'center'}}>
              <h2>Секундомер</h2>
              <div style={{fontSize: 40, margin: '20px 0'}}>{(swTime/1000).toFixed(1)} сек</div>
              <div style={{display:'flex', gap:10}}>
                <button className="btn-neon" onClick={() => setSwRunning(!swRunning)}>{swRunning ? 'ПАУЗА' : 'СТАРТ'}</button>
                <button className="btn-neon" style={{background:'#222', color:'#fff'}} onClick={() => {setSwTime(0); setSwRunning(false)}}>СБРОС</button>
              </div>
            </div>
          </div>
        )}
      </div>
      <button style={{position:'fixed', bottom:100, right:20, opacity:0.3}} onClick={()=>setUser(null)}>Выйти</button>
    </div>
  );
}