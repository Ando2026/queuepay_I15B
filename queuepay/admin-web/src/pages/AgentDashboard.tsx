import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { connectSocket, getSocket } from '../services/socket';

interface Ticket {
  id: string;
  number: number;
  position: number;
  status: string;
  user: {
    firstName: string;
    lastName: string;
    phone: string;
  } | null;
}

interface Queue {
  id: string;
  name: string;
  tickets: Ticket[];
  agentId: string;
}

/* ------------------------------------------------------------------ */
/*  Icônes SVG                                                        */
/* ------------------------------------------------------------------ */

const IconPhoneCall = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M4.5 4.5h4l2 5-2.5 1.5a11 11 0 0 0 5 5l1.5-2.5 5 2v4c0 1.1-.9 2-2 2C9.6 21.5 2.5 14.4 2.5 6.5c0-1.1.9-2 2-2Z"
      stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"
    />
    <path d="M15.5 3.5c1.9.3 3.7 2.1 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M15.5 7c.9.15 1.85 1.05 2 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const IconCheck = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 12.5 10 17.5 19.5 7" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconClock = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconBell = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M6 10a6 6 0 0 1 12 0c0 3.2 1 4.6 1.8 5.4H4.2C5 14.6 6 13.2 6 10Z"
      stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"
    />
    <path d="M10 18.5a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const IconUsers = () => (
  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="9" cy="8.5" r="3" stroke="currentColor" strokeWidth="1.5" />
    <path d="M3.5 19c.6-3 2.7-4.7 5.5-4.7s4.9 1.7 5.5 4.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="16.5" cy="9" r="2.3" stroke="currentColor" strokeWidth="1.5" />
    <path d="M15 14.6c2.2.15 3.9 1.6 4.5 4.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const IconDesk = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M3 8.5h18l-1.4 3.2H4.4L3 8.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M5 11.7V19M19 11.7V19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M9 19h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M12 4.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="12" cy="3.2" r="1" fill="currentColor" />
  </svg>
);

const IconAlert = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M12 7.5v5.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="12" cy="16" r="0.9" fill="currentColor" />
  </svg>
);

const IconLive = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="12" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Composant principal                                                */
/* ------------------------------------------------------------------ */

const AgentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [queues, setQueues] = useState<Queue[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [callingQueueId, setCallingQueueId] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);

  const joinedQueueIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    fetchAgentId();
    return () => {
      const socket = getSocket();
      if (socket) {
        joinedQueueIds.current.forEach((id) => socket.emit('leave-queue', { queueId: id }));
      }
      joinedQueueIds.current.clear();
    };
  }, []);

  const fetchAgentId = async () => {
    try {
      const response = await api.get('/agents/me');
      await fetchQueues(response.data.id);
    } catch (err) {
      console.error('Erreur récupération agentId', err);
      setLoading(false);
    }
  };

  const fetchQueues = async (id: string) => {
    try {
      const response = await api.get('/queues');
      const agentQueues = response.data.filter((q: Queue) => q.agentId === id);
      setQueues(agentQueues);
      await setupRealtime(agentQueues);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const setupRealtime = async (assignedQueues: Queue[]) => {
    try {
      const socket = await connectSocket();
      setLiveConnected(socket.connected);

      const handleConnect = () => setLiveConnected(true);
      const handleDisconnect = () => setLiveConnected(false);
      socket.on('connect', handleConnect);
      socket.on('disconnect', handleDisconnect);

      assignedQueues.forEach((q) => {
        if (!joinedQueueIds.current.has(q.id)) {
          socket.emit('join-queue', { queueId: q.id });
          joinedQueueIds.current.add(q.id);
        }
      });

      const handleQueueUpdate = (data: any) => {
        console.log('📡 Mise à jour reçue:', data);
        setQueues((prev) =>
          prev.map((q) =>
            q.id === data.queueId
              ? {
                  ...q,
                  name: data.name || q.name,
                  tickets: data.tickets || q.tickets,
                }
              : q,
          ),
        );
      };

      socket.off('queue-update', handleQueueUpdate);
      socket.on('queue-update', handleQueueUpdate);
    } catch (error) {
      console.error('❌ Erreur de connexion socket:', error);
      setLiveConnected(false);
    }
  };

  const callNextTicket = async (queueId: string) => {
    setCallingQueueId(queueId);
    try {
      const response = await api.post(`/queues/${queueId}/call-next`);
      console.log('✅ Ticket appelé:', response.data);
      setMessage(`Ticket n° ${response.data.number} appelé au guichet`);
      setError('');
      setTimeout(() => setMessage(''), 5000);
    } catch (err: any) {
      console.error('❌ Erreur appel ticket:', err);
      setError(err.response?.data?.message || 'Aucun ticket en attente');
      setTimeout(() => setError(''), 5000);
    } finally {
      setCallingQueueId(null);
    }
  };

  const serveTicket = async (ticketId: string) => {
    try {
      await api.post(`/queues/ticket/${ticketId}/serve`);
      setMessage('Ticket marqué comme servi');
      setError('');
      setTimeout(() => setMessage(''), 5000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur');
      setTimeout(() => setError(''), 5000);
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingScreen}>
        <div style={styles.spinner} />
        <span style={styles.loadingText}>Chargement du guichet…</span>
      </div>
    );
  }

  const totalWaiting = queues.reduce(
    (sum, q) => sum + q.tickets.filter((t) => t.status === 'WAITING').length,
    0
  );
  const totalCalled = queues.reduce(
    (sum, q) => sum + q.tickets.filter((t) => t.status === 'CALLED').length,
    0
  );

  const clientLabel = (u: Ticket['user']) =>
    u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Client' : 'Client';

  return (
    <div style={styles.page}>
      <style>{`
        @keyframes agd-pulse {
          0%   { box-shadow: 0 0 0 0 rgba(217,140,63,0.45); }
          70%  { box-shadow: 0 0 0 12px rgba(217,140,63,0); }
          100% { box-shadow: 0 0 0 0 rgba(217,140,63,0); }
        }
        @keyframes agd-spin { to { transform: rotate(360deg); } }
        @keyframes agd-fade-in {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes agd-live-pulse {
          0%   { opacity: 1; }
          50%  { opacity: 0.35; }
          100% { opacity: 1; }
        }
        @keyframes agd-row-in {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .agd-call-btn:not(:disabled):hover { background: #C57C2F; }
        .agd-serve-btn:hover { background: #178552; }
        .agd-ticket-row { transition: background-color .15s ease, box-shadow .15s ease; animation: agd-row-in 0.25s ease; }
        .agd-ticket-row:hover { background: #FFFFFF; box-shadow: 0 1px 0 rgba(20,30,55,0.06); }
      `}</style>

      <div style={styles.container}>
        {/* ---- En-tête ---- */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <div style={styles.headerIconWrap}>
              <IconDesk />
            </div>
            <div>
              <h1 style={styles.title}>Mon Guichet</h1>
              <p style={styles.subtitle}>
                {user?.firstName} {user?.lastName}
              </p>
            </div>
          </div>

          <div style={styles.statsRow}>
            <div style={styles.livePill}>
              <span
                style={{
                  ...styles.liveDot,
                  color: liveConnected ? '#4ADE80' : '#E76B53',
                  animation: liveConnected ? 'agd-live-pulse 1.6s infinite' : 'none',
                }}
              >
                <IconLive />
              </span>
              <span style={styles.liveLabel}>{liveConnected ? 'En direct' : 'Connexion…'}</span>
            </div>
            <div style={styles.statPill}>
              <IconClock />
              <span style={styles.statValue}>{totalWaiting}</span>
              <span style={styles.statLabel}>en attente</span>
            </div>
            <div style={{ ...styles.statPill, ...styles.statPillAlt }}>
              <IconBell />
              <span style={styles.statValue}>{totalCalled}</span>
              <span style={styles.statLabel}>appelés</span>
            </div>
          </div>
        </div>

        {/* ---- Notifications ---- */}
        {message && (
          <div style={styles.success}>
            <IconCheck />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div style={styles.errorBox}>
            <IconAlert />
            <span>{error}</span>
          </div>
        )}

        {/* ---- Contenu ---- */}
        {queues.length === 0 ? (
          <div style={styles.emptyCard}>
            <div style={styles.emptyIconWrap}>
              <IconUsers />
            </div>
            <p style={styles.emptyText}>Aucune file assignée</p>
            <p style={styles.emptySub}>
              L'administrateur ne vous a pas encore attribué de file d'attente.
            </p>
          </div>
        ) : (
          queues.map((queue) => {
            const waitingTickets = queue.tickets.filter((t) => t.status === 'WAITING');
            const calledTickets = queue.tickets.filter((t) => t.status === 'CALLED');
            const isCalling = callingQueueId === queue.id;

            return (
              <div key={queue.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <div>
                    <h2 style={styles.cardTitle}>{queue.name}</h2>
                    <span style={styles.cardSubtitle}>File d'attente</span>
                  </div>
                  <span style={styles.waitingBadge}>
                    {waitingTickets.length} en attente
                  </span>
                </div>

                <button
                  className="agd-call-btn"
                  onClick={() => callNextTicket(queue.id)}
                  style={{
                    ...styles.callButton,
                    ...(waitingTickets.length === 0 ? styles.callButtonDisabled : {}),
                    ...(isCalling ? { animation: 'agd-pulse 1.2s infinite' } : {}),
                  }}
                  disabled={waitingTickets.length === 0 || isCalling}
                >
                  <IconPhoneCall />
                  <span>{isCalling ? 'Appel en cours…' : 'Appeler le prochain ticket'}</span>
                </button>

                {waitingTickets.length > 0 && (
                  <div style={styles.ticketSection}>
                    <h3 style={styles.sectionLabel}>
                      <IconClock /> Tickets en attente
                    </h3>
                    {waitingTickets.map((ticket) => (
                      <div key={ticket.id} className="agd-ticket-row" style={styles.ticketRow}>
                        <div style={styles.ticketNumberBadge}>{ticket.number}</div>
                        <div style={styles.ticketInfo}>
                          <span style={styles.ticketUser}>{clientLabel(ticket.user)}</span>
                          <span style={styles.ticketPhone}>{ticket.user?.phone || ''}</span>
                        </div>
                        <button
                          className="agd-serve-btn"
                          onClick={() => serveTicket(ticket.id)}
                          style={styles.serveButton}
                        >
                          <IconCheck />
                          <span>Servir</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {calledTickets.length > 0 && (
                  <div style={{ ...styles.ticketSection, marginTop: '14px' }}>
                    <h3 style={styles.sectionLabel}>
                      <IconBell /> Tickets appelés
                    </h3>
                    {calledTickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="agd-ticket-row"
                        style={{ ...styles.ticketRow, ...styles.ticketRowCalled }}
                      >
                        <div style={{ ...styles.ticketNumberBadge, ...styles.ticketNumberBadgeCalled }}>
                          {ticket.number}
                        </div>
                        <div style={styles.ticketInfo}>
                          <span style={styles.ticketUser}>{clientLabel(ticket.user)}</span>
                          <span style={styles.ticketStatusCalled}>
                            <IconBell /> Appelé au guichet
                          </span>
                        </div>
                        <button
                          className="agd-serve-btn"
                          onClick={() => serveTicket(ticket.id)}
                          style={styles.serveButton}
                        >
                          <IconCheck />
                          <span>Servir</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Design tokens                                                      */
/* ------------------------------------------------------------------ */

const NAVY_950 = '#0B1626';
const NAVY_800 = '#16233D';
const NAVY_700 = '#1B2740';
const SLATE_500 = '#5F6C86';
const SLATE_200 = '#E4E8F1';
const BG = '#F4F6FA';
const GOLD = '#D98C3F';
const GOLD_DARK = '#B96F27';
const GOLD_BG = '#FBEEDD';
const SUCCESS = '#1F9D63';
const SUCCESS_BG = '#E4F7EE';
const DANGER_BG = '#FDEAEA';

const styles: { [key: string]: React.CSSProperties } = {
  page: {
    minHeight: '100vh',
    backgroundColor: BG,
    fontFamily:
      "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  container: {
    padding: '32px 24px 64px',
    maxWidth: '920px',
    margin: '0 auto',
  },

  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '20px',
    backgroundColor: NAVY_950,
    backgroundImage: `linear-gradient(135deg, ${NAVY_950} 0%, ${NAVY_700} 100%)`,
    borderRadius: '18px',
    padding: '26px 28px',
    marginBottom: '24px',
    boxShadow: '0 12px 28px -12px rgba(11,22,38,0.45)',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '16px' },
  headerIconWrap: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    backgroundColor: 'rgba(217,140,63,0.16)',
    color: GOLD,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    fontSize: '22px',
    fontWeight: 700,
    color: '#FFFFFF',
    margin: 0,
    letterSpacing: '-0.01em',
  },
  subtitle: {
    fontSize: '13.5px',
    color: 'rgba(255,255,255,0.62)',
    margin: '3px 0 0',
  },
  statsRow: { display: 'flex', gap: '10px', alignItems: 'center' },
  livePill: {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    backgroundColor: 'rgba(255,255,255,0.06)',
    padding: '9px 14px',
    borderRadius: '999px',
  },
  liveDot: { display: 'flex' },
  liveLabel: {
    fontSize: '11.5px',
    fontWeight: 600,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.7)',
  },
  statPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'rgba(255,255,255,0.08)',
    color: '#FFFFFF',
    padding: '10px 16px',
    borderRadius: '12px',
    fontSize: '13px',
  },
  statPillAlt: { backgroundColor: 'rgba(217,140,63,0.18)' },
  statValue: { fontWeight: 700, fontSize: '15px' },
  statLabel: { color: 'rgba(255,255,255,0.65)' },

  loadingScreen: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    gap: '16px',
    backgroundColor: BG,
  },
  spinner: {
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    border: `3px solid ${SLATE_200}`,
    borderTopColor: GOLD,
    animation: 'agd-spin 0.8s linear infinite',
  },
  loadingText: { fontSize: '14px', color: SLATE_500, fontWeight: 500 },

  success: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: SUCCESS_BG,
    color: '#146641',
    padding: '13px 16px',
    borderRadius: '10px',
    marginBottom: '16px',
    fontSize: '14px',
    fontWeight: 500,
    animation: 'agd-fade-in 0.2s ease',
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: DANGER_BG,
    color: '#8F2C2C',
    padding: '13px 16px',
    borderRadius: '10px',
    marginBottom: '16px',
    fontSize: '14px',
    fontWeight: 500,
    animation: 'agd-fade-in 0.2s ease',
  },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    padding: '56px 32px',
    borderRadius: '16px',
    textAlign: 'center',
    border: `1px solid ${SLATE_200}`,
  },
  emptyIconWrap: {
    width: '68px',
    height: '68px',
    borderRadius: '50%',
    backgroundColor: BG,
    color: SLATE_500,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 18px',
  },
  emptyText: { fontSize: '16px', fontWeight: 600, color: NAVY_700, marginBottom: '6px' },
  emptySub: { fontSize: '13.5px', color: SLATE_500, maxWidth: '340px', margin: '0 auto' },

  card: {
    backgroundColor: '#FFFFFF',
    padding: '24px',
    borderRadius: '16px',
    border: `1px solid ${SLATE_200}`,
    marginBottom: '18px',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '18px',
  },
  cardTitle: { fontSize: '17px', fontWeight: 700, color: NAVY_700, margin: 0 },
  cardSubtitle: { fontSize: '12px', color: SLATE_500, textTransform: 'uppercase', letterSpacing: '0.04em' },
  waitingBadge: {
    backgroundColor: GOLD_BG,
    color: GOLD_DARK,
    padding: '6px 13px',
    borderRadius: '999px',
    fontSize: '12.5px',
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },

  callButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '9px',
    backgroundColor: GOLD,
    color: '#FFFFFF',
    border: 'none',
    padding: '14px 20px',
    borderRadius: '10px',
    fontSize: '14.5px',
    fontWeight: 600,
    cursor: 'pointer',
    width: '100%',
    marginBottom: '18px',
    transition: 'background-color .15s ease',
  },
  callButtonDisabled: {
    backgroundColor: '#E7E9F0',
    color: '#9AA3B5',
    cursor: 'not-allowed',
  },

  ticketSection: { borderTop: `1px solid ${SLATE_200}`, paddingTop: '14px' },
  sectionLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: 600,
    color: SLATE_500,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    margin: '0 0 10px',
  },
  ticketRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '10px 12px',
    backgroundColor: BG,
    borderRadius: '10px',
    marginBottom: '8px',
  },
  ticketRowCalled: { backgroundColor: GOLD_BG },
  ticketNumberBadge: {
    minWidth: '46px',
    height: '40px',
    padding: '0 8px',
    borderRadius: '9px',
    backgroundColor: NAVY_800,
    color: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    fontSize: '15px',
    fontVariantNumeric: 'tabular-nums',
    flexShrink: 0,
  },
  ticketNumberBadgeCalled: { backgroundColor: GOLD_DARK },
  ticketInfo: { display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, gap: '2px' },
  ticketUser: { fontSize: '14px', fontWeight: 600, color: NAVY_700 },
  ticketPhone: { fontSize: '12.5px', color: SLATE_500 },
  ticketStatusCalled: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '12.5px',
    fontWeight: 600,
    color: GOLD_DARK,
  },
  serveButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: SUCCESS,
    color: '#FFFFFF',
    border: 'none',
    padding: '8px 14px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 600,
    flexShrink: 0,
    transition: 'background-color .15s ease',
  },
};

export default AgentDashboard;