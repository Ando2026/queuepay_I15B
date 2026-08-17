import React, { useState, useEffect } from 'react';
import api from '../services/api';
import queuePayIcon from '../assets/queuepay-icon.png';
import queuePayLockup from '../assets/queuepay-lockup.png';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

interface DashboardStats {
  tickets: {
    today: number;
    week: number;
    month: number;
  };
  revenues: {
    total: number;
    today: number;
    week: number;
    month: number;
    last7Days: { date: string; amount: number }[];
  };
  attendanceRate: number;
  averageWaitTime: number;
  alerts: Array<{
    type: string;
    message: string;
    severity: string;
  }>;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await api.get('/admin/dashboard');
      setStats(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="qp-dash">
        <style>{DASH_STYLES}</style>
        <div className="qp-state">
          <span className="qp-spinner-lg" />
          <p>Chargement du tableau de bord...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="qp-dash">
        <style>{DASH_STYLES}</style>
        <div className="qp-state qp-state-error">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="qp-dash">
      <style>{DASH_STYLES}</style>

      {/* ---------- Bandeau de marque ---------- */}
      <div className="qp-brand-band">
        <img className="qp-brand-watermark" src={queuePayIcon} alt="" aria-hidden="true" />
        <div className="qp-brand-band-inner">
          <div className="qp-brand-badge">
            <img className="qp-brand-lockup" src={queuePayLockup} alt="QueuePay" />
          </div>
          <span className="qp-brand-divider" />
          <span className="qp-brand-claim">Back-office administrateur</span>
        </div>
      </div>

      <div className="qp-dash-head">
        <div>
          <span className="qp-pill qp-pill-lav">● Plateforme n°1 de gestion de files</span>
          <h1 className="qp-title">Tableau de bord</h1>
          <p className="qp-subtitle">Suivez vos tickets, vos revenus et vos guichets, en un coup d'œil.</p>
        </div>
        <span className="qp-live-badge">
          <span className="qp-pulse-dot" />
          Données en direct
        </span>
      </div>

      {/* Stats principales */}
      <div className="qp-cards">
        <div className="qp-card">
          <div className="qp-card-head">
            <span className="qp-card-icon qp-ic-orange">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
            </span>
            <span className="qp-card-tag">Jour</span>
          </div>
          <p className="qp-card-number">{stats?.tickets.today ?? 0}</p>
          <span className="qp-card-label">Tickets vendus aujourd'hui</span>
        </div>

        <div className="qp-card">
          <div className="qp-card-head">
            <span className="qp-card-icon qp-ic-ink">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18" /><path d="M18.7 8 12 14.7 8.3 11 3 16.3" /></svg>
            </span>
            <span className="qp-card-tag">Semaine</span>
          </div>
          <p className="qp-card-number">{stats?.tickets.week ?? 0}</p>
          <span className="qp-card-label">Tickets vendus cette semaine</span>
        </div>

        <div className="qp-card">
          <div className="qp-card-head">
            <span className="qp-card-icon qp-ic-lav">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V10" /><path d="M18 20V4" /><path d="M6 20v-4" /></svg>
            </span>
            <span className="qp-card-tag">Mois</span>
          </div>
          <p className="qp-card-number">{stats?.tickets.month ?? 0}</p>
          <span className="qp-card-label">Tickets vendus ce mois</span>
        </div>

        <div className="qp-card qp-card-highlight">
          <div className="qp-card-head">
            <span className="qp-card-icon qp-ic-on-dark">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M9 12h6M12 9v6" /></svg>
            </span>
            <span className="qp-card-tag">Revenus</span>
          </div>
          <p className="qp-card-number">
            {stats?.revenues?.total && stats.revenues.total > 0
              ? stats.revenues.total.toLocaleString('fr-FR')
              : '0'}{' '}
            {stats?.revenues?.total && stats.revenues.total > 0 && <span className="qp-unit">Ar</span>}
          </p>
          <span className="qp-card-label">Total encaissé</span>
        </div>
      </div>

      {/* ---------- Recettes : graphique 7 jours ---------- */}
      <div className="qp-revenue-section">
        <div className="qp-revenue-head">
          <div>
            <h3 className="qp-revenue-title">Recettes encaissées</h3>
            <p className="qp-revenue-sub">Sur les 7 derniers jours</p>
          </div>
          <div className="qp-revenue-today">
            <span className="qp-revenue-today-label">Aujourd'hui</span>
            <span className="qp-revenue-today-value">
              {stats?.revenues?.today && stats.revenues.today > 0
                ? stats.revenues.today.toLocaleString('fr-FR')
                : '0'}{' '}
              <span className="qp-unit-small">Ar</span>
            </span>
          </div>
        </div>

        <div className="qp-revenue-mini-row">
          <div className="qp-revenue-mini">
            <span className="qp-revenue-mini-label">Cette semaine</span>
            <span className="qp-revenue-mini-value">
              {stats?.revenues?.week && stats.revenues.week > 0
                ? stats.revenues.week.toLocaleString('fr-FR')
                : '0'} Ar
            </span>
          </div>
          <div className="qp-revenue-mini">
            <span className="qp-revenue-mini-label">Ce mois</span>
            <span className="qp-revenue-mini-value">
              {stats?.revenues?.month && stats.revenues.month > 0
                ? stats.revenues.month.toLocaleString('fr-FR')
                : '0'} Ar
            </span>
          </div>
        </div>

        <div className="qp-chart-wrap">
          <Bar
            data={{
              labels: (stats?.revenues?.last7Days ?? []).map((d) =>
                new Date(d.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })
              ),
              datasets: [
                {
                  label: 'Recettes (Ar)',
                  data: (stats?.revenues?.last7Days ?? []).map((d) => d.amount || 0),
                  backgroundColor: '#FF6A45',
                  borderRadius: 6,
                  maxBarThickness: 34,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { grid: { display: false }, ticks: { color: '#6C6F7A', font: { size: 12 } } },
                y: {
                  grid: { color: 'rgba(20,22,28,0.06)' },
                  ticks: {
                    color: '#6C6F7A',
                    font: { size: 12 },
                    callback: (v) => `${Number(v).toLocaleString('fr-FR')} Ar`,
                  },
                },
              },
            }}
          />
        </div>
      </div>

      {/* Stats secondaires : façon "badge flottant" */}
      <div className="qp-secondary">
        <div className="qp-sec-card">
          <div className="qp-sec-ring" style={{ '--pct': `${Math.min(stats?.attendanceRate ?? 0, 100)}%` } as React.CSSProperties}>
            <span>{stats?.attendanceRate ?? 0}%</span>
          </div>
          <div>
            <span className="qp-sec-label">Taux de présence</span>
            <span className="qp-sec-sub">Guichets contre tickets émis</span>
          </div>
        </div>
        <div className="qp-sec-card">
          <div className="qp-sec-badge">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
          </div>
          <div>
            <span className="qp-sec-label">{stats?.averageWaitTime ?? 0} min</span>
            <span className="qp-sec-sub">Temps d'attente moyen</span>
          </div>
        </div>
      </div>

      {/* Alertes */}
      {stats?.alerts && stats.alerts.length > 0 && (
        <div className="qp-alerts">
          <h3 className="qp-alerts-title">Alertes</h3>
          {stats.alerts.map((alert, index) => (
            <div key={index} className={`qp-alert qp-alert-${alert.severity === 'warning' ? 'warning' : 'danger'}`}>
              <span className="qp-alert-icon">
                {alert.severity === 'warning' ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
                )}
              </span>
              <span>{alert.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const DASH_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700;800&family=Inter:wght@400;500;600;700;800&display=swap');

  .qp-dash {
    --paper: #FAFAF7;
    --panel: #FFFFFF;
    --panel-2: #F3F2EE;
    --ink: #14161C;
    --muted: #6C6F7A;
    --stroke: rgba(20, 22, 28, 0.08);
    --orange: #FF6A45;
    --orange-deep: #E8552F;
    --orange-soft: rgba(255, 106, 69, 0.12);
    --lav: #7C5CFC;
    --lav-soft: #EFEAFE;
    --green: #2FAE72;
    --green-soft: rgba(47, 174, 114, 0.12);
    --danger: #E14B3D;
    --danger-soft: rgba(225, 75, 61, 0.09);
    --warning-soft: rgba(255, 106, 69, 0.10);
    --brand-navy: #0E1E3D;
    --brand-blue: #2E6BE5;

    font-family: 'Inter', sans-serif;
    color: var(--ink);
    background: var(--paper);
    min-height: 100vh;
    width: 100%;
    flex: 1 1 auto;
    padding: 0 clamp(24px, 4vw, 56px) 64px;
  }

  .qp-dash * { box-sizing: border-box; }

  /* ---------- Bandeau de marque ---------- */
  .qp-brand-band {
    position: relative;
    margin: 0 clamp(-24px, -4vw, -56px) 28px;
    padding: 22px clamp(24px, 4vw, 56px);
    background: linear-gradient(115deg, var(--brand-navy) 0%, #16295C 55%, var(--brand-blue) 130%);
    overflow: hidden;
    display: flex;
    align-items: center;
  }

  .qp-brand-watermark {
    position: absolute;
    top: 50%;
    right: clamp(-40px, 2vw, 40px);
    transform: translateY(-50%);
    height: 260%;
    width: auto;
    opacity: 0.14;
    filter: saturate(1.1);
    pointer-events: none;
    user-select: none;
  }

  .qp-brand-band-inner {
    position: relative;
    display: flex;
    align-items: center;
    gap: 18px;
    flex-wrap: wrap;
  }

  .qp-brand-lockup {
    height: 40px;
    width: auto;
    display: block;
    filter: brightness(0) invert(1);
    opacity: 0.97;
  }

  .qp-brand-divider {
    width: 1px;
    height: 26px;
    background: rgba(255,255,255,0.22);
  }

  .qp-brand-claim {
    font-size: 13px;
    font-weight: 500;
    color: rgba(255,255,255,0.72);
    letter-spacing: 0.01em;
  }

  .qp-dash-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    margin-bottom: 32px;
    flex-wrap: wrap;
    gap: 16px;
  }

  .qp-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.02em;
    padding: 7px 14px;
    border-radius: 999px;
    margin-bottom: 14px;
  }

  .qp-pill-lav { background: var(--lav-soft); color: var(--lav); }

  .qp-title {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 800;
    font-size: 40px;
    line-height: 1.05;
    letter-spacing: -0.02em;
    margin: 0 0 8px;
    color: var(--ink);
  }

  .qp-subtitle {
    font-size: 15px;
    color: var(--muted);
    margin: 0;
    max-width: 440px;
  }

  .qp-live-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: var(--green-soft);
    color: var(--green);
    font-size: 13px;
    font-weight: 600;
    padding: 9px 16px 9px 12px;
    border-radius: 999px;
  }

  .qp-pulse-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--green);
    box-shadow: 0 0 0 0 rgba(47, 174, 114, 0.5);
    animation: qp-pulse 1.8s infinite;
  }

  @keyframes qp-pulse {
    0% { box-shadow: 0 0 0 0 rgba(47, 174, 114, 0.5); }
    70% { box-shadow: 0 0 0 7px rgba(47, 174, 114, 0); }
    100% { box-shadow: 0 0 0 0 rgba(47, 174, 114, 0); }
  }

  /* ---------- Cartes principales ---------- */
  .qp-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 18px;
    margin-bottom: 20px;
  }

  .qp-card {
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 22px;
    padding: 22px 24px;
    box-shadow: 0 10px 30px rgba(20, 22, 28, 0.05);
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }

  .qp-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 18px 36px rgba(20, 22, 28, 0.08);
  }

  .qp-card-highlight {
    background: var(--ink);
    border-color: transparent;
  }

  .qp-card-highlight .qp-card-tag { color: rgba(255,255,255,0.55); }
  .qp-card-highlight .qp-card-number { color: #FFFFFF; }
  .qp-card-highlight .qp-card-label { color: rgba(255,255,255,0.55); }
  .qp-card-highlight .qp-unit { color: var(--orange); }

  .qp-card-head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
  }

  .qp-card-tag {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--muted);
  }

  .qp-card-icon {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .qp-ic-orange { background: var(--orange-soft); color: var(--orange-deep); }
  .qp-ic-ink { background: var(--panel-2); color: var(--ink); }
  .qp-ic-lav { background: var(--lav-soft); color: var(--lav); }
  .qp-ic-on-dark { background: rgba(255,255,255,0.1); color: var(--orange); }

  .qp-card-number {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 32px;
    font-weight: 800;
    letter-spacing: -0.01em;
    color: var(--ink);
    margin: 0 0 4px;
  }

  .qp-unit {
    font-size: 15px;
    font-weight: 700;
    color: var(--orange);
  }

  .qp-card-label {
    font-size: 13px;
    color: var(--muted);
  }

  /* ---------- Recettes : section graphique ---------- */
  .qp-revenue-section {
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 22px;
    padding: 24px;
    box-shadow: 0 10px 30px rgba(20, 22, 28, 0.05);
    margin-bottom: 20px;
  }

  .qp-revenue-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 18px;
    flex-wrap: wrap;
    gap: 12px;
  }

  .qp-revenue-title {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 18px;
    font-weight: 700;
    color: var(--ink);
    margin: 0 0 4px;
  }

  .qp-revenue-sub {
    font-size: 13px;
    color: var(--muted);
    margin: 0;
  }

  .qp-revenue-today {
    text-align: right;
  }

  .qp-revenue-today-label {
    display: block;
    font-size: 12px;
    color: var(--muted);
    margin-bottom: 2px;
  }

  .qp-revenue-today-value {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 26px;
    font-weight: 800;
    color: var(--orange-deep);
  }

  .qp-unit-small {
    font-size: 14px;
    font-weight: 700;
  }

  .qp-revenue-mini-row {
    display: flex;
    gap: 12px;
    margin-bottom: 20px;
  }

  .qp-revenue-mini {
    flex: 1;
    background: var(--panel-2);
    border-radius: 14px;
    padding: 12px 16px;
  }

  .qp-revenue-mini-label {
    display: block;
    font-size: 12px;
    color: var(--muted);
    margin-bottom: 4px;
  }

  .qp-revenue-mini-value {
    display: block;
    font-size: 16px;
    font-weight: 700;
    color: var(--ink);
  }

  .qp-chart-wrap {
    position: relative;
    height: 220px;
  }

  /* ---------- Stats secondaires : style badge flottant ---------- */
  .qp-secondary {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 18px;
    margin-bottom: 24px;
  }

  .qp-sec-card {
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 999px;
    padding: 12px 22px 12px 12px;
    display: flex;
    align-items: center;
    gap: 16px;
    box-shadow: 0 10px 30px rgba(20, 22, 28, 0.05);
  }

  .qp-sec-ring {
    --pct: 0%;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    flex-shrink: 0;
    background: conic-gradient(var(--orange) var(--pct), var(--panel-2) 0);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .qp-sec-ring span {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--panel);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 12.5px;
    font-weight: 700;
    color: var(--ink);
  }

  .qp-sec-badge {
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background: var(--lav-soft);
    color: var(--lav);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .qp-sec-label {
    display: block;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 17px;
    font-weight: 700;
    color: var(--ink);
  }

  .qp-sec-sub {
    display: block;
    font-size: 12.5px;
    color: var(--muted);
    margin-top: 2px;
  }

  /* ---------- Alertes ---------- */
  .qp-alerts {
    background: var(--panel);
    border: 1px solid var(--stroke);
    border-radius: 22px;
    padding: 24px;
    box-shadow: 0 10px 30px rgba(20, 22, 28, 0.05);
  }

  .qp-alerts-title {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 18px;
    font-weight: 700;
    color: var(--ink);
    margin: 0 0 14px;
  }

  .qp-alert {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 13px 16px;
    border-radius: 14px;
    border: 1px solid;
    font-size: 14px;
    margin-bottom: 8px;
  }

  .qp-alert:last-child { margin-bottom: 0; }

  .qp-alert-warning {
    background: var(--warning-soft);
    border-color: rgba(255, 106, 69, 0.3);
    color: var(--orange-deep);
  }

  .qp-alert-danger {
    background: var(--danger-soft);
    border-color: rgba(225, 75, 61, 0.3);
    color: var(--danger);
  }

  .qp-alert-icon { display: flex; flex-shrink: 0; }

  /* ---------- États : chargement / erreur ---------- */
  .qp-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    height: 70vh;
    color: var(--muted);
    font-size: 15px;
  }

  .qp-state-error { color: var(--danger); }

  .qp-spinner-lg {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 3px solid var(--panel-2);
    border-top-color: var(--orange);
    animation: qp-spin 0.7s linear infinite;
  }

  @keyframes qp-spin { to { transform: rotate(360deg); } }

  @media (max-width: 640px) {
    .qp-brand-watermark { opacity: 0.09; right: -30px; }
    .qp-brand-lockup { height: 30px; }
    .qp-brand-claim { display: none; }
    .qp-brand-divider { display: none; }
    .qp-revenue-mini-row { flex-direction: column; }
  }

  @media (prefers-reduced-motion: reduce) {
    .qp-dash * { animation: none !important; transition: none !important; }
  }
`;

export default Dashboard;