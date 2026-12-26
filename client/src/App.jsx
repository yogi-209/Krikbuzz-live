import { useCallback, useEffect, useRef, useState } from 'react';
import './App.css';

const API = '';

function api(path, options = {}) {
  const token = localStorage.getItem('krikbuzz_token');
  return fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  }).then(async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Something went wrong');
    return data;
  });
}

function readStoredUser() {
  try {
    const stored = localStorage.getItem('krikbuzz_user');
    if (!stored || stored === 'undefined') return null;
    const parsed = JSON.parse(stored);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    localStorage.removeItem('krikbuzz_user');
    return null;
  }
}

function AuthModal({ mode, setMode, onClose, onAuth }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (mode === 'forgot') {
        const data = await api('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: form.email }),
        });
        setSuccess(data.message);
        return;
      }
      if (mode === 'reset') {
        if (form.password !== form.confirmPassword) throw new Error('Passwords do not match');
        const token = new URLSearchParams(location.search).get('token');
        if (!token) throw new Error('Reset link is invalid');
        const data = await api('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ token, password: form.password }),
        });
        setSuccess(data.message);
        return;
      }
      const endpoint = mode === 'admin-login' ? '/api/auth/admin/login' : `/api/auth/${mode}`;
      const data = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify(form),
      });
      onAuth(data);
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" aria-label="Close" onClick={onClose}>×</button>
        <div className="brand-mark"><span>KL</span></div>
        <h2 id="auth-title">{mode === 'signup' ? 'Join the fan zone' : mode === 'forgot' ? 'Forgot password' : mode === 'reset' ? 'Create a new password' : mode === 'admin-login' ? 'Admin login' : 'Welcome back'}</h2>
        <p>{mode === 'signup' ? 'Create your account to predict and chat.' : mode === 'forgot' ? 'Enter your email and we will send you a secure reset link.' : mode === 'reset' ? 'Choose a strong password for your account.' : mode === 'admin-login' ? 'Authorized administration access only.' : 'Sign in to keep the conversation live.'}</p>
        <form onSubmit={submit}>
          {mode === 'signup' && <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>}
          {(mode === 'signup' || mode === 'login' || mode === 'admin-login' || mode === 'forgot') && <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>}
          {(mode === 'signup' || mode === 'login' || mode === 'admin-login' || mode === 'reset') && <label>{mode === 'reset' ? 'New password' : 'Password'}<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={mode === 'signup' || mode === 'reset' ? 8 : 1} /></label>}
          {mode === 'reset' && <label>Confirm password<input type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} required minLength={8} /></label>}
          {error && <div className="form-error" role="alert">{error}</div>}
          {success && <div className="form-success" role="status">{success}</div>}
          <button className="primary-button" type="submit">{mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : mode === 'reset' ? 'Update password' : mode === 'admin-login' ? 'Admin sign in' : 'Sign in'}</button>
        </form>
        {mode === 'login' && <button className="text-button" onClick={() => setMode('forgot')}>Forgot password?</button>}
        {(mode === 'login' || mode === 'forgot' || mode === 'reset') && <button className="text-button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'New fan? Create account' : 'Back to sign in'}</button>}
        {mode === 'signup' && <button className="text-button" onClick={() => setMode('login')}>Already have an account? Sign in</button>}
        {mode === 'admin-login' && <button className="text-button" onClick={() => setMode('login')}>Fan sign in</button>}
      </section>
    </div>
  );
}

export default function App() {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [chat, setChat] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [chatText, setChatText] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [authMode, setAuthMode] = useState(() =>
    location.pathname === '/reset-password' && new URLSearchParams(location.search).get('token') ? 'reset' : null
  );
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [predictionMessage, setPredictionMessage] = useState('');
  const [matchTab, setMatchTab] = useState('live');
  const [selectedMatchId, setSelectedMatchId] = useState('demo');
  const [matches, setMatches] = useState([]);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [scorecardLoading, setScorecardLoading] = useState(false);
  const [scorecardError, setScorecardError] = useState('');
  const [ballEffect, setBallEffect] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizMessage, setQuizMessage] = useState('');
  const [chatMessage, setChatMessage] = useState('');
  const [fanCount, setFanCount] = useState(0);
  const [socketStatus, setSocketStatus] = useState('connecting');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognitionRef = useRef(null);
  const lastSeq = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const data = await api(`/api/matches/${selectedMatchId}`);
      const normalized = {
        ...data,
        recentBalls: Array.isArray(data.recentBalls) ? data.recentBalls : [],
        inningsCards: Array.isArray(data.inningsCards) ? data.inningsCards : [],
        squads: Array.isArray(data.squads) ? data.squads : [],
        batters: Array.isArray(data.batters) ? data.batters : [],
        bowlers: Array.isArray(data.bowlers) ? data.bowlers : [],
      };
      setMatch(normalized);
      setBalls(normalized.recentBalls);
      const highestSeq = normalized.recentBalls.reduce((highest, ball) => Math.max(highest, ball.seq || 0), 0);
      lastSeq.current = Math.max(lastSeq.current, highestSeq);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedMatchId]);

  useEffect(() => {
    refresh();
    setMatchesLoading(true);
    api('/api/matches')
      .then((rows) => setMatches(Array.isArray(rows) ? rows : []))
      .catch(() => setMatches([]))
      .finally(() => setMatchesLoading(false));
    api(`/api/matches/${selectedMatchId}/chat`).then((messages) => setChat(Array.isArray(messages) ? messages : [])).catch(() => setChat([]));
    api(`/api/matches/${selectedMatchId}/leaderboard`).then((rows) => setLeaderboard(Array.isArray(rows) ? rows : [])).catch(() => setLeaderboard([]));
    if (selectedMatchId === 'demo') api('/api/matches/demo/quizzes').then((question) => setQuiz(question)).catch(() => setQuiz(null));
  }, [refresh, selectedMatchId]);

  useEffect(() => {
    if (!match?.id) return;
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    let socket = null;
    let reconnectTimer = null;
    let stopped = false;

    const connect = () => {
      if (stopped) return;
      setSocketStatus(lastSeq.current ? 'reconnecting' : 'connecting');
      socket = new WebSocket(`${protocol}//${location.host}/ws?matchId=${encodeURIComponent(selectedMatchId)}&since=${lastSeq.current}`);
      socket.onopen = () => setSocketStatus('connected');
      socket.onclose = () => {
        if (stopped) return;
        setSocketStatus('reconnecting');
        reconnectTimer = window.setTimeout(connect, 1000);
      };
      socket.onmessage = (event) => {
        let message;
        try {
          message = JSON.parse(event.data);
        } catch {
          setError('Received an invalid realtime update');
          return;
        }
        if (message.type === 'ball') {
          if (message.seq <= lastSeq.current) return;
          lastSeq.current = message.seq;
          if (message.wicket) {
            setBallEffect({ type: 'wicket', key: message.seq, title: 'WICKET!', detail: `${message.batter} is out` });
          } else if (message.runs === 6) {
            setBallEffect({ type: 'six', key: message.seq, title: 'SIX!', detail: `${message.batter} clears the rope` });
          } else if (message.runs === 4) {
            setBallEffect({ type: 'four', key: message.seq, title: 'FOUR!', detail: `${message.batter} finds the boundary` });
          }
          if (message.wicket || message.runs === 4 || message.runs === 6) {
            window.setTimeout(() => setBallEffect((current) => current?.key === message.seq ? null : current), 1800);
          }
          setBalls((current) => [
            ...(Array.isArray(current) ? current : []).filter((ball) => ball.seq !== message.seq),
            message,
          ].sort((a, b) => a.seq - b.seq).slice(-30));
          refresh();
        } else if (message.type === 'chat') {
          setChat((current) => [...(Array.isArray(current) ? current : []), message].slice(-50));
        } else if (message.type === 'fan_count') {
          setFanCount(Number(message.count) || 0);
        }
      };
      socket.onerror = () => setSocketStatus('reconnecting');
    };

    connect();
    return () => {
      stopped = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (socket) socket.close();
    };
  }, [match?.id, refresh, selectedMatchId]);

  useEffect(() => {
    const interval = setInterval(refresh, 2500);
    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
      }
      setQuestion(transcript.trim());
      if (event.results[event.results.length - 1]?.isFinal) {
        setIsListening(false);
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    return () => {
      recognition.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (selectedMatchId !== 'demo') return;
      api('/api/matches/demo/quizzes')
        .then((question) => setQuiz(question))
        .catch(() => setQuiz(null));
    }, 5000);
    return () => clearInterval(interval);
  }, [selectedMatchId]);

  const handleAuth = (data) => {
    localStorage.setItem('krikbuzz_token', data.token);
    localStorage.setItem('krikbuzz_user', JSON.stringify(data.user));
    setUser(data.user);
    setAuthMode(null);
  };
  const logout = () => {
    localStorage.removeItem('krikbuzz_token');
    localStorage.removeItem('krikbuzz_user');
    setUser(null);
  };
  const sendChat = async (event) => {
    event.preventDefault();
    setChatMessage('');
    try {
      await api(`/api/matches/${selectedMatchId}/chat`, { method: 'POST', body: JSON.stringify({ text: chatText }) });
      setChatText('');
      setChatMessage('Message sent');
    } catch (err) {
      setChatMessage(err.message);
    }
  };
  const predict = async (bucket) => {
    if (!user) return setAuthMode('login');
    setPredictionMessage('');
    try {
      const over = match?.nextOver || Math.floor((match?.legalBalls || 0) / 6) + 1;
      await api(`/api/matches/${selectedMatchId}/predictions`, { method: 'POST', body: JSON.stringify({ innings: match?.innings || 1, over, bucket }) });
      setPredictionMessage(`Prediction locked: ${bucket} runs`);
      api(`/api/matches/${selectedMatchId}/leaderboard`).then(setLeaderboard);
    } catch (err) {
      setPredictionMessage(err.message);
    }
  };
  const submitQuiz = async (answer) => {
    if (!user) return setAuthMode('login');
    setQuizAnswer(answer);
    setQuizMessage('');
    try {
      const data = await api(`/api/matches/${selectedMatchId}/quizzes/answer`, {
        method: 'POST',
        body: JSON.stringify({ quizId: quiz.quizId, answer }),
      });
      setQuizMessage(data.correct ? `Correct! +${data.points} points` : `Not this time. Correct answer: ${data.correctAnswer}`);
      api(`/api/matches/${selectedMatchId}/leaderboard`).then((rows) => setLeaderboard(Array.isArray(rows) ? rows : []));
    } catch (err) {
      setQuizMessage(err.message);
    }
  };
  const toggleListening = () => {
    if (!recognitionRef.current) {
      setAnswer('Voice input is not supported in this browser. Please type your question.');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    try {
      window.speechSynthesis?.cancel();
      setIsListening(true);
      recognitionRef.current.start();
    } catch {
      setIsListening(false);
      setAnswer('Microphone is unavailable. Please allow microphone access or type your question.');
    }
  };
  const toggleSpeaking = () => {
    if (!('speechSynthesis' in window)) {
      setAnswer('Voice playback is not supported in this browser.');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    if (!answer) return;
    const utterance = new SpeechSynthesisUtterance(answer);
    utterance.lang = 'en-IN';
    utterance.rate = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };
  const ask = async (event) => {
    event.preventEvent?.();
    event.preventDefault();
    setAnswer('');
    try {
      const data = await api(`/api/matches/${selectedMatchId}/ask`, { method: 'POST', body: JSON.stringify({ question }) });
      setAnswer(data.answer);
      if ('speechSynthesis' in window && data.answer) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(data.answer);
        utterance.lang = 'en-IN';
        utterance.rate = 1;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      }
    } catch (err) {
      setAnswer(err.message);
    }
  };
  const loadScorecard = async () => {
    setScorecardLoading(true);
    setScorecardError('');
    try {
      const data = await api(`/api/matches/${selectedMatchId}/scorecard`);
      setMatch((current) => ({
        ...(current || {}),
        inningsCards: Array.isArray(data.inningsCards) ? data.inningsCards : [],
      }));
    } catch (err) {
      setScorecardError(err.message);
    } finally {
      setScorecardLoading(false);
    }
  };
  const selectMatch = (matchId) => {
    lastSeq.current = 0;
    setSelectedMatchId(matchId);
    setBalls([]);
    if (matchId !== 'demo') setQuiz(null);
    setMatchTab('live');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const overs = match?.overs || '0.0';
  const runRate = match?.runRate || '0.00';

  return (
    <div className="app-shell">
      {ballEffect && (
        <div className={`ball-effect ball-effect-${ballEffect.type}`} key={ballEffect.key} role="status" aria-live="assertive">
          <div className="ball-effect-ring">
            <span>{ballEffect.title}</span>
            <small>{ballEffect.detail}</small>
          </div>
          {Array.from({ length: 16 }, (_, index) => <i key={index} style={{ '--particle': index }} />)}
        </div>
      )}
      <header className="topbar">
        <a className="logo" href="/" aria-label="Krikbuzz Live home"><span className="logo-ball">K</span><span>Krikbuzz <b>LIVE</b></span></a>
        <nav aria-label="Main navigation">
          <button className={matchTab === 'live' ? 'nav-active' : ''} onClick={() => setMatchTab('live')}>Live</button>
          <button className={matchTab === 'matches' ? 'nav-active' : ''} onClick={() => setMatchTab('matches')}>Matches</button>
          <button className={matchTab === 'series' ? 'nav-active' : ''} onClick={() => setMatchTab('series')}>News</button>
        </nav>
        {user ? (
          <div className="user-chip">
            <span>{user.name.charAt(0)}</span>
            {user.role === 'admin' && <b className="admin-badge">Admin</b>}
            <button onClick={logout} title="Sign out">{user.name}</button>
          </div>
        ) : (
          <div className="auth-actions">
            <button className="admin-login-button" onClick={() => setAuthMode('admin-login')}>Admin</button>
            <button className="login-button" onClick={() => setAuthMode('login')}>Sign in</button>
          </div>
        )}
      </header>

      {loading ? <main className="loading-state" role="status">Loading live match…</main> : error ? <main className="error-state" role="alert"><h2>Match connection interrupted</h2><p>{error}</p><button onClick={refresh}>Try again</button></main> : (
        <main className="match-layout">
          <section className="match-column" aria-label="Live match">
            <div className="match-meta">
              <span className="live-pill"><i /> {socketStatus === 'connected' ? 'LIVE' : socketStatus === 'reconnecting' ? 'RECONNECTING' : 'CONNECTING'}</span>
              <span>1st T20 · Wankhede Stadium</span>
            </div>
            <div className="match-tabs" role="tablist" aria-label="Match information">
              {[
                ['live', 'Live'],
                ['matches', 'Matches'],
                ['scorecard', 'Scorecard'],
                ['squads', 'Playing XI'],
                ['series', 'Series'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`match-tab-${id}`}
                  aria-controls="match-tab-panel"
                  aria-selected={matchTab === id}
                  className={matchTab === id ? 'active' : ''}
                  onClick={() => {
                    setMatchTab(id);
                    if (id === 'scorecard') loadScorecard();
                    requestAnimationFrame(() => document.getElementById('match-tab-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {matchTab === 'matches' && (
              <div id="match-tab-panel" className="detail-card match-browser" role="tabpanel" aria-labelledby="match-tab-matches">
                <div className="section-heading"><h2>Matches</h2><span>Live · Upcoming · Completed</span></div>
                {matchesLoading && <p className="empty-message" role="status">Loading matches…</p>}
                <div className="match-status-grid">
                  {['live', 'upcoming', 'completed'].map((status) => (
                    <section className="match-status-section" key={status}>
                      <h3>{status === 'live' ? 'Live now' : status === 'upcoming' ? 'Upcoming' : 'Completed'}</h3>
                      {(matches || []).filter((item) => item.status === status).map((item) => (
                        <button className={`match-list-card ${selectedMatchId === item.id ? 'selected' : ''}`} type="button" key={item.id} onClick={() => selectMatch(item.id)}>
                          <div className="match-list-meta"><span className={`status-dot ${status}`}>{status}</span><small>{item.tournament || 'T20 Match'}</small></div>
                          <strong>{item.teamA} <span>vs</span> {item.teamB}</strong>
                          {status === 'live' && <p>{item.score}/{item.wickets} · {item.overs} overs · RR {item.runRate}</p>}
                          {status === 'completed' && <p>{item.result || `${item.score}/${item.wickets} · ${item.overs} overs`}</p>}
                          {status === 'upcoming' && <p>{item.venue || 'Venue to be announced'} · {item.startTime ? new Date(item.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Date to be announced'}</p>}
                        </button>
                      ))}
                      {!(matches || []).some((item) => item.status === status) && <p className="empty-message">No {status} matches.</p>}
                    </section>
                  ))}
                </div>
              </div>
            )}
            {matchTab === 'live' && (
              <div id="match-tab-panel" role="tabpanel" aria-labelledby="match-tab-live">
            <div className="scorecard">
              <div className="teams">
                <div className="team"><div className={`team-badge ${match.battingTeam === 'India' ? 'india' : 'australia'}`}>{match.battingTeam === 'India' ? 'IND' : 'AUS'}</div><strong>{match.battingTeam || match.teamA}</strong></div>
                <div className="score"><strong>{match.score}<small>/{match.wickets}</small></strong><span>{overs} OVERS</span></div>
                <div className="team"><div className={`team-badge ${match.bowlingTeam === 'Australia' ? 'australia' : 'india'}`}>{match.bowlingTeam === 'Australia' ? 'AUS' : 'IND'}</div><strong>{match.bowlingTeam || match.teamB}</strong></div>
              </div>
              <div className="score-strip">
                <span>Run rate <strong>{runRate}</strong></span>
                {match.target && <span>Target <strong>{match.target}</strong></span>}
                <span>Projected <strong>{match.projected || Math.round(Number(runRate) * 20)}</strong></span>
                <span>Partnership <strong>{match.partnershipRuns || 0} ({match.partnershipBalls || 0})</strong></span>
              </div>
            </div>

              <div className="players-strip" aria-label="Batter and bowler details">
                <div className="batters">
                  <span>BATTERS</span>
                  {(match.batters || []).map((batter) => (
                    <div className="player-row" key={batter.name}>
                      <strong>{batter.name}{batter.name === match.striker ? '*' : ''}</strong>
                      <b>{batter.runs}<small> ({batter.balls}) · SR {batter.strikeRate || '0.0'} · 4s {batter.fours || 0} · 6s {batter.sixes || 0}</small></b>
                    </div>
                  ))}
                </div>
                <div className="bowlers">
                  <span>BOWLER</span>
                  {(match.bowlers || []).slice(0, 1).map((bowler) => (
                    <div className="player-row" key={bowler.name}>
                      <strong>{bowler.name}</strong>
                      <b>{bowler.wickets}-{bowler.runs}<small> ({bowler.overs}) · Econ {bowler.economy || '0.00'}</small></b>
                    </div>
                  ))}
                </div>
              </div>

            <div className="over-strip" aria-label="Recent balls">
              {balls.slice(-6).map((ball) => <span key={ball.seq} className={`ball ${ball.wicket ? 'wicket' : ball.runs >= 4 ? 'boundary' : ''}`}>{ball.display ?? (ball.wicket ? 'W' : ball.runs)}</span>)}
              {balls.length === 0 && <span className="empty-over">Waiting for the first delivery</span>}
            </div>

            <div className="commentary-card">
              <div className="section-heading"><h2>Ball by ball</h2><span>Live commentary</span></div>
              <div className="commentary-list">
                {[...balls].reverse().map((ball) => (
                  <article className="commentary-row" key={ball.seq}>
                    <div className={`ball-small ${ball.wicket ? 'wicket' : ball.runs >= 4 ? 'boundary' : ''}`}>{ball.display ?? (ball.wicket ? 'W' : ball.runs)}</div>
                    <div><h3>{ball.over}.{ball.ball} · {ball.batter} batting</h3><p>{ball.commentary}</p></div>
                  </article>
                ))}
                {balls.length === 0 && <p className="empty-message">The first ball is on its way.</p>}
              </div>
            </div>
              </div>
            )}
            {matchTab === 'scorecard' && (
              <div id="match-tab-panel" className="detail-card" role="tabpanel" aria-labelledby="match-tab-scorecard">
                <div className="section-heading"><h2>Full scorecard</h2><span>Both innings</span></div>
                {scorecardLoading && <p className="empty-message" role="status">Loading scorecard…</p>}
                {scorecardError && <p className="form-error" role="alert">{scorecardError}</p>}
                {(match.inningsCards || []).map((innings) => (
                  <div className="innings-scorecard" key={innings.innings}>
                    <div className="innings-head"><div><span>INNINGS {innings.innings}</span><strong>{innings.team}</strong></div><b>{innings.runs}/{innings.wickets}<small> ({innings.overs})</small></b></div>
                    <div className="score-table-wrap">
                      <table className="score-table">
                        <thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>
                        <tbody>{innings.batters.map((batter) => <tr key={batter.name}><td><strong>{batter.name}</strong><small>{batter.wicketText}</small></td><td>{batter.runs}</td><td>{batter.balls}</td><td>{batter.fours}</td><td>{batter.sixes}</td><td>{batter.strikeRate}</td></tr>)}</tbody>
                      </table>
                    </div>
                    <div className="score-table-wrap">
                      <table className="score-table bowling-table">
                        <thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th></tr></thead>
                        <tbody>{innings.bowlers.map((bowler) => <tr key={bowler.name}><td><strong>{bowler.name}</strong></td><td>{bowler.overs}</td><td>{bowler.maidens}</td><td>{bowler.runs}</td><td>{bowler.wickets}</td><td>{bowler.economy}</td></tr>)}</tbody>
                      </table>
                    </div>
                    <div className="innings-summary">
                      <span>Extras <strong>{innings.extras?.total || 0}</strong></span>
                      <small>b {innings.extras?.byes || 0} · lb {innings.extras?.legByes || 0} · w {innings.extras?.wides || 0} · nb {innings.extras?.noBalls || 0}</small>
                    </div>
                    {(innings.fallOfWickets || []).length > 0 && (
                      <div className="fall-wickets">
                        <strong>Fall of wickets</strong>
                        <div>{innings.fallOfWickets.map((wicket) => <span key={`${wicket.wicket}-${wicket.over}`}>{wicket.wicket}-{wicket.runs} ({wicket.batter}, {wicket.over})</span>)}</div>
                      </div>
                    )}
                  </div>
                ))}
                {!(match.inningsCards || []).length && <p className="empty-message">Scorecard will appear after the first ball.</p>}
              </div>
            )}
            {matchTab === 'squads' && (
              <div id="match-tab-panel" className="detail-card" role="tabpanel" aria-labelledby="match-tab-squads">
                <div className="section-heading"><h2>Playing XI</h2><span>Confirmed</span></div>
                <div className="squads-grid">
                  {(match.squads || []).map((squad) => (
                    <div className="team-squad" key={squad.team}>
                      <h3>{squad.team}</h3>
                      {squad.playingXi.map((player, index) => (
                        <div className="squad-row" key={player.name}>
                          <span>{index + 1}</span><div className="squad-avatar">{player.name.charAt(0)}</div>
                          <div><strong>{player.name}</strong><small>{player.role}</small></div>
                          {player.name === squad.captain && <b>C</b>}
                        </div>
                      ))}
                      {(squad.reserves || []).length > 0 && (
                        <div className="reserve-list">
                          <h4>Reserves</h4>
                          {squad.reserves.map((player) => (
                            <div className="reserve-row" key={player.id || player.name}>
                              <strong>{player.name}</strong><small>{player.role}</small>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {matchTab === 'series' && (
              <div id="match-tab-panel" className="detail-card" role="tabpanel" aria-labelledby="match-tab-series">
                <div className="section-heading"><h2>{match.series?.name}</h2><span>{match.series?.format}</span></div>
                <div className="series-content">
                  <h3>Series results</h3>
                  {(match.series?.results || []).map((item) => (
                    <div className="series-result" key={item.match}><strong>{item.match}</strong><span>{item.result}</span><small>{item.date}</small></div>
                  ))}
                  <h3>Standings</h3>
                  <table className="series-table">
                    <thead><tr><th>Team</th><th>P</th><th>W</th><th>L</th><th>Pts</th></tr></thead>
                    <tbody>{(match.series?.standings || []).map((row) => <tr key={row.team}><td><strong>{row.team}</strong></td><td>{row.played}</td><td>{row.won}</td><td>{row.lost}</td><td>{row.points}</td></tr>)}</tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          <aside className="side-column">
            {match.status === 'live' && <section className="prediction-card">
              <div className="prediction-title"><div><span className="eyebrow">NEXT OVER</span><h2>Predict the runs</h2></div><span className="lock">🔒</span></div>
              <p>How many runs in over {match.nextOver || Math.floor((match.legalBalls || 0) / 6) + 1}?</p>
              <div className="prediction-options">
                {['0-5', '6-10', '11+'].map((bucket) => <button key={bucket} onClick={() => predict(bucket)}>{bucket}<span>runs</span></button>)}
              </div>
              {predictionMessage && <p className="prediction-message" role="status">{predictionMessage}</p>}
            </section>}

            <section className="leaderboard-card">
              <div className="section-heading"><h2>Leaderboard</h2><span>Top 5</span></div>
              <div className="leaderboard-list">
                {leaderboard.slice(0, 5).map((row) => <div className="leader-row" key={row.rank}><span className={`rank rank-${row.rank}`}>{row.rank}</span><div className="avatar">{row.name?.charAt(0)}</div><strong>{row.name}</strong><b>{row.points} pts</b></div>)}
                {leaderboard.length === 0 && <p className="empty-message">Be the first to earn points.</p>}
              </div>
            </section>

            {match.status === 'live' && <section className="quiz-card">
              <div className="section-heading"><h2>Fan quiz</h2><span>+5 pts</span></div>
              {quiz ? (
                <div className="quiz-body">
                  <p>{quiz.question}</p>
                  <div className="quiz-options">
                    {(quiz.options || []).map((option) => (
                      <button
                        type="button"
                        key={option}
                        className={quizAnswer === option ? 'selected' : ''}
                        disabled={quiz.answered}
                        onClick={() => submitQuiz(option)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                  {quizMessage && <p className="quiz-message" role="status">{quizMessage}</p>}
                </div>
              ) : <p className="empty-message">Loading quiz…</p>}
            </section>}

            <section className="ask-card">
              <div className="section-heading"><h2><span className="spark">✦</span> Ask the match</h2></div>
              <form onSubmit={ask}>
                <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about the score or top scorer" aria-label="Ask about the match" />
                <button
                  type="button"
                  className={`voice-mic ${isListening ? 'listening' : ''}`}
                  onClick={toggleListening}
                  aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                  title={isListening ? 'Stop listening' : 'Ask by voice'}
                >
                  {isListening ? '■' : '🎙'}
                </button>
                <button type="submit" aria-label="Ask">→</button>
              </form>
              {answer && (
                <div className="ask-answer-wrap">
                  <p className="ask-answer" role="status">{answer}</p>
                  <button type="button" className="voice-play" onClick={toggleSpeaking} aria-label={isSpeaking ? 'Stop voice playback' : 'Read answer aloud'}>
                    {isSpeaking ? '◼ Stop' : '🔊 Listen'}
                  </button>
                </div>
              )}
            </section>
          </aside>

          <section className="chat-card" aria-label="Fan chat">
            <div className="section-heading"><h2>Fan chat</h2><span className="fan-count"><i /> {fanCount} watching</span></div>
            <div className="chat-list" aria-live="polite">
              {chat.map((message) => <div className="chat-message" key={message.id || `${message.timestamp}-${message.name}`}><div className="chat-avatar">{message.name?.charAt(0)}</div><div><strong>{message.name}</strong><p>{message.text}</p></div></div>)}
              {chat.length === 0 && <p className="empty-message">No messages yet. Start the chant!</p>}
            </div>
            <form className="chat-form" onSubmit={sendChat}>
              <input value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder={user ? 'Say something to the fans…' : 'Sign in to join the chat'} disabled={!user} maxLength={500} aria-label="Chat message" />
              <button type="submit" disabled={!user || !chatText.trim() || chatText.length > 500}>Send</button>
            </form>
            {chatMessage && <p className="chat-status" role="status">{chatMessage}</p>}
          </section>
        </main>
      )}
      {authMode && <AuthModal mode={authMode} setMode={setAuthMode} onClose={() => setAuthMode(null)} onAuth={handleAuth} />}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button className={matchTab === 'live' ? 'active' : ''} onClick={() => setMatchTab('live')}><span>●</span>Live</button>
        <button className={matchTab === 'matches' ? 'active' : ''} onClick={() => setMatchTab('matches')}><span>≡</span>Matches</button>
        <button className={matchTab === 'scorecard' ? 'active' : ''} onClick={() => { setMatchTab('scorecard'); loadScorecard(); }}><span>▦</span>Scorecard</button>
        <button className={matchTab === 'squads' ? 'active' : ''} onClick={() => setMatchTab('squads')}><span>◎</span>Squads</button>
      </nav>
    </div>
  );
}
