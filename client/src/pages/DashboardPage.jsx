import { useState } from 'react'
import { useQuery } from 'react-query'
import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowRight, CalendarDays, Plus, Ruler, Search, Users, X } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useAuth } from '../context/AuthContext'
import { useDebounce } from '../hooks/useDebounce'
import { clientService } from '../services/clientService'
import { measureService } from '../services/measureService'

function ClientRow({ client, measure }) {
  return (
    <Link className="dashboard-row" to={`/clients/${client._id}${measure ? '/measures' : ''}`}>
      <span className="dashboard-avatar">{client.name?.charAt(0).toUpperCase() || 'C'}</span>
      <span className="dashboard-row-copy">
        <strong>{client.name}</strong>
        <small>{client.phone || client.email || 'Ficha de cliente'}</small>
      </span>
      {measure ? <Ruler size={18} aria-label="Tomar medidas" /> : <ArrowRight size={17} aria-hidden="true" />}
    </Link>
  )
}

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <div className="dashboard-stat">
      <span className={`dashboard-stat-icon ${tone}`}><Icon size={19} aria-hidden="true" /></span>
      <div><strong>{value}</strong><span>{label}</span></div>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const term = search.trim()
  const debouncedSearch = useDebounce(term, 300)
  const clientsQuery = useQuery(['clients-dashboard'], () => clientService.getAll({ limit: 5 }))
  const sessionsQuery = useQuery(['measures-recent'], () => measureService.getRecent(5))
  const searchQuery = useQuery(
    ['measurement-client-search', debouncedSearch],
    () => clientService.getAll({ search: debouncedSearch, limit: 6 }),
    { enabled: debouncedSearch.length > 0 }
  )
  const clients = clientsQuery.data?.clients || []
  const sessions = (sessionsQuery.data?.measures || []).filter(session => session.client?._id)
  const lastSession = sessions[0]
  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Buenos días' : hour < 18 ? 'Buenas tardes' : 'Buenas noches'
  const searching = term !== debouncedSearch || searchQuery.isLoading
  const matches = searchQuery.data?.clients || []

  const date = value => format(new Date(value), 'd MMM', { locale: es })

  return (
    <div className="dashboard">
      <div className="dashboard-heading">
        <div>
          <p>{format(now, "EEEE d 'de' MMMM", { locale: es })}</p>
          <h1>{greeting}{user?.name ? `, ${user.name.trim().split(/\s+/)[0]}` : ''}</h1>
        </div>
        <Link to="/appointments" className="btn-secondary"><CalendarDays size={18} /> Ver agenda</Link>
      </div>

      <section aria-labelledby="session-heading" className="measurement-hero">
        <div className="measurement-hero-inner">
          <span className="measurement-hero-icon"><Ruler size={22} aria-hidden="true" /></span>
          <h2 id="session-heading">Nueva sesión de medidas</h2>
          <p>Busca un cliente para abrir su ficha y registrar las medidas.</p>
          <div className="dashboard-search">
            <Search size={19} aria-hidden="true" />
            <input type="search" aria-label="Buscar cliente para tomar medidas" placeholder="Nombre del cliente" value={search} onChange={event => setSearch(event.target.value)} />
            {search && <button type="button" aria-label="Limpiar búsqueda" onClick={() => setSearch('')}><X size={18} /></button>}
          </div>
          {term && (
            <div className="dashboard-search-results" aria-live="polite">
              {searching ? <p>Buscando clientes…</p> : searchQuery.isError ? (
                <button type="button" onClick={() => searchQuery.refetch()}>Reintentar búsqueda <ArrowRight size={15} /></button>
              ) : matches.length ? matches.map(client => <ClientRow key={client._id} client={client} measure />) : <p>No encontramos clientes con esa búsqueda.</p>}
            </div>
          )}
          <Link to="/clients/new" className="measurement-hero-link"><Plus size={17} /> Registrar un cliente nuevo <ArrowRight size={16} /></Link>
        </div>
        <div className="measurement-art" aria-hidden="true">
          <div className="measurement-art-outline" />
          <div className="measurement-art-tape"><Ruler size={72} strokeWidth={1} /></div>
        </div>
      </section>

      <div className="dashboard-stats">
        <Stat icon={Users} label="Clientes registrados" value={clientsQuery.data?.pagination?.total ?? '—'} tone="mint" />
        <Stat icon={Ruler} label="Sesiones recientes" value={sessionsQuery.data ? sessions.length : '—'} tone="rose" />
        <Stat icon={CalendarDays} label="Última sesión" value={lastSession ? date(lastSession.createdAt) : '—'} tone="cream" />
      </div>

      <div className="dashboard-panels">
        <section className="dashboard-panel" aria-labelledby="recent-clients">
          <div className="dashboard-panel-heading">
            <h2 id="recent-clients">Clientes recientes</h2>
            <Link to="/clients">Ver todos <ArrowRight size={16} /></Link>
          </div>
          {clientsQuery.isLoading ? <p className="dashboard-empty" role="status">Cargando clientes…</p> : clientsQuery.isError ? (
            <button className="dashboard-empty" type="button" onClick={() => clientsQuery.refetch()}>No se pudieron cargar. Reintentar</button>
          ) : clients.length ? clients.map(client => <ClientRow key={client._id} client={client} />) : (
            <div className="dashboard-empty"><Users size={23} /><p>Aún no tienes clientes</p><Link to="/clients/new">Crear el primero <ArrowRight size={15} /></Link></div>
          )}
        </section>
        <section className="dashboard-panel" aria-labelledby="recent-sessions">
          <div className="dashboard-panel-heading"><h2 id="recent-sessions">Últimas sesiones</h2></div>
          {sessionsQuery.isLoading ? <p className="dashboard-empty" role="status">Cargando sesiones…</p> : sessionsQuery.isError ? (
            <button className="dashboard-empty" type="button" onClick={() => sessionsQuery.refetch()}>No se pudieron cargar. Reintentar</button>
          ) : sessions.length ? sessions.map(session => (
            <Link className="dashboard-row" key={session._id} to={`/clients/${session.client._id}`}>
              <span className="dashboard-avatar dashboard-avatar-rose"><Ruler size={18} aria-hidden="true" /></span>
              <span className="dashboard-row-copy"><strong>{session.client.name}</strong><small>{session.label || 'Sesión de medidas'}</small></span>
              <time dateTime={session.createdAt}>{date(session.createdAt)}</time>
              <ArrowDownRight size={17} aria-hidden="true" />
            </Link>
          )) : (
            <div className="dashboard-empty"><Ruler size={23} /><p>Aún no hay sesiones de medidas</p></div>
          )}
        </section>
      </div>
    </div>
  )
}
