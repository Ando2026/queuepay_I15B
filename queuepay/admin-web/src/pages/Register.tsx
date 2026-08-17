import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import logo from '../assets/logo.png';

// Flux simulé du tableau d'affichage temps réel (côté vitrine gauche)
const LIVE_FEED: { code: string; guichet: string; status: 'Appelé' | 'En attente' | 'Payé' }[] = [
  { code: '#042', guichet: 'Guichet 3', status: 'Appelé' },
  { code: '#043', guichet: 'Guichet 1', status: 'En attente' },
  { code: '#041', guichet: 'Guichet 2', status: 'Payé' },
  { code: '#044', guichet: 'Guichet 3', status: 'En attente' },
  { code: '#040', guichet: 'Guichet 1', status: 'Payé' },
];

const Register: React.FC = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [feedIndex, setFeedIndex] = useState(0);
  const navigate = useNavigate();

  React.useEffect(() => {
    const interval = setInterval(() => {
      setFeedIndex((i) => (i + 1) % LIVE_FEED.length);
    }, 2600);
    return () => clearInterval(interval);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(false);

    // Vérification des mots de passe
    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    try {
      await api.post('/auth/register', {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        password: formData.password,
      });
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  };

  const visibleFeed = [0, 1, 2].map((offset) => LIVE_FEED[(feedIndex + offset) % LIVE_FEED.length]);

  return (
    <div className="qp-login">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');

        .qp-login {
          --ink: #16264A;
          --ink-soft: #2C3E63;
          --paper: #F3ECDD;
          --panel: #FFFDF8;
          --panel-2: #F6EFE1;
          --stroke: rgba(22, 38, 74, 0.12);
          --orange: #E7A253;
          --orange-deep: #CE8A3B;
          --orange-soft: rgba(231, 162, 83, 0.16);
          --green: #5C8A6A;
          --green-soft: rgba(92, 138, 106, 0.14);
          --text: #1B2740;
          --muted: #6B7690;
          --danger: #C1553F;

          min-height: 100vh;
          width: 100%;
          background: var(--paper);
          font-family: 'Inter', sans-serif;
          color: var(--text);
          position: relative;
        }

        .qp-login * { box-sizing: border-box; }

        .qp-shell {
          width: 100%;
          min-height: 100vh;
          display: grid;
          grid-template-columns: 1.05fr 0.95fr;
          background: var(--panel);
        }

        .qp-board {
          position: relative;
          padding: 56px 48px;
          background:
            radial-gradient(circle at 15% 15%, rgba(92, 138, 106, 0.10), transparent 45%),
            radial-gradient(circle at 85% 85%, rgba(231, 162, 83, 0.14), transparent 45%),
            linear-gradient(160deg, #16264A 0%, #101B36 60%);
          color: #F3ECDD;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
        }

        .qp-board::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(243,236,221,0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(243,236,221,0.045) 1px, transparent 1px);
          background-size: 28px 28px;
          mask-image: radial-gradient(circle at 30% 20%, black, transparent 70%);
          pointer-events: none;
        }

        .qp-brand {
          position: relative;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .qp-brand-mark {
          width: 42px;
          height: 42px;
          border-radius: 10px;
          background: var(--panel);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          padding: 6px;
          box-shadow: 0 4px 14px rgba(0,0,0,0.18);
        }

        .qp-brand-mark img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .qp-brand-name {
          font-family: 'Space Grotesk', sans-serif;
          font-weight: 600;
          font-size: 17px;
          letter-spacing: 0.01em;
          color: #F3ECDD;
        }

        .qp-brand-tag {
          font-size: 12px;
          color: rgba(243,236,221,0.6);
          margin-top: 1px;
        }

        .qp-hero {
          position: relative;
          margin-top: 40px;
        }

        .qp-hero h1 {
          font-family: 'Space Grotesk', sans-serif;
          font-weight: 600;
          font-size: 30px;
          line-height: 1.25;
          margin: 0 0 12px;
          max-width: 380px;
          color: #F8F4E9;
        }

        .qp-hero p {
          color: rgba(243,236,221,0.66);
          font-size: 14.5px;
          line-height: 1.6;
          max-width: 340px;
          margin: 0;
        }

        .qp-live-badge {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          background: rgba(92, 138, 106, 0.18);
          border: 1px solid rgba(92, 138, 106, 0.4);
          color: #8FCBA0;
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.08em;
          padding: 5px 10px 5px 8px;
          border-radius: 999px;
          margin-bottom: 18px;
        }

        .qp-pulse-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #8FCBA0;
          box-shadow: 0 0 0 0 rgba(143, 203, 160, 0.6);
          animation: qp-pulse 1.8s infinite;
        }

        @keyframes qp-pulse {
          0% { box-shadow: 0 0 0 0 rgba(143, 203, 160, 0.55); }
          70% { box-shadow: 0 0 0 8px rgba(143, 203, 160, 0); }
          100% { box-shadow: 0 0 0 0 rgba(143, 203, 160, 0); }
        }

        .qp-flap-board {
          position: relative;
          margin-top: 36px;
          background: rgba(243, 236, 221, 0.06);
          border: 1px solid rgba(243, 236, 221, 0.12);
          border-radius: 12px;
          padding: 6px;
          backdrop-filter: blur(6px);
        }

        .qp-flap-row {
          display: grid;
          grid-template-columns: 64px 1fr auto;
          align-items: center;
          gap: 14px;
          padding: 13px 14px;
          font-family: 'JetBrains Mono', monospace;
          border-bottom: 1px solid rgba(243,236,221,0.07);
          animation: qp-flap-in 0.5s ease;
        }

        .qp-flap-row:last-child { border-bottom: none; }

        @keyframes qp-flap-in {
          from { opacity: 0; transform: translateY(-6px); filter: blur(2px); }
          to { opacity: 1; transform: translateY(0); filter: blur(0); }
        }

        .qp-flap-code {
          font-weight: 500;
          font-size: 14px;
          color: var(--orange);
        }

        .qp-flap-guichet {
          font-size: 13px;
          color: #F3ECDD;
          opacity: 0.85;
        }

        .qp-flap-status {
          font-size: 10.5px;
          letter-spacing: 0.04em;
          padding: 3px 9px;
          border-radius: 999px;
          white-space: nowrap;
        }

        .qp-board-foot {
          position: relative;
          display: flex;
          gap: 28px;
          margin-top: 36px;
          padding-top: 20px;
          border-top: 1px solid rgba(243,236,221,0.12);
        }

        .qp-stat b {
          display: block;
          font-family: 'Space Grotesk', sans-serif;
          font-size: 19px;
          font-weight: 600;
          color: #F8F4E9;
        }

        .qp-stat span {
          font-size: 11.5px;
          color: rgba(243,236,221,0.58);
        }

        .qp-form-panel {
          position: relative;
          background: var(--panel);
          padding: 56px 48px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .qp-form-panel::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 1px;
          background-image: radial-gradient(circle, var(--paper) 3px, transparent 3.5px);
          background-size: 16px 22px;
          background-repeat: repeat-y;
          background-position: -8px 0;
        }

        .qp-form-eyebrow {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.12em;
          color: var(--orange-deep);
          text-transform: uppercase;
          margin: 0 0 10px;
        }

        .qp-form-title {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 26px;
          font-weight: 600;
          margin: 0 0 6px;
          color: var(--ink);
        }

        .qp-form-sub {
          color: var(--muted);
          font-size: 14px;
          margin: 0 0 30px;
        }

        .qp-success {
          display: flex;
          align-items: center;
          gap: 9px;
          background: rgba(92, 138, 106, 0.12);
          border: 1px solid rgba(92, 138, 106, 0.3);
          color: var(--green);
          padding: 11px 13px;
          border-radius: 9px;
          margin-bottom: 20px;
          font-size: 13.5px;
        }

        .qp-error {
          display: flex;
          align-items: center;
          gap: 9px;
          background: rgba(193, 85, 63, 0.09);
          border: 1px solid rgba(193, 85, 63, 0.28);
          color: var(--danger);
          padding: 11px 13px;
          border-radius: 9px;
          margin-bottom: 20px;
          font-size: 13.5px;
          animation: qp-shake 0.4s ease;
        }

        @keyframes qp-shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }

        .qp-field {
          margin-bottom: 16px;
        }

        .qp-field label {
          display: block;
          font-size: 13px;
          font-weight: 500;
          color: var(--text);
          margin-bottom: 7px;
        }

        .qp-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
          background: var(--panel-2);
          border: 1px solid var(--stroke);
          border-radius: 10px;
          transition: border-color 0.18s ease, box-shadow 0.18s ease;
        }

        .qp-input-wrap:focus-within {
          border-color: var(--orange);
          box-shadow: 0 0 0 3px var(--orange-soft);
        }

        .qp-prefix {
          padding: 0 4px 0 14px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 14px;
          color: var(--muted);
          border-right: 1px solid var(--stroke);
          margin-right: 10px;
          padding-right: 10px;
          white-space: nowrap;
        }

        .qp-input-wrap input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          padding: 13px 14px 13px 0;
          font-size: 15px;
          color: var(--text);
          font-family: 'Inter', sans-serif;
          min-width: 0;
        }

        .qp-input-wrap input::placeholder { color: #9AA3B8; }

        .qp-eye-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: var(--muted);
          padding: 0 14px;
          display: flex;
          align-items: center;
          transition: color 0.15s ease;
        }
        .qp-eye-btn:hover { color: var(--ink); }

        .qp-row-between {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin: 12px 0 20px;
          font-size: 13px;
        }

        .qp-submit {
          position: relative;
          width: 100%;
          padding: 14px;
          border: none;
          border-radius: 10px;
          background: linear-gradient(135deg, var(--orange), var(--orange-deep));
          color: #1B2740;
          font-family: 'Space Grotesk', sans-serif;
          font-weight: 600;
          font-size: 15px;
          cursor: pointer;
          transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
          box-shadow: 0 10px 24px rgba(231, 162, 83, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
        }

        .qp-submit:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 14px 28px rgba(231, 162, 83, 0.36); }
        .qp-submit:active:not(:disabled) { transform: translateY(0); }
        .qp-submit:disabled { opacity: 0.75; cursor: default; }

        .qp-spinner {
          width: 15px;
          height: 15px;
          border-radius: 50%;
          border: 2px solid rgba(27,39,64,0.3);
          border-top-color: #1B2740;
          animation: qp-spin 0.7s linear infinite;
        }

        @keyframes qp-spin { to { transform: rotate(360deg); } }

        .qp-foot-note {
          text-align: center;
          font-size: 12px;
          color: var(--muted);
          margin-top: 20px;
        }

        .qp-link {
          color: var(--orange-deep);
          text-decoration: none;
          font-weight: 500;
        }
        .qp-link:hover { text-decoration: underline; }

        @media (max-width: 860px) {
          .qp-shell { grid-template-columns: 1fr; }
          .qp-board { padding: 40px 28px 32px; }
          .qp-flap-board { display: none; }
          .qp-form-panel { padding: 40px 28px 48px; }
          .qp-form-panel::before { display: none; }
        }

        .qp-login :focus-visible {
          outline: 2px solid var(--green);
          outline-offset: 2px;
        }

        @media (prefers-reduced-motion: reduce) {
          .qp-login * { animation: none !important; transition: none !important; }
        }
      `}</style>

      <div className="qp-shell">
        {/* Vitrine gauche : tableau temps réel */}
        <div className="qp-board">
          <div className="qp-brand">
            <div className="qp-brand-mark">
              <img src={logo} alt="QueuePay" />
            </div>
            <div>
              <div className="qp-brand-name">QueuePay</div>
              <div className="qp-brand-tag">Back-office administrateur</div>
            </div>
          </div>

          <div className="qp-hero">
            <span className="qp-live-badge">
              <span className="qp-pulse-dot" />
              FILE EN DIRECT
            </span>
            <h1>Chaque ticket, chaque file, suivis en temps réel.</h1>
            <p>
              Validez les services, supervisez les guichets et pilotez les files d'attente
              de tout Madagascar depuis un seul tableau de bord.
            </p>

            <div className="qp-flap-board">
              {visibleFeed.map((t, i) => (
                <div className="qp-flap-row" key={`${feedIndex}-${i}`}>
                  <span className="qp-flap-code">{t.code}</span>
                  <span className="qp-flap-guichet">{t.guichet}</span>
                  <span
                    className="qp-flap-status"
                    style={{
                      background:
                        t.status === 'Appelé' ? 'rgba(231,162,83,0.2)' :
                        t.status === 'Payé' ? 'rgba(143,203,160,0.2)' :
                        'rgba(243,236,221,0.1)',
                      color:
                        t.status === 'Appelé' ? '#E7A253' :
                        t.status === 'Payé' ? '#8FCBA0' :
                        'rgba(243,236,221,0.65)',
                    }}
                  >
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="qp-board-foot">
            <div className="qp-stat"><b>99,5 %</b><span>Disponibilité</span></div>
            <div className="qp-stat"><b>&lt; 1 s</b><span>Latence file</span></div>
            <div className="qp-stat"><b>&lt; 200 ms</b><span>Réponse API</span></div>
          </div>
        </div>

        {/* Panneau droit : formulaire d'inscription */}
        <div className="qp-form-panel">
          <p className="qp-form-eyebrow">Créer un compte</p>
          <h2 className="qp-form-title">Inscription</h2>
          <p className="qp-form-sub">Créez votre compte administrateur pour commencer.</p>

          {success && (
            <div className="qp-success">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              Inscription réussie ! Redirection vers la connexion...
            </div>
          )}

          {error && (
            <div className="qp-error">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="qp-field">
              <label htmlFor="qp-firstname">Prénom</label>
              <div className="qp-input-wrap">
                <input
                  id="qp-firstname"
                  name="firstName"
                  type="text"
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="Jean"
                  required
                />
              </div>
            </div>

            <div className="qp-field">
              <label htmlFor="qp-lastname">Nom</label>
              <div className="qp-input-wrap">
                <input
                  id="qp-lastname"
                  name="lastName"
                  type="text"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Dupont"
                  required
                />
              </div>
            </div>

            <div className="qp-field">
              <label htmlFor="qp-phone">Numéro de téléphone</label>
              <div className="qp-input-wrap">
                <span className="qp-prefix">+261</span>
                <input
                  id="qp-phone"
                  name="phone"
                  type="text"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="34 12 345 67"
                  autoComplete="tel"
                  required
                />
              </div>
            </div>

            <div className="qp-field">
              <label htmlFor="qp-password">Mot de passe</label>
              <div className="qp-input-wrap">
                <input
                  id="qp-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="6 caractères minimum"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="qp-eye-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="qp-field">
              <label htmlFor="qp-confirm">Confirmer le mot de passe</label>
              <div className="qp-input-wrap">
                <input
                  id="qp-confirm"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirmez votre mot de passe"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <button type="submit" className="qp-submit" disabled={loading}>
              {loading ? (
                <>
                  <span className="qp-spinner" />
                  Inscription...
                </>
              ) : (
                'Créer mon compte'
              )}
            </button>
          </form>

          <p className="qp-foot-note">
            Déjà un compte ? <Link to="/login" className="qp-link">Se connecter</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;