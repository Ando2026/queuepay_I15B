import React, { useState, useEffect } from 'react';
import api from '../services/api';

interface Ticket {
  id: string;
  number: number;
  position: number;
  status: 'WAITING' | 'CALLED' | 'SERVED' | 'CANCELLED';
  createdAt: string;
  calledAt: string | null;
  servedAt: string | null;
  queueId: string;
  queue: {
    name: string;
    service: {
      name: string;
    };
  };
  user: {
    firstName: string;
    lastName: string;
    phone: string;
  };
}

const Tickets: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [queues, setQueues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedQueue, setSelectedQueue] = useState('');

  useEffect(() => {
    fetchTickets();
    fetchQueues();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await api.get('/queues/all-tickets');
      setTickets(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const fetchQueues = async () => {
    try {
      const response = await api.get('/queues');
      setQueues(response.data);
    } catch (err: any) {
      console.error('Erreur chargement queues', err);
    }
  };

  const callNextTicket = async (queueId: string) => {
    try {
      await api.post(`/queues/${queueId}/call-next`);
      fetchTickets();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur');
    }
  };

  const serveTicket = async (ticketId: string) => {
    try {
      await api.post(`/queues/ticket/${ticketId}/serve`);
      fetchTickets();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'WAITING': return '#ffc107';
      case 'CALLED': return '#17a2b8';
      case 'SERVED': return '#28a745';
      case 'CANCELLED': return '#dc3545';
      default: return '#6c757d';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'WAITING': return 'En attente';
      case 'CALLED': return 'Appelé';
      case 'SERVED': return 'Servi';
      case 'CANCELLED': return 'Annulé';
      default: return status;
    }
  };

  const filteredTickets = selectedQueue
    ? tickets.filter(t => t.queueId === selectedQueue)
    : tickets;

  if (loading) return <div style={styles.loading}>Chargement...</div>;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Tickets</h1>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      {/* Filtre par file */}
      <div style={styles.filterContainer}>
        <select
          value={selectedQueue}
          onChange={(e) => setSelectedQueue(e.target.value)}
          style={styles.filterSelect}
        >
          <option value="">Toutes les files</option>
          {queues.map((q) => (
            <option key={q.id} value={q.id}>{q.name}</option>
          ))}
        </select>
      </div>

      {/* Liste des tickets */}
      <div style={styles.list}>
        {filteredTickets.length === 0 ? (
          <p style={styles.empty}>Aucun ticket trouvé</p>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th>#</th>
                <th>File</th>
                <th>Service</th>
                <th>Client</th>
                <th>Statut</th>
                <th>Créé le</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td style={styles.td}>#{ticket.number}</td>
                  <td style={styles.td}>{ticket.queue.name}</td>
                  <td style={styles.td}>{ticket.queue.service.name}</td>
                  <td style={styles.td}>
                    {ticket.user.firstName} {ticket.user.lastName}
                    <br />
                    <span style={styles.phone}>{ticket.user.phone}</span>
                  </td>
                  <td style={styles.td}>
                    <span style={{
                      ...styles.statusBadge,
                      backgroundColor: getStatusColor(ticket.status),
                    }}>
                      {getStatusLabel(ticket.status)}
                    </span>
                  </td>
                  <td style={styles.td}>
                    {new Date(ticket.createdAt).toLocaleString()}
                  </td>
                  <td style={styles.td}>
                    {ticket.status === 'WAITING' && (
                      <button
                        onClick={() => callNextTicket(ticket.queueId)}
                        style={styles.callButton}
                      >
                        Appeler
                      </button>
                    )}
                    {ticket.status === 'CALLED' && (
                      <button
                        onClick={() => serveTicket(ticket.id)}
                        style={styles.serveButton}
                      >
                        Servir
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    padding: '24px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#1a1a2e',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    fontSize: '18px',
    color: '#666',
  },
  error: {
    backgroundColor: '#f8d7da',
    color: '#721c24',
    padding: '12px',
    borderRadius: '6px',
    marginBottom: '16px',
  },
  filterContainer: {
    marginBottom: '20px',
  },
  filterSelect: {
    padding: '10px 16px',
    fontSize: '14px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    outline: 'none',
    minWidth: '200px',
  },
  list: {
    backgroundColor: 'white',
    borderRadius: '8px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    overflow: 'auto',
  },
  empty: {
    textAlign: 'center',
    color: '#666',
    padding: '40px',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '14px',
  },
  td: {
    padding: '12px 16px',
    borderBottom: '1px solid #eee',
    verticalAlign: 'middle',
  },
  phone: {
    fontSize: '12px',
    color: '#888',
  },
  statusBadge: {
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '500',
    color: 'white',
  },
  callButton: {
    padding: '6px 14px',
    backgroundColor: '#17a2b8',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  serveButton: {
    padding: '6px 14px',
    backgroundColor: '#28a745',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
  },
};

export default Tickets;