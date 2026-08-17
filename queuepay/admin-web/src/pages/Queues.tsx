import React, { useState, useEffect, useMemo, useRef } from 'react';
import api from '../services/api';

interface Queue {
  id: string;
  name: string;
  capacity: number;
  priority: string;
  isActive: boolean;
  currentPosition: number;
  serviceId: string;
  service: {
    name: string;
  };
  tickets: any[];
  agentId?: string;
  agent?: {
    id: string;
    guichetNom: string;
    user: {
      firstName: string;
      lastName: string;
    };
  };
}

interface Agent {
  id: string;
  guichetNom: string;
  user: {
    firstName: string;
    lastName: string;
  };
}

const PRIORITY_THEME: Record<string, { grad: [string, string]; soft: string; ink: string; label: string; rank: number }> = {
  STANDARD: { grad: ['#2F8FE0', '#63B3F0'], soft: 'rgba(47,143,224,0.12)', ink: '#2274B8', label: 'Standard', rank: 2 },
  URGENT: { grad: ['#FF6A45', '#FF8F6B'], soft: 'rgba(255,106,69,0.12)', ink: '#E8552F', label: 'Urgent', rank: 1 },
  VIP: { grad: ['#7C5CFC', '#A48BFF'], soft: 'rgba(124,92,252,0.12)', ink: '#6A47F0', label: 'VIP', rank: 0 },
};

const priorityTheme = (p: string) => PRIORITY_THEME[p] || PRIORITY_THEME.STANDARD;

function useCountUp(target: number, duration = 650) {
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const from = prevRef.current;
    const to = target;
    if (from === to) return;
    let startTime: number | null = null;
    let raf: number;

    const step = (t: number) => {
      if (startTime === null) startTime = t;
      const progress = Math.min((t - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      } else {
        prevRef.current = to;
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
}

type ViewMode = 'list' | 'grid';
type SortMode = 'waiting' | 'name' | 'priority';

const Queues: React.FC = () => {
  const [queues, setQueues] = useState<Queue[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('Toutes');
  const [sortBy, setSortBy] = useState<SortMode>('waiting');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>(() => {
    try {
      return (localStorage.getItem('qp_queues_view') as ViewMode) || 'grid';
    } catch {
      return 'grid';
    }
  });
  const [formData, setFormData] = useState({
    serviceId: '',
    name: '',
    capacity: 50,
    priority: 'STANDARD',
    agentId: '',
  });

  useEffect(() => {
    fetchQueues();
    fetchServices();
    fetchAgents();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('qp_queues_view', view);
    } catch {
      /* stockage indisponible, on ignore silencieusement */
    }
  }, [view]);

  const fetchQueues = async () => {
    try {
      const response = await api.get('/queues');
      setQueues(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      const response = await api.get('/services/search');
      setServices(response.data);
    } catch (err: any) {
      console.error('Erreur chargement services', err);
    }
  };

  const fetchAgents = async () => {
    try {
      const response = await api.get('/agents');
      setAgents(response.data);
    } catch (err: any) {
      console.error('Erreur chargement agents', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: any = {
        serviceId: formData.serviceId,
        name: formData.name,
        capacity: formData.capacity,
        priority: formData.priority,
      };
      if (formData.agentId) {
        payload.agentId = formData.agentId;
      }
      await api.post('/queues', payload);
      setShowForm(false);
      setFormData({ serviceId: '', name: '', capacity: 50, priority: 'STANDARD', agentId: '' });
      fetchQueues();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur de création');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleQueue = async (id: string, isActive: boolean) => {
    setQueues((prev) => prev.map((q) => (q.id === id ? { ...q, isActive: !isActive } : q)));
    try {
      await api.patch(`/queues/${id}`, { isActive: !isActive });
    } catch (err: any) {
      setQueues((prev) => prev.map((q) => (q.id === id ? { ...q, isActive } : q)));
      setError(err.response?.data?.message || 'Erreur de mise à jour');
    }
  };

  // ✅ SUPPRIMER UNE FILE
  const deleteQueue = async (id: string, name: string) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer la file "${name}" ?`)) {
      return;
    }

    setDeletingId(id);
    try {
      await api.delete(`/admin/queues/${id}`);
      alert('File supprimée avec succès');
      fetchQueues();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur lors de la suppression');
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = useMemo(() => {
    const result = queues.filter((q) => {
      const matchesSearch =
        q.name?.toLowerCase().includes(search.toLowerCase()) ||
        q.service?.name?.toLowerCase().includes(search.toLowerCase());
      const matchesPriority = priorityFilter === 'Toutes' || q.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    });

    const sorted = [...result].sort((a, b) => {
      if (sortBy === 'name') {
        return (a.name || '').localeCompare(b.name || '');
      }
      if (sortBy === 'priority') {
        return priorityTheme(a.priority).rank - priorityTheme(b.priority).rank;
      }
      return (b.tickets?.length || 0) - (a.tickets?.length || 0);
    });

    return sorted;
  }, [queues, search, priorityFilter, sortBy]);

  const activeCount = queues.filter((q) => q.isActive).length;
  const totalWaiting = queues.reduce((sum, q) => sum + (q.tickets?.length || 0), 0);
  const totalCapacity = queues.reduce((sum, q) => sum + (q.capacity || 0), 0);

  const dispTotal = useCountUp(queues.length);
  const dispActive = useCountUp(activeCount);
  const dispWaiting = useCountUp(totalWaiting);
  const dispCapacity = useCountUp(totalCapacity);

  return (
    <div className="qp-queues">
      <style>{QUEUES_STYLES}</style>

      <div className="qp-q-head">
        <div>
          <span className="qp-pill">● {queues.length} file{queues.length !== 1 ? 's' : ''} configurée{queues.length !== 1 ? 's' : ''}</span>
          <h1 className="qp-title">Files d'attente</h1>
          <p className="qp-subtitle">Pilotez le flux de tickets, guichet par guichet.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="qp-add-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          Créer une file
        </button>
      </div>

      <div className="qp-mini-stats">
        <div className="qp-mini-stat">
          <span className="qp-mini-num">{dispTotal}</span>
          <span className="qp-mini-label">Files</span>
        </div>
        <div className="qp-mini-divider" />
        <div className="qp-mini-stat">
          <span className="qp-mini-num qp-mini-num-green">{dispActive}</span>
          <span className="qp-mini-label">Actives</span>
        </div>
        <div className="qp-mini-divider" />
        <div className="qp-mini-stat">
          <span className="qp-mini-num qp-mini-num-orange">{dispWaiting}</span>
          <span className="qp-mini-label">Tickets en attente</span>
        </div>
        <div className="qp-mini-divider" />
        <div className="qp-mini-stat">
          <span className="qp-mini-num">{dispCapacity}</span>
          <span className="qp-mini-label">Capacité cumulée</span>
        </div>
      </div>

      {error && (
        <div className="qp-error-banner">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
          {error}
        </div>
      )}

      <div className="qp-toolbar">
        <div className="qp-toolbar-top">
          <div className="qp-search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
            <input
              type="text"
              placeholder="Rechercher une file ou un service..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="qp-toolbar-right">
            <div className="qp-select-mini">
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortMode)}>
                <option value="waiting">Trier : plus attendues</option>
                <option value="priority">Trier : priorité</option>
                <option value="name">Trier : nom (A-Z)</option>
              </select>
              <svg className="qp-select-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
            </div>

            <div className="qp-view-toggle" role="group" aria-label="Mode d'affichage">
              <div className={`qp-view-thumb ${view === 'grid' ? 'qp-view-thumb-right' : ''}`} />
              <button
                type="button"
                className={`qp-view-btn ${view === 'list' ? 'qp-view-btn-active' : ''}`}
                onClick={() => setView('list')}
                aria-pressed={view === 'list'}
                title="Affichage en file"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <circle cx="4.5" cy="12" r="2.1" fill="currentColor" />
                  <line x1="8" y1="12" x2="12.2" y2="12" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.2 2.2" strokeLinecap="round" />
                  <circle cx="14.7" cy="12" r="2.1" fill="currentColor" />
                  <line x1="18.2" y1="12" x2="20.5" y2="12" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.2 2.2" strokeLinecap="round" />
                </svg>
                Liste
              </button>
              <button
                type="button"
                className={`qp-view-btn ${view === 'grid' ? 'qp-view-btn-active' : ''}`}
                onClick={() => setView('grid')}
                aria-pressed={view === 'grid'}
                title="Affichage en cartes"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <rect x="3.5" y="3.5" width="7.2" height="7.2" rx="1.8" fill="currentColor" />
                  <rect x="13.3" y="3.5" width="7.2" height="7.2" rx="1.8" fill="currentColor" opacity="0.55" />
                  <rect x="3.5" y="13.3" width="7.2" height="7.2" rx="1.8" fill="currentColor" opacity="0.55" />
                  <rect x="13.3" y="13.3" width="7.2" height="7.2" rx="1.8" fill="currentColor" />
                </svg>
                Cartes
              </button>
            </div>
          </div>
        </div>

        <div className="qp-chips">
          {['Toutes', 'STANDARD', 'URGENT', 'VIP'].map((p) => (
            <button
              key={p}
              className={`qp-chip ${priorityFilter === p ? 'qp-chip-active' : ''}`}
              onClick={() => setPriorityFilter(p)}
            >
              {p === 'Toutes' ? 'Toutes' : priorityTheme(p).label}
            </button>
          ))}
        </div>
      </div>

      {showForm && (
        <div className="qp-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="qp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="qp-modal-head">
              <div className="qp-modal-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>
              </div>
              <div>
                <h2 className="qp-modal-title">Nouvelle file d'attente</h2>
                <p className="qp-modal-sub">Rattachez la file à un service et à un agent responsable.</p>
              </div>
              <button className="qp-modal-close" onClick={() => setShowForm(false)} aria-label="Fermer">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="qp-form">
              <div className="qp-field">
                <label>Service</label>
                <div className="qp-select-wrap">
                  <select
                    value={formData.serviceId}
                    onChange={(e) => setFormData({ ...formData, serviceId: e.target.value })}
                    required
                  >
                    <option value="">Sélectionner un service</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <svg className="qp-select-caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                </div>
              </div>

              <div className="qp-field">
                <label>Nom de la file</label>
                <input
                  type="text"
                  placeholder="Ex. Guichet Nord"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="qp-field">
                <label>Agent responsable (optionnel)</label>
                <div className="qp-select-wrap">
                  <select
                    value={formData.agentId}
                    onChange={(e) => setFormData({ ...formData, agentId: e.target.value })}
                  >
                    <option value="">Aucun agent assigné</option>
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.user.firstName} {agent.user.lastName} - {agent.guichetNom}
                      </option>
                    ))}
                  </select>
                  <svg className="qp-select-caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                </div>
              </div>

              <div className="qp-field-row">
                <div className="qp-field">
                  <label>Capacité</label>
                  <input
                    type="number"
                    placeholder="50"
                    value={formData.capacity || ''}
                    onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                  />
                </div>
                <div className="qp-field">
                  <label>Priorité</label>
                  <div className="qp-select-wrap">
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    >
                      <option value="STANDARD">Standard</option>
                      <option value="URGENT">Urgent</option>
                      <option value="VIP">VIP</option>
                    </select>
                    <svg className="qp-select-caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                  </div>
                </div>
              </div>

              <div className="qp-priority-preview" style={{ background: priorityTheme(formData.priority).soft, color: priorityTheme(formData.priority).ink }}>
                <span className="qp-priority-dot" style={{ background: `linear-gradient(135deg, ${priorityTheme(formData.priority).grad[0]}, ${priorityTheme(formData.priority).grad[1]})` }} />
                File classée en priorité <strong>{priorityTheme(formData.priority).label}</strong>
              </div>

              <div className="qp-modal-actions">
                <button type="button" onClick={() => setShowForm(false)} className="qp-btn-cancel">
                  Annuler
                </button>
                <button type="submit" className="qp-btn-submit" disabled={submitting}>
                  {submitting ? <span className="qp-spinner" /> : (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
                  )}
                  {submitting ? 'Création...' : 'Créer la file'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className={view === 'grid' ? 'qp-grid' : 'qp-list-wrap'}>
          {Array.from({ length: view === 'grid' ? 6 : 5 }).map((_, i) =>
            view === 'grid' ? (
              <div className="qp-skeleton-card" key={i} style={{ animationDelay: `${i * 60}ms` }}>
                <div className="qp-sk qp-sk-line" style={{ width: '60%', height: '16px' }} />
                <div className="qp-sk qp-sk-line" style={{ width: '90%' }} />
                <div className="qp-sk qp-sk-ring" />
              </div>
            ) : (
              <div className="qp-skeleton-row" key={i} style={{ animationDelay: `${i * 60}ms` }}>
                <div className="qp-sk" style={{ width: '10px', height: '10px', borderRadius: '50%' }} />
                <div className="qp-sk qp-sk-line" style={{ width: '30%', height: '13px', margin: 0 }} />
                <div className="qp-sk qp-sk-line" style={{ width: '100%', height: '8px', margin: 0 }} />
                <div className="qp-sk qp-sk-line" style={{ width: '60px', height: '13px', margin: 0 }} />
              </div>
            )
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="qp-empty">
          <svg width="120" height="120" viewBox="0 0 200 200" fill="none">
            <circle cx="100" cy="100" r="86" fill="var(--panel-2)" />
            <circle cx="76" cy="100" r="9" fill="var(--panel)" stroke="var(--stroke-strong)" strokeWidth="2" />
            <circle cx="100" cy="100" r="9" fill="var(--panel)" stroke="var(--stroke-strong)" strokeWidth="2" />
            <circle cx="124" cy="100" r="9" fill="var(--orange)" />
            <path d="M60 130h80" stroke="var(--stroke-strong)" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 8" />
          </svg>
          <h3>Aucune file trouvée</h3>
          <p>Ajustez votre recherche ou créez votre première file d'attente.</p>
          <button onClick={() => setShowForm(true)} className="qp-empty-btn">+ Créer une file</button>
        </div>
      ) : view === 'grid' ? (
        <div className="qp-grid">
          {filtered.map((queue, i) => {
            const theme = priorityTheme(queue.priority);
            const waiting = queue.tickets?.length || 0;
            const capacity = queue.capacity || 1;
            const pct = Math.min(Math.round((waiting / capacity) * 100), 100);
            const nearlyFull = pct >= 85;

            return (
              <div className="qp-card" key={queue.id} style={{ animationDelay: `${Math.min(i, 10) * 55}ms` }}>
                <div className="qp-card-glow" style={{ background: `radial-gradient(circle, ${theme.grad[0]}22, transparent 70%)` }} />

                <div className="qp-card-top">
                  <span className="qp-priority-badge" style={{ background: theme.soft, color: theme.ink }}>
                    <span className="qp-priority-dot-sm" style={{ background: `linear-gradient(135deg, ${theme.grad[0]}, ${theme.grad[1]})` }} />
                    {theme.label}
                  </span>
                  <span className={`qp-status ${queue.isActive ? 'qp-status-on' : 'qp-status-off'}`}>
                    <span className="qp-status-dot" />
                    {queue.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <h3 className="qp-card-title">{queue.name || 'File sans nom'}</h3>
                <p className="qp-card-service">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="20" rx="1.5" /></svg>
                  {queue.service?.name || 'Service inconnu'}
                </p>

                {queue.agent && (
                  <p className="qp-card-service" style={{ marginTop: '-8px', fontSize: '12px', color: '#7C5CFC' }}>
                    👤 {queue.agent.user.firstName} {queue.agent.user.lastName} - {queue.agent.guichetNom}
                  </p>
                )}

                <div className="qp-capacity">
                  <div className="qp-capacity-head">
                    <span>{waiting} en attente</span>
                    <span className="qp-capacity-max">/ {capacity} places</span>
                  </div>
                  <div className="qp-capacity-track">
                    <div
                      className="qp-capacity-fill"
                      style={{
                        width: `${pct}%`,
                        background: nearlyFull ? 'linear-gradient(90deg, #FF6A45, #E8552F)' : `linear-gradient(90deg, ${theme.grad[0]}, ${theme.grad[1]})`,
                      }}
                    />
                  </div>
                  {nearlyFull && (
                    <span className="qp-nearly-full">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4M12 17h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L14.71 3.86a2 2 0 0 0-3.42 0z" /></svg>
                      Presque pleine
                    </span>
                  )}
                </div>

                <div className="qp-card-meta">
                  <span className="qp-meta-item">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                    Position {queue.currentPosition || 0}
                  </span>
                  <span className="qp-meta-item">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z" /></svg>
                    {waiting} ticket{waiting !== 1 ? 's' : ''}
                  </span>
                </div>

                <div className="qp-card-foot">
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <span className="qp-toggle-label">{queue.isActive ? 'Désactiver' : 'Activer'}</span>
                    <button
                      className={`qp-switch ${queue.isActive ? 'qp-switch-on' : ''}`}
                      onClick={() => toggleQueue(queue.id, queue.isActive)}
                      aria-label="Basculer le statut"
                    >
                      <span className="qp-switch-knob" />
                    </button>
                  </div>
                  {/* ✅ BOUTON SUPPRIMER */}
                  <button
                    className="qp-delete-btn"
                    onClick={() => deleteQueue(queue.id, queue.name)}
                    disabled={deletingId === queue.id}
                    aria-label="Supprimer la file"
                    title="Supprimer cette file"
                  >
                    {deletingId === queue.id ? (
                      <span className="qp-spinner-sm" />
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="qp-list-wrap">
          <div className="qp-list-head">
            <span>File</span>
            <span>Remplissage</span>
            <span className="qp-list-head-center">Position</span>
            <span className="qp-list-head-center">Tickets</span>
            <span className="qp-list-head-center">Statut</span>
            <span className="qp-list-head-center">Actions</span>
          </div>

          {filtered.map((queue, i) => {
            const theme = priorityTheme(queue.priority);
            const waiting = queue.tickets?.length || 0;
            const capacity = queue.capacity || 1;
            const pct = Math.min(Math.round((waiting / capacity) * 100), 100);
            const nearlyFull = pct >= 85;

            return (
              <div className="qp-list-row" key={queue.id} style={{ animationDelay: `${Math.min(i, 14) * 40}ms` }}>
                <span className="qp-list-perf" style={{ background: `linear-gradient(135deg, ${theme.grad[0]}, ${theme.grad[1]})` }} />

                <div className="qp-list-name-col">
                  <div className="qp-list-name-top">
                    <span className="qp-priority-badge qp-priority-badge-sm" style={{ background: theme.soft, color: theme.ink }}>
                      {theme.label}
                    </span>
                    <strong>{queue.name || 'File sans nom'}</strong>
                  </div>
                  <span className="qp-list-service">{queue.service?.name || 'Service inconnu'}</span>
                  {queue.agent && (
                    <span className="qp-list-service" style={{ color: '#7C5CFC' }}>
                      👤 {queue.agent.user.firstName} {queue.agent.user.lastName} - {queue.agent.guichetNom}
                    </span>
                  )}
                </div>

                <div className="qp-list-capacity-col">
                  <div className="qp-capacity-track qp-capacity-track-sm">
                    <div
                      className="qp-capacity-fill"
                      style={{
                        width: `${pct}%`,
                        background: nearlyFull ? 'linear-gradient(90deg, #FF6A45, #E8552F)' : `linear-gradient(90deg, ${theme.grad[0]}, ${theme.grad[1]})`,
                      }}
                    />
                  </div>
                  <span className="qp-list-capacity-text">
                    {waiting}/{capacity}
                    {nearlyFull && <span className="qp-nearly-full qp-nearly-full-inline">· presque pleine</span>}
                  </span>
                </div>

                <span className="qp-list-center-val">{queue.currentPosition || 0}</span>
                <span className="qp-list-center-val">{waiting}</span>

                <div className="qp-list-status-col">
                  <span className={`qp-status ${queue.isActive ? 'qp-status-on' : 'qp-status-off'}`}>
                    <span className="qp-status-dot" />
                    {queue.isActive ? 'Active' : 'Inactive'}
                  </span>
                  <button
                    className={`qp-switch ${queue.isActive ? 'qp-switch-on' : ''}`}
                    onClick={() => toggleQueue(queue.id, queue.isActive)}
                    aria-label="Basculer le statut"
                  >
                    <span className="qp-switch-knob" />
                  </button>
                  {/* ✅ BOUTON SUPPRIMER (vue liste) */}
                  <button
                    className="qp-delete-btn qp-delete-btn-sm"
                    onClick={() => deleteQueue(queue.id, queue.name)}
                    disabled={deletingId === queue.id}
                    aria-label="Supprimer la file"
                    title="Supprimer cette file"
                  >
                    {deletingId === queue.id ? (
                      <span className="qp-spinner-sm" />
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    )}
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

const QUEUES_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap');

  .qp-queues {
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
    --green: #2FAE72;
    --green-soft: rgba(47, 174, 114, 0.12);
    --danger: #E14B3D;
    --danger-soft: rgba(225, 75, 61, 0.09);

    font-family: 'Inter', sans-serif;
    color: var(--ink);
    width: 100%;
    padding: 40px clamp(20px, 4vw, 48px) 64px;
  }

  .qp-queues * { box-sizing: border-box; }

  .qp-q-head {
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
    background: #EFEAFE;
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
    font-variant-numeric: tabular-nums;
  }

  .qp-mini-num-green { color: var(--green); }
  .qp-mini-num-orange { color: var(--orange-deep); }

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

  .qp-toolbar-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
  }

  .qp-toolbar-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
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
    flex: 1;
    min-width: 220px;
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

  .qp-select-mini {
    position: relative;
    display: flex;
    align-items: center;
  }

  .qp-select-mini select {
    appearance: none;
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 12px;
    padding: 10px 32px 10px 14px;
    font-size: 13px;
    font-weight: 500;
    color: var(--ink);
    cursor: pointer;
    font-family: 'Inter', sans-serif;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .qp-select-mini select:focus {
    outline: none;
    border-color: var(--orange);
    box-shadow: 0 0 0 3px var(--orange-soft);
  }

  .qp-select-mini .qp-select-caret {
    position: absolute;
    right: 11px;
    color: var(--muted);
    pointer-events: none;
  }

  .qp-view-toggle {
    position: relative;
    display: flex;
    background: var(--panel-2);
    border: 1px solid var(--stroke);
    border-radius: 12px;
    padding: 3px;
  }

  .qp-view-thumb {
    position: absolute;
    top: 3px;
    left: 3px;
    width: calc(50% - 3px);
    height: calc(100% - 6px);
    background: var(--panel);
    border-radius: 9px;
    box-shadow: 0 3px 10px rgba(20,22,28,0.12);
    transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .qp-view-thumb-right {
    transform: translateX(100%);
  }

  .qp-view-btn {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 7px;
    border: none;
    background: transparent;
    color: var(--muted);
    font-size: 13px;
    font-weight: 600;
    padding: 9px 15px;
    border-radius: 9px;
    cursor: pointer;
    transition: color 0.2s ease;
  }

  .qp-view-btn-active { color: var(--ink); }
  .qp-view-btn:hover:not(.qp-view-btn-active) { color: var(--ink); }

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
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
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

  .qp-priority-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11.5px;
    font-weight: 700;
    padding: 5px 11px 5px 8px;
    border-radius: 999px;
  }

  .qp-priority-badge-sm {
    padding: 3px 9px;
    font-size: 10.5px;
  }

  .qp-priority-dot-sm {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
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

  .qp-card-service {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--muted);
    margin: 0 0 16px;
    position: relative;
  }

  .qp-capacity {
    margin-bottom: 16px;
    position: relative;
  }

  .qp-capacity-head {
    display: flex;
    justify-content: space-between;
    font-size: 12.5px;
    font-weight: 600;
    margin-bottom: 7px;
  }

  .qp-capacity-max {
    color: var(--muted);
    font-weight: 500;
  }

  .qp-capacity-track {
    height: 8px;
    background: var(--panel-2);
    border-radius: 999px;
    overflow: hidden;
  }

  .qp-capacity-track-sm { height: 6px; }

  .qp-capacity-fill {
    height: 100%;
    border-radius: 999px;
    transition: width 0.6s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .qp-nearly-full {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    font-weight: 700;
    color: var(--orange-deep);
    margin-top: 7px;
  }

  .qp-nearly-full-inline {
    margin-top: 0;
    margin-left: 2px;
    font-weight: 600;
  }

  .qp-card-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 18px;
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

  /* ✅ BOUTON SUPPRIMER */
  .qp-delete-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    background: var(--danger-soft);
    color: var(--danger);
    border: 1px solid rgba(225,75,61,0.2);
    border-radius: 50%;
    cursor: pointer;
    transition: all 0.15s ease;
    flex-shrink: 0;
  }

  .qp-delete-btn:hover:not(:disabled) {
    background: var(--danger);
    color: #fff;
    border-color: var(--danger);
    transform: scale(1.05);
  }

  .qp-delete-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }

  .qp-delete-btn-sm {
    width: 30px;
    height: 30px;
  }

  .qp-spinner-sm {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid rgba(225,75,61,0.2);
    border-top-color: var(--danger);
    animation: qp-spin 0.7s linear infinite;
  }

  .qp-list-wrap {
    display: flex;
    flex-direction: column;
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 8px 24px rgba(20,22,28,0.04);
  }

  .qp-list-head {
    display: grid;
    grid-template-columns: 10px 2fr 1.4fr 90px 90px 150px 110px;
    gap: 16px;
    align-items: center;
    padding: 13px 22px;
    background: var(--panel-2);
    font-size: 11.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
  }

  .qp-list-head-center { text-align: center; }

  .qp-list-row {
    display: grid;
    grid-template-columns: 10px 2fr 1.4fr 90px 90px 150px 110px;
    gap: 16px;
    align-items: center;
    padding: 16px 22px;
    border-top: 1px solid var(--stroke);
    opacity: 0;
    transform: translateX(-8px);
    animation: qp-row-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    transition: background 0.15s ease;
  }

  .qp-list-row:hover { background: var(--panel-2); }

  @keyframes qp-row-in {
    to { opacity: 1; transform: translateX(0); }
  }

  .qp-list-perf {
    width: 10px;
    height: 10px;
    border-radius: 50%;
  }

  .qp-list-name-col {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .qp-list-name-top {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .qp-list-name-top strong {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 14.5px;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .qp-list-service {
    font-size: 12px;
    color: var(--muted);
  }

  .qp-list-capacity-col {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .qp-list-capacity-text {
    font-size: 11.5px;
    color: var(--muted);
    font-weight: 600;
  }

  .qp-list-center-val {
    text-align: center;
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700;
    font-size: 15px;
  }

  .qp-list-status-col {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
  }

  .qp-skeleton-card {
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 22px;
    padding: 22px;
    opacity: 0;
    animation: qp-card-in 0.5s ease forwards;
  }

  .qp-skeleton-row {
    display: grid;
    grid-template-columns: 10px 1fr 2fr 60px;
    gap: 18px;
    align-items: center;
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 14px;
    padding: 16px 20px;
    margin-bottom: 10px;
    opacity: 0;
    animation: qp-card-in 0.5s ease forwards;
  }

  .qp-sk {
    background: linear-gradient(90deg, var(--panel-2) 25%, #EAE8E2 37%, var(--panel-2) 63%);
    background-size: 400% 100%;
    animation: qp-shimmer 1.4s ease infinite;
    border-radius: 8px;
  }

  .qp-sk-line { height: 12px; margin-bottom: 12px; }
  .qp-sk-ring { height: 8px; border-radius: 999px; margin-top: 20px; }

  @keyframes qp-shimmer {
    0% { background-position: 100% 0; }
    100% { background-position: -100% 0; }
  }

  @keyframes qp-spin { to { transform: rotate(360deg); } }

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
    max-width: 520px;
    max-height: 90vh;
    overflow-y: auto;
    padding: 28px;
    animation: qp-modal-in 0.28s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: 0 30px 70px rgba(20,22,28,0.3);
  }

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

  .qp-select-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }

  .qp-select-wrap select {
    width: 100%;
    padding: 11px 36px 11px 13px;
    border: 1px solid var(--stroke);
    border-radius: 10px;
    font-size: 14px;
    outline: none;
    background: var(--panel-2);
    color: var(--ink);
    font-family: 'Inter', sans-serif;
    appearance: none;
    cursor: pointer;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .qp-select-wrap select:focus {
    border-color: var(--orange);
    box-shadow: 0 0 0 3px var(--orange-soft);
    background: var(--panel);
  }

  .qp-select-caret {
    position: absolute;
    right: 13px;
    color: var(--muted);
    pointer-events: none;
  }

  .qp-priority-preview {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    padding: 10px 14px;
    border-radius: 12px;
  }

  .qp-priority-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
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

  @media (max-width: 780px) {
    .qp-list-head { display: none; }
    .qp-list-row {
      grid-template-columns: 1fr;
      gap: 10px;
      padding: 16px 18px;
    }
    .qp-list-perf { display: none; }
    .qp-list-status-col { justify-content: space-between; }
  }

  @media (max-width: 560px) {
    .qp-field-row { grid-template-columns: 1fr; }
    .qp-toolbar-right { width: 100%; justify-content: space-between; }
  }

  @media (prefers-reduced-motion: reduce) {
    .qp-queues * { animation: none !important; transition: none !important; }
  }
`;

export default Queues;