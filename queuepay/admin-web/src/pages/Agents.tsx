import React, { useState, useEffect, useMemo } from 'react';
import api from '../services/api';

interface Agent {
  id: string;
  guichetNom: string;
  guichetNumero: number;
  ticketsTraites: number;
  isActive: boolean;
  createdAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
  };
  queues: Array<{
    id: string;
    name: string;
    service: { name: string };
  }>;
}

const AVATAR_THEMES = [
  { grad: ['#FF6A45', '#FF8F6B'], soft: 'rgba(255,106,69,0.12)', ink: '#E8552F' },
  { grad: ['#7C5CFC', '#A48BFF'], soft: 'rgba(124,92,252,0.12)', ink: '#6A47F0' },
  { grad: ['#2FAE72', '#5FCB94'], soft: 'rgba(47,174,114,0.12)', ink: '#22935E' },
  { grad: ['#2F8FE0', '#63B3F0'], soft: 'rgba(47,143,224,0.12)', ink: '#2274B8' },
  { grad: ['#E0508F', '#F080B0'], soft: 'rgba(224,80,143,0.12)', ink: '#C13E76' },
];

const hashStr = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};

const themeFor = (name: string) => AVATAR_THEMES[hashStr(name || 'default') % AVATAR_THEMES.length];

const initials = (firstName: string, lastName: string) =>
  `${(firstName || '?').charAt(0)}${(lastName || '').charAt(0)}`.toUpperCase();

const Agents: React.FC = () => {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Tous' | 'Actifs' | 'Inactifs'>('Tous');
  const [tempPasswordFor, setTempPasswordFor] = useState<{ agent: Agent; password: string } | null>(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    password: '',
    guichetNom: '',
    guichetNumero: 1,
  });

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      const response = await api.get('/agents');
      setAgents(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur de chargement des agents');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/agents', formData);
      setShowForm(false);
      setNotice(`Agent ${formData.firstName} ${formData.lastName} créé. Communiquez-lui son mot de passe temporaire en privé.`);
      setFormData({ firstName: '', lastName: '', phone: '', password: '', guichetNom: '', guichetNumero: 1 });
      fetchAgents();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur de création de l\'agent');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAgent = async (id: string, isActive: boolean) => {
    setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, isActive: !isActive } : a)));
    try {
      await api.patch(`/agents/${id}`, { isActive: !isActive });
    } catch (err: any) {
      setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, isActive } : a)));
      setError(err.response?.data?.message || 'Erreur de mise à jour du statut');
    }
  };

  const resetPassword = async (agent: Agent) => {
    // TODO: endpoint backend POST /agents/:id/reset-password à créer.
    // Pour l'instant on prévient plutôt que d'appeler une route qui n'existe pas.
    setError("La réinitialisation de mot de passe n'est pas encore branchée côté serveur — dis-le-moi si tu veux qu'on l'ajoute.");
  };

  const filtered = useMemo(() => {
    return agents.filter((a) => {
      const matchesSearch =
        `${a.user.firstName} ${a.user.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
        a.user.phone.toLowerCase().includes(search.toLowerCase()) ||
        (a.guichetNom || '').toLowerCase().includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === 'Tous' ||
        (statusFilter === 'Actifs' && a.isActive) ||
        (statusFilter === 'Inactifs' && !a.isActive);
      return matchesSearch && matchesStatus;
    });
  }, [agents, search, statusFilter]);

  const activeCount = agents.filter((a) => a.isActive).length;

  return (
    <div className="qp-agents">
      <style>{AGENTS_STYLES}</style>

      {/* En-tête */}
      <div className="qp-ag-head">
        <div>
          <span className="qp-pill">● {agents.length} agent{agents.length !== 1 ? 's' : ''} enregistré{agents.length !== 1 ? 's' : ''}</span>
          <h1 className="qp-title">Agents</h1>
          <p className="qp-subtitle">Gérez les guichetiers qui traitent vos files d'attente.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="qp-add-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          Ajouter un agent
        </button>
      </div>

      {/* Mini stats */}
      <div className="qp-mini-stats">
        <div className="qp-mini-stat">
          <span className="qp-mini-num">{agents.length}</span>
          <span className="qp-mini-label">Total</span>
        </div>
        <div className="qp-mini-divider" />
        <div className="qp-mini-stat">
          <span className="qp-mini-num qp-mini-num-green">{activeCount}</span>
          <span className="qp-mini-label">Actifs</span>
        </div>
        <div className="qp-mini-divider" />
        <div className="qp-mini-stat">
          <span className="qp-mini-num qp-mini-num-muted">{agents.length - activeCount}</span>
          <span className="qp-mini-label">Inactifs</span>
        </div>
      </div>

      {notice && (
        <div className="qp-notice-banner">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
          {notice}
          <button className="qp-notice-close" onClick={() => setNotice('')} aria-label="Fermer">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
      )}

      {error && (
        <div className="qp-error-banner">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
          {error}
        </div>
      )}

      {/* Barre de recherche + filtres */}
      <div className="qp-toolbar">
        <div className="qp-search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          <input
            type="text"
            placeholder="Rechercher un agent, un téléphone, un guichet..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="qp-chips">
          {(['Tous', 'Actifs', 'Inactifs'] as const).map((s) => (
            <button
              key={s}
              className={`qp-chip ${statusFilter === s ? 'qp-chip-active' : ''}`}
              onClick={() => setStatusFilter(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Formulaire d'ajout */}
      {showForm && (
        <div className="qp-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="qp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="qp-modal-head">
              <div className="qp-modal-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
              </div>
              <div>
                <h2 className="qp-modal-title">Nouvel agent</h2>
                <p className="qp-modal-sub">Créez un compte guichetier avec un accès dédié.</p>
              </div>
              <button className="qp-modal-close" onClick={() => setShowForm(false)} aria-label="Fermer">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="qp-form">
              <div className="qp-field-row">
                <div className="qp-field">
                  <label>Prénom</label>
                  <input
                    type="text"
                    placeholder="Ex. Hery"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    required
                  />
                </div>
                <div className="qp-field">
                  <label>Nom</label>
                  <input
                    type="text"
                    placeholder="Ex. Rakoto"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="qp-field">
                <label>Téléphone</label>
                <input
                  type="text"
                  placeholder="034 12 345 67"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>

              <div className="qp-field">
                <label>Mot de passe temporaire</label>
                <input
                  type="text"
                  placeholder="L'agent devra le changer à sa première connexion"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>

              <div className="qp-field-row">
                <div className="qp-field">
                  <label>Nom du guichet</label>
                  <input
                    type="text"
                    placeholder="Ex. Guichet Nord"
                    value={formData.guichetNom}
                    onChange={(e) => setFormData({ ...formData, guichetNom: e.target.value })}
                    required
                  />
                </div>
                <div className="qp-field">
                  <label>Numéro du guichet</label>
                  <input
                    type="number"
                    placeholder="3"
                    min={1}
                    value={formData.guichetNumero || ''}
                    onChange={(e) => setFormData({ ...formData, guichetNumero: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div className="qp-modal-actions">
                <button type="button" onClick={() => setShowForm(false)} className="qp-btn-cancel">
                  Annuler
                </button>
                <button type="submit" className="qp-btn-submit" disabled={submitting}>
                  {submitting ? <span className="qp-spinner" /> : (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
                  )}
                  {submitting ? 'Création...' : 'Créer l\'agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mot de passe temporaire après réinitialisation */}
      {tempPasswordFor && (
        <div className="qp-modal-overlay" onClick={() => setTempPasswordFor(null)}>
          <div className="qp-modal qp-modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="qp-modal-head">
              <div className="qp-modal-icon qp-modal-icon-green">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
              </div>
              <div>
                <h2 className="qp-modal-title">Mot de passe réinitialisé</h2>
                <p className="qp-modal-sub">{tempPasswordFor.agent.user.firstName} {tempPasswordFor.agent.user.lastName}</p>
              </div>
              <button className="qp-modal-close" onClick={() => setTempPasswordFor(null)} aria-label="Fermer">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="qp-temp-pass">{tempPasswordFor.password}</div>
            <p className="qp-temp-pass-note">Transmettez ce mot de passe à l'agent en privé. Il ne sera plus affiché après fermeture de cette fenêtre.</p>
            <button className="qp-btn-submit qp-btn-full" onClick={() => setTempPasswordFor(null)}>
              J'ai noté le mot de passe
            </button>
          </div>
        </div>
      )}

      {/* Grille d'agents */}
      {loading ? (
        <div className="qp-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div className="qp-skeleton-card" key={i} style={{ animationDelay: `${i * 60}ms` }}>
              <div className="qp-sk qp-sk-avatar" />
              <div className="qp-sk qp-sk-line" style={{ width: '70%' }} />
              <div className="qp-sk qp-sk-line" style={{ width: '50%' }} />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="qp-empty">
          <svg width="120" height="120" viewBox="0 0 200 200" fill="none">
            <circle cx="100" cy="100" r="86" fill="var(--panel-2)" />
            <circle cx="100" cy="82" r="24" fill="var(--panel)" stroke="var(--stroke-strong)" strokeWidth="2" />
            <path d="M60 148c0-22 18-38 40-38s40 16 40 38" fill="var(--panel)" stroke="var(--stroke-strong)" strokeWidth="2" />
          </svg>
          <h3>Aucun agent trouvé</h3>
          <p>Ajustez votre recherche ou créez votre premier compte agent.</p>
          <button onClick={() => setShowForm(true)} className="qp-empty-btn">+ Ajouter un agent</button>
        </div>
      ) : (
        <div className="qp-grid">
          {filtered.map((agent, i) => {
            const theme = themeFor(`${agent.user.firstName}${agent.user.lastName}`);
            return (
              <div className="qp-card" key={agent.id} style={{ animationDelay: `${Math.min(i, 10) * 55}ms` }}>
                <div className="qp-card-glow" style={{ background: `radial-gradient(circle, ${theme.grad[0]}22, transparent 70%)` }} />

                <div className="qp-card-top">
                  <div className="qp-avatar" style={{ background: `linear-gradient(135deg, ${theme.grad[0]}, ${theme.grad[1]})` }}>
                    {initials(agent.user.firstName, agent.user.lastName)}
                  </div>
                  <span className={`qp-status ${agent.isActive ? 'qp-status-on' : 'qp-status-off'}`}>
                    <span className="qp-status-dot" />
                    {agent.isActive ? 'Actif' : 'Inactif'}
                  </span>
                </div>

                <h3 className="qp-card-title">{agent.user.firstName} {agent.user.lastName}</h3>
                <p className="qp-card-phone">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                  {agent.user.phone}
                </p>

                <div className="qp-card-meta">
                  <span className="qp-meta-item">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                    {agent.guichetNom} — Guichet n°{agent.guichetNumero}
                  </span>
                  {agent.queues && agent.queues.length > 0 && (
                    <span className="qp-meta-item">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /></svg>
                      {agent.queues.length} file{agent.queues.length !== 1 ? 's' : ''} assignée{agent.queues.length !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                <div className="qp-card-actions">
                  <button className="qp-reset-btn" onClick={() => resetPassword(agent)}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg>
                    Réinitialiser le mot de passe
                  </button>
                </div>

                <div className="qp-card-foot">
                  <span className="qp-toggle-label">{agent.isActive ? 'Désactiver cet agent' : 'Activer cet agent'}</span>
                  <button
                    className={`qp-switch ${agent.isActive ? 'qp-switch-on' : ''}`}
                    onClick={() => toggleAgent(agent.id, agent.isActive)}
                    aria-label="Basculer le statut"
                  >
                    <span className="qp-switch-knob" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const AGENTS_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap');

  .qp-agents {
    --paper: #FAFAF7;
    --panel: #FFFFFF;
    --panel-2: #F3F2EE;
    --ink: #14161C;
    --muted: #6C6F7A;
    --stroke: rgba(20, 22, 28, 0.08);
    --stroke-strong: rgba(20, 22, 28, 0.16);
    --orange: #FF6A45;
    --orange-deep: #E8552F;
    --orange-soft: rgba(255, 106, 69, 0.12);
    --lav: #7C5CFC;
    --lav-soft: #EFEAFE;
    --green: #2FAE72;
    --green-soft: rgba(47, 174, 114, 0.12);
    --danger: #E14B3D;
    --danger-soft: rgba(225, 75, 61, 0.09);

    font-family: 'Inter', sans-serif;
    color: var(--ink);
    width: 100%;
    padding: 40px clamp(20px, 4vw, 48px) 64px;
  }

  .qp-agents * { box-sizing: border-box; }

  .qp-ag-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 22px;
  }

  .qp-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--lav);
    background: var(--lav-soft);
    padding: 6px 13px;
    border-radius: 999px;
    margin-bottom: 12px;
  }

  .qp-title {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 800;
    font-size: 34px;
    letter-spacing: -0.02em;
    margin: 0 0 6px;
  }

  .qp-subtitle {
    font-size: 14.5px;
    color: var(--muted);
    margin: 0;
  }

  .qp-add-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: var(--ink);
    color: #fff;
    border: none;
    padding: 13px 20px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
    box-shadow: 0 10px 24px rgba(20,22,28,0.16);
  }

  .qp-add-btn:hover {
    background: var(--orange);
    transform: translateY(-2px);
    box-shadow: 0 14px 30px rgba(255,106,69,0.3);
  }

  .qp-mini-stats {
    display: flex;
    align-items: center;
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 18px;
    padding: 16px 26px;
    box-shadow: 0 8px 24px rgba(20,22,28,0.04);
    margin-bottom: 22px;
    gap: 26px;
    flex-wrap: wrap;
  }

  .qp-mini-stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .qp-mini-num {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 22px;
    font-weight: 800;
  }

  .qp-mini-num-green { color: var(--green); }
  .qp-mini-num-muted { color: var(--muted); }

  .qp-mini-label {
    font-size: 11.5px;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .qp-mini-divider {
    width: 1px;
    height: 30px;
    background: var(--stroke);
  }

  .qp-notice-banner {
    display: flex;
    align-items: center;
    gap: 9px;
    background: var(--green-soft);
    color: var(--green);
    border: 1px solid rgba(47,174,114,0.25);
    padding: 12px 14px 12px 16px;
    border-radius: 12px;
    margin-bottom: 18px;
    font-size: 13.5px;
  }

  .qp-notice-close {
    margin-left: auto;
    background: none;
    border: none;
    color: var(--green);
    cursor: pointer;
    display: flex;
    padding: 4px;
    flex-shrink: 0;
    opacity: 0.7;
  }
  .qp-notice-close:hover { opacity: 1; }

  .qp-error-banner {
    display: flex;
    align-items: center;
    gap: 9px;
    background: var(--danger-soft);
    color: var(--danger);
    border: 1px solid rgba(225,75,61,0.25);
    padding: 12px 16px;
    border-radius: 12px;
    margin-bottom: 18px;
    font-size: 13.5px;
  }

  .qp-toolbar {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin-bottom: 26px;
  }

  .qp-search {
    display: flex;
    align-items: center;
    gap: 10px;
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 14px;
    padding: 12px 16px;
    max-width: 440px;
    color: var(--muted);
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .qp-search:focus-within {
    border-color: var(--orange);
    box-shadow: 0 0 0 3px var(--orange-soft);
  }

  .qp-search input {
    border: none;
    outline: none;
    background: transparent;
    font-size: 14px;
    flex: 1;
    color: var(--ink);
    font-family: 'Inter', sans-serif;
  }

  .qp-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .qp-chip {
    border: 1px solid var(--stroke);
    background: var(--panel);
    color: var(--muted);
    font-size: 13px;
    font-weight: 500;
    padding: 8px 15px;
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .qp-chip:hover { border-color: var(--stroke-strong); color: var(--ink); }

  .qp-chip-active {
    background: var(--ink);
    color: #fff;
    border-color: var(--ink);
  }

  .qp-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 18px;
  }

  .qp-card {
    position: relative;
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 22px;
    padding: 22px;
    overflow: hidden;
    opacity: 0;
    transform: translateY(14px) scale(0.98);
    animation: qp-card-in 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
    box-shadow: 0 8px 24px rgba(20,22,28,0.04);
  }

  @keyframes qp-card-in {
    to { opacity: 1; transform: translateY(0) scale(1); }
  }

  .qp-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 20px 40px rgba(20,22,28,0.1);
    border-color: var(--stroke-strong);
  }

  .qp-card-glow {
    position: absolute;
    top: -60px;
    right: -60px;
    width: 180px;
    height: 180px;
    border-radius: 50%;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  .qp-card:hover .qp-card-glow { opacity: 1; }

  .qp-card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
    position: relative;
  }

  .qp-avatar {
    width: 44px;
    height: 44px;
    border-radius: 13px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700;
    font-size: 15px;
    box-shadow: 0 8px 18px rgba(20,22,28,0.14);
    transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .qp-card:hover .qp-avatar {
    transform: rotate(-6deg) scale(1.06);
  }

  .qp-status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11.5px;
    font-weight: 700;
    padding: 5px 11px;
    border-radius: 999px;
    letter-spacing: 0.02em;
  }

  .qp-status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  .qp-status-on {
    background: var(--green-soft);
    color: var(--green);
  }
  .qp-status-on .qp-status-dot {
    background: var(--green);
    box-shadow: 0 0 0 0 rgba(47,174,114,0.5);
    animation: qp-pulse 1.8s infinite;
  }

  .qp-status-off {
    background: var(--panel-2);
    color: var(--muted);
  }
  .qp-status-off .qp-status-dot { background: var(--muted); }

  @keyframes qp-pulse {
    0% { box-shadow: 0 0 0 0 rgba(47,174,114,0.5); }
    70% { box-shadow: 0 0 0 6px rgba(47,174,114,0); }
    100% { box-shadow: 0 0 0 0 rgba(47,174,114,0); }
  }

  .qp-card-title {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 17.5px;
    font-weight: 700;
    margin: 0 0 6px;
    position: relative;
  }

  .qp-card-phone {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--muted);
    margin: 0 0 14px;
    position: relative;
  }

  .qp-card-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
    position: relative;
  }

  .qp-meta-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: var(--muted);
    background: var(--panel-2);
    padding: 5px 10px;
    border-radius: 8px;
  }

  .qp-card-actions {
    margin-bottom: 16px;
    position: relative;
  }

  .qp-reset-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: none;
    border: 1px dashed var(--stroke-strong);
    color: var(--muted);
    font-size: 12px;
    font-weight: 600;
    padding: 7px 12px;
    border-radius: 10px;
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease;
  }

  .qp-reset-btn:hover {
    border-color: var(--orange);
    color: var(--orange-deep);
  }

  .qp-card-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding-top: 14px;
    border-top: 1px solid var(--stroke);
    position: relative;
  }

  .qp-toggle-label {
    font-size: 12.5px;
    color: var(--muted);
  }

  .qp-switch {
    width: 42px;
    height: 24px;
    border-radius: 999px;
    background: var(--panel-2);
    border: 1px solid var(--stroke);
    position: relative;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.2s ease;
  }

  .qp-switch-on {
    background: var(--green);
    border-color: var(--green);
  }

  .qp-switch-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .qp-switch-on .qp-switch-knob {
    transform: translateX(18px);
  }

  .qp-skeleton-card {
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 22px;
    padding: 22px;
    opacity: 0;
    animation: qp-card-in 0.5s ease forwards;
  }

  .qp-sk {
    background: linear-gradient(90deg, var(--panel-2) 25%, #EAE8E2 37%, var(--panel-2) 63%);
    background-size: 400% 100%;
    animation: qp-shimmer 1.4s ease infinite;
    border-radius: 8px;
  }

  .qp-sk-avatar { width: 44px; height: 44px; border-radius: 13px; margin-bottom: 18px; }
  .qp-sk-line { height: 12px; margin-bottom: 10px; }

  @keyframes qp-shimmer {
    0% { background-position: 100% 0; }
    100% { background-position: -100% 0; }
  }

  .qp-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 60px 20px;
    color: var(--muted);
  }

  .qp-empty h3 {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 19px;
    color: var(--ink);
    margin: 18px 0 6px;
  }

  .qp-empty p {
    font-size: 14px;
    margin: 0 0 20px;
  }

  .qp-empty-btn {
    background: var(--orange);
    color: #fff;
    border: none;
    padding: 11px 22px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.15s ease;
  }

  .qp-empty-btn:hover { transform: translateY(-2px); }

  .qp-modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(20, 22, 28, 0.45);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 20px;
    animation: qp-fade-in 0.2s ease;
  }

  @keyframes qp-fade-in { from { opacity: 0; } to { opacity: 1; } }

  .qp-modal {
    background: var(--panel);
    border-radius: 24px;
    width: 100%;
    max-width: 480px;
    max-height: 90vh;
    overflow-y: auto;
    padding: 28px;
    animation: qp-modal-in 0.28s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: 0 30px 70px rgba(20,22,28,0.3);
  }

  .qp-modal-sm { max-width: 400px; }

  @keyframes qp-modal-in {
    from { opacity: 0; transform: translateY(16px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }

  .qp-modal-head {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    margin-bottom: 22px;
  }

  .qp-modal-icon {
    width: 44px;
    height: 44px;
    border-radius: 13px;
    background: linear-gradient(135deg, var(--lav), #A48BFF);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .qp-modal-icon-green {
    background: linear-gradient(135deg, var(--green), #5FCB94);
  }

  .qp-modal-title {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 19px;
    font-weight: 700;
    margin: 0 0 3px;
  }

  .qp-modal-sub {
    font-size: 13px;
    color: var(--muted);
    margin: 0;
  }

  .qp-modal-close {
    margin-left: auto;
    background: var(--panel-2);
    border: none;
    width: 30px;
    height: 30px;
    border-radius: 9px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--muted);
    flex-shrink: 0;
  }

  .qp-modal-close:hover { color: var(--ink); }

  .qp-form {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .qp-field-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }

  .qp-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .qp-field label {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink);
  }

  .qp-field-optional {
    font-weight: 400;
    color: var(--muted);
  }

  .qp-field input {
    padding: 11px 13px;
    border: 1px solid var(--stroke);
    border-radius: 10px;
    font-size: 14px;
    outline: none;
    background: var(--panel-2);
    color: var(--ink);
    font-family: 'Inter', sans-serif;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .qp-field input:focus {
    border-color: var(--orange);
    box-shadow: 0 0 0 3px var(--orange-soft);
    background: var(--panel);
  }

  .qp-modal-actions {
    display: flex;
    gap: 10px;
    margin-top: 6px;
  }

  .qp-btn-cancel {
    flex: 1;
    padding: 12px;
    background: var(--panel-2);
    color: var(--ink);
    border: none;
    border-radius: 999px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    transition: background 0.15s ease;
  }

  .qp-btn-cancel:hover { background: var(--stroke-strong); }

  .qp-btn-submit {
    flex: 1.4;
    padding: 12px;
    background: var(--ink);
    color: #fff;
    border: none;
    border-radius: 999px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: background 0.15s ease, transform 0.15s ease;
  }

  .qp-btn-full { width: 100%; }

  .qp-btn-submit:hover:not(:disabled) { background: var(--lav); transform: translateY(-1px); }
  .qp-btn-submit:disabled { opacity: 0.7; cursor: default; }

  .qp-spinner {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid rgba(255,255,255,0.35);
    border-top-color: #fff;
    animation: qp-spin 0.7s linear infinite;
  }

  @keyframes qp-spin { to { transform: rotate(360deg); } }

  .qp-temp-pass {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 24px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-align: center;
    background: var(--panel-2);
    border: 1px dashed var(--stroke-strong);
    border-radius: 14px;
    padding: 18px;
    margin-bottom: 12px;
    color: var(--ink);
  }

  .qp-temp-pass-note {
    font-size: 12.5px;
    color: var(--muted);
    text-align: center;
    margin: 0 0 20px;
  }

  @media (max-width: 560px) {
    .qp-field-row { grid-template-columns: 1fr; }
  }

  @media (prefers-reduced-motion: reduce) {
    .qp-agents * { animation: none !important; transition: none !important; }
  }
`;

export default Agents;