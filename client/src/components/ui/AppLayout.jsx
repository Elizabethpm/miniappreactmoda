import { useRef } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  LayoutDashboard, Users, LogOut, Scissors, Menu, X, Settings,
  Calendar, FileText, Package, Image, ClipboardList, Globe, MessageCircle, ChevronRight,
} from 'lucide-react'

const groups = [
  { items: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Inicio' },
    { to: '/clients', icon: Users, label: 'Clientes' },
    { to: '/appointments', icon: Calendar, label: 'Citas' },
  ] },
  { label: 'Taller', items: [
    { to: '/quotes', icon: FileText, label: 'Cotizaciones' },
    { to: '/orders', icon: Package, label: 'Pedidos' },
    { to: '/gallery', icon: Image, label: 'Galería' },
    { to: '/services', icon: ClipboardList, label: 'Servicios' },
  ] },
  { items: [{ to: '/settings', icon: Settings, label: 'Configuración' }] },
]

const mainItems = [...groups[0].items, groups[1].items[1]]

function NavItems({ onNavigate }) {
  return (
    <nav aria-label="Navegación principal" className="studio-nav">
      {groups.map(({ label, items }) => (
        <div className="studio-nav-group" key={items[0].to}>
          {label && <p>{label}</p>}
          {items.map(({ to, icon: Icon, label: itemLabel }) => (
            <NavLink key={to} to={to} onClick={onNavigate}>
              <Icon size={19} aria-hidden="true" />
              <span>{itemLabel}</span>
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  )
}

function Brand({ label, onNavigate }) {
  return (
    <Link to="/dashboard" className="studio-brand" onClick={onNavigate}>
      <span className="studio-mark"><Scissors size={21} aria-hidden="true" /></span>
      <span><strong>ModaMedidas</strong><small>{label}</small></span>
    </Link>
  )
}

function Account({ user, onLogout, onNavigate }) {
  const initials = user?.name?.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  return (
    <div className="studio-account">
      <Link to="/settings" className="studio-profile" onClick={onNavigate}>
        {user?.logoUrl ? <img src={user.logoUrl} alt="" /> : <span>{initials || 'M'}</span>}
        <strong>{user?.name || 'Mi cuenta'}</strong>
        <ChevronRight size={15} aria-hidden="true" />
      </Link>
      {(user?.website || user?.whatsapp) && (
        <div className="studio-social">
          {user.website && <a href={user.website} target="_blank" rel="noopener noreferrer"><Globe size={15} /> Web</a>}
          {user.whatsapp && <a href={`https://wa.me/${user.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} /> WhatsApp</a>}
        </div>
      )}
      <button type="button" className="studio-logout" onClick={onLogout}><LogOut size={17} /> Cerrar sesión</button>
    </div>
  )
}

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const menu = useRef(null)
  const studio = user?.studioName || 'Mi taller'
  const current = groups.flatMap(group => group.items).find(item => pathname.startsWith(item.to))
  const closeMenu = () => menu.current?.close()
  const handleLogout = () => {
    closeMenu()
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="studio-shell">
      <a className="skip-link" href="#main-content">Saltar al contenido</a>
      <aside className="studio-sidebar">
        <Brand label={studio} />
        <NavItems />
        <Account user={user} onLogout={handleLogout} />
      </aside>
      <div className="studio-workspace">
        <header className="studio-topbar">
          <div className="studio-context">
            <span>{studio}</span><ChevronRight size={14} aria-hidden="true" />
            <strong>{current?.label || 'Inicio'}</strong>
          </div>
          <div className="studio-mobile-brand"><Brand label={studio} /></div>
          <Link className="studio-top-link" to="/clients/new"><Users size={17} /> Nuevo cliente</Link>
          <button type="button" className="studio-menu-toggle" aria-label="Abrir menú" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}><Menu size={23} /></button>
        </header>
        <main id="main-content" className="studio-main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <nav aria-label="Accesos rápidos" className="studio-bottom">
        {mainItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to}><Icon size={21} aria-hidden="true" /><span>{label}</span></NavLink>
        ))}
      </nav>
      <dialog className="studio-drawer" ref={menu} aria-label="Menú de ModaMedidas" onClick={event => {
        if (event.target === event.currentTarget) closeMenu()
      }}>
        <div className="studio-drawer-inner">
          <div className="studio-drawer-top">
            <Brand label={studio} onNavigate={closeMenu} />
            <button type="button" onClick={closeMenu} aria-label="Cerrar menú"><X size={23} /></button>
          </div>
          <NavItems onNavigate={closeMenu} />
          <Account user={user} onLogout={handleLogout} onNavigate={closeMenu} />
        </div>
      </dialog>
    </div>
  )
}
