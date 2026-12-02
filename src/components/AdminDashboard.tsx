import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  Building2,
  CarFront,
  Compass,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Plane,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type {
  AdminUser,
  Airport,
  Booking,
  BookingStatus,
  Destination,
  Hotel,
  Inquiry,
  Lang,
  Port,
  Promotion,
  Rate,
  ServiceItem,
  SiteSettings,
  Tour,
  Vehicle,
} from '../shared/types';
import { exportBookingsExcel, exportBookingsPDF, exportHotelsExcel } from '../utils/exporters';

interface AdminOverviewData {
  stats: {
    totalBookings: number;
    confirmed: number;
    pending: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    totalRevenue: number;
    completedRevenue: number;
    topDestinations: Array<{ name: string; count: number }>;
  };
  bookings: Booking[];
  clients: Array<{
    name: string;
    email: string;
    phone: string;
    country: string;
    bookingsCount: number;
    totalSpent: number;
    lastTripDate: string;
    codes: string[];
  }>;
  inquiries: Inquiry[];
  hotels: Hotel[];
  destinations: Destination[];
  tours: Tour[];
  rates: Rate[];
  services: ServiceItem[];
  airports: Airport[];
  ports: Port[];
  vehicles: Vehicle[];
  promotions: Promotion[];
  users: AdminUser[];
  settings: SiteSettings;
}

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'clients'
  | 'rates'
  | 'hotels'
  | 'destinations'
  | 'tours'
  | 'fleet'
  | 'services'
  | 'settings'
  | 'users';

interface AdminDashboardProps {
  lang: Lang;
  onExit: () => void;
  onDataMutated: () => void;
}

export function AdminDashboard({ lang, onExit, onDataMutated }: AdminDashboardProps) {
  const isEn = lang === 'en';
  const [token, setToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<{ username: string; full_name: string; role: string } | null>(null);
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);

  // Login / Setup forms
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [setupEmail, setSetupEmail] = useState('henrygonz27@hotmail.com');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Dashboard data
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState('');

  // Check if owner setup is required
  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) => setNeedsSetup(Boolean(d.needsSetup)))
      .catch(() => setNeedsSetup(false));
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchOverview = useCallback(async (authToken: string) => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminOverviewData;
        setData(json);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchOverview(token);
    }
  }, [token, fetchOverview]);

  const apiCall = async (url: string, method: string, body?: unknown) => {
    if (!token) return null;
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }));
      showToast(err.error || 'Error');
      return null;
    }
    const json = await res.json();
    await fetchOverview(token);
    onDataMutated();
    showToast(isEn ? 'Saved to database.' : 'Guardado en base de datos.');
    return json;
  };

  const uploadImageFile = async (file: File): Promise<string | null> => {
    if (!token) return null;
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ dataUrl, filename: file.name }),
    });
    if (!res.ok) {
      showToast(isEn ? 'Image upload failed (max 5MB PNG/JPG).' : 'Error al subir imagen (máx. 5MB PNG/JPG).');
      return null;
    }
    const json = await res.json();
    return json.url as string;
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, fullName, email: setupEmail, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Setup error');
      } else {
        setToken(json.token);
        setAuthUser(json.user);
        setNeedsSetup(false);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Invalid credentials');
      } else {
        setToken(json.token);
        setAuthUser(json.user);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleBackupDownload = async () => {
    if (!token) return;
    const res = await fetch('/api/admin/backup', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hgtravel-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSourceZipDownload = async () => {
    if (!token) return;
    showToast(isEn ? 'Preparing source code ZIP...' : 'Preparando archivo ZIP del código...');
    const res = await fetch('/api/admin/export-source', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      showToast(isEn ? 'Could not download source ZIP.' : 'No se pudo descargar el código ZIP.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hgtravel-codigo-fuente-${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ---------------- LOGIN / FIRST-RUN SETUP SCREEN ----------------
  if (!token) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-white flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#121215] border border-[#D4AF37]/30 rounded-xl p-6 sm:p-8">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-xs text-[#B8C0CC] hover:text-[#D4AF37] mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isEn ? 'Back to Public Website' : 'Volver al Sitio Público'}</span>
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37]">
              {needsSetup ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-white">
                {needsSetup
                  ? isEn
                    ? 'Owner Initial Setup'
                    : 'Configuración Inicial del Propietario'
                  : isEn
                    ? 'Owner Admin Portal'
                    : 'Panel Administrativo Privado'}
              </h1>
              <p className="text-xs text-[#B8C0CC]">H.G. Travel &amp; Tours Panamá</p>
            </div>
          </div>

          {needsSetup ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4 mt-4">
              <p className="text-xs text-[#B8C0CC] leading-relaxed">
                {isEn
                  ? 'Create your private owner administrator credentials to control hotels, destinations, rates, reservations, and site settings.'
                  : 'Cree sus credenciales privadas de propietario para administrar hoteles, destinos, tarifas, reservas y textos del sitio.'}
              </p>
              <div>
                <label className="block text-xs text-[#B8C0CC] mb-1">
                  {isEn ? 'Owner Full Name' : 'Nombre completo'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Henry González"
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B8C0CC] mb-1">
                  {isEn ? 'Email' : 'Correo electrónico'}
                </label>
                <input
                  type="email"
                  required
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B8C0CC] mb-1">
                  {isEn ? 'Username (min 3 chars)' : 'Usuario (mín. 3 caracteres)'}
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="henryadmin"
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B8C0CC] mb-1">
                  {isEn ? 'Password (min 6 chars)' : 'Contraseña (mín. 6 caracteres)'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              {authError && <p className="text-xs text-red-400">{authError}</p>}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 bg-[#D4AF37] text-[#0A0A0B] text-sm font-bold rounded-lg hover:bg-[#F3D16B] transition-colors"
              >
                {isEn ? 'Create Owner Account & Enter' : 'Crear Cuenta de Propietario e Ingresar'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs text-[#B8C0CC] mb-1">
                  {isEn ? 'Username' : 'Usuario'}
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B8C0CC] mb-1">
                  {isEn ? 'Password' : 'Contraseña'}
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              {authError && <p className="text-xs text-red-400">{authError}</p>}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 bg-[#D4AF37] text-[#0A0A0B] text-sm font-bold rounded-lg hover:bg-[#F3D16B] transition-colors"
              >
                {isEn ? 'Sign In' : 'Iniciar Sesión'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: isEn ? 'Overview & Reports' : 'Estadísticas y Reportes', icon: <FileText className="w-4 h-4" /> },
    { id: 'bookings', label: isEn ? 'Bookings' : 'Reservas', icon: <Compass className="w-4 h-4" /> },
    { id: 'clients', label: isEn ? 'Clients & Revenue' : 'Clientes e Ingresos', icon: <Users className="w-4 h-4" /> },
    { id: 'rates', label: isEn ? 'Rates & Routes' : 'Tarifas y Rutas', icon: <Tag className="w-4 h-4" /> },
    { id: 'hotels', label: isEn ? 'Hotels' : 'Hoteles', icon: <Building2 className="w-4 h-4" /> },
    { id: 'destinations', label: isEn ? 'Destinations' : 'Destinos', icon: <MapPin className="w-4 h-4" /> },
    { id: 'tours', label: isEn ? 'Private Tours' : 'Tours Privados', icon: <Compass className="w-4 h-4" /> },
    { id: 'fleet', label: isEn ? 'Fleet, Airports & Ports' : 'Flota, Aeropuertos y Puertos', icon: <CarFront className="w-4 h-4" /> },
    { id: 'services', label: isEn ? 'Services & Promos' : 'Servicios y Promociones', icon: <Plane className="w-4 h-4" /> },
    { id: 'settings', label: isEn ? 'Texts, Contact & SEO' : 'Textos, Contacto y SEO', icon: <SettingsIcon className="w-4 h-4" /> },
    { id: 'users', label: isEn ? 'Users & Inquiries' : 'Usuarios y Mensajes', icon: <MessageSquare className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#121215] border-b lg:border-b-0 lg:border-r border-white/10 p-4 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10 mb-4">
            <div>
              <div className="font-display text-lg font-semibold text-[#F3D16B]">H.G. Travel Admin</div>
              <div className="text-[11px] text-[#B8C0CC]">{authUser?.full_name || authUser?.username}</div>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="p-2 text-[#B8C0CC] hover:text-white rounded-lg border border-white/10"
              title={isEn ? 'Back to Website' : 'Volver al Sitio'}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'bg-[#D4AF37] text-[#0A0A0B] font-semibold'
                    : 'text-[#B8C0CC] hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block pt-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={handleSourceZipDownload}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-[#D4AF37]/15 border border-[#D4AF37]/40 rounded-lg text-[#F3D16B] hover:bg-[#D4AF37] hover:text-[#0A0A0B] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isEn ? 'Download Code (.zip)' : 'Descargar Código (.zip)'}</span>
          </button>
          <button
            type="button"
            onClick={handleBackupDownload}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium border border-white/15 rounded-lg text-[#B8C0CC] hover:text-white hover:border-[#D4AF37]"
          >
            <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{isEn ? 'Database Backup JSON' : 'Respaldo DB JSON'}</span>
          </button>
          <button
            type="button"
            onClick={() => setToken(null)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/10 rounded-lg"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isEn ? 'Sign Out' : 'Cerrar Sesión'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 overflow-x-hidden">
        {toast && (
          <div className="mb-4 px-4 py-2.5 bg-[#D4AF37]/15 border border-[#D4AF37] text-[#F3D16B] text-xs font-medium rounded-lg">
            {toast}
          </div>
        )}

        {loadingData && !data ? (
          <div className="text-sm text-[#B8C0CC]">{isEn ? 'Loading admin workspace...' : 'Cargando panel administrativo...'}</div>
        ) : data ? (
          <>
            {tab === 'overview' && (
              <OverviewPanel
                data={data}
                isEn={isEn}
                onDownloadBackup={handleBackupDownload}
                onDownloadSourceZip={handleSourceZipDownload}
              />
            )}
            {tab === 'bookings' && (
              <BookingsPanel
                bookings={data.bookings}
                vehicles={data.vehicles}
                settings={data.settings}
                isEn={isEn}
                onUpdate={(id, patch) => apiCall(`/api/admin/bookings/${id}`, 'PUT', patch)}
              />
            )}
            {tab === 'clients' && (
              <ClientsRevenuePanel data={data} isEn={isEn} />
            )}
            {tab === 'rates' && (
              <RatesPanel
                rates={data.rates}
                isEn={isEn}
                onCreate={(payload) => apiCall('/api/admin/rates', 'POST', payload)}
                onUpdate={(id, payload) => apiCall(`/api/admin/rates/${id}`, 'PUT', payload)}
                onDelete={(id) => apiCall(`/api/admin/rates/${id}`, 'DELETE')}
              />
            )}
            {tab === 'hotels' && (
              <HotelsPanel
                hotels={data.hotels}
                isEn={isEn}
                onCreate={(payload) => apiCall('/api/admin/hotels', 'POST', payload)}
                onUpdate={(id, payload) => apiCall(`/api/admin/hotels/${id}`, 'PUT', payload)}
                onDelete={(id) => apiCall(`/api/admin/hotels/${id}`, 'DELETE')}
              />
            )}
            {tab === 'destinations' && (
              <DestinationsPanel
                destinations={data.destinations}
                isEn={isEn}
                onUploadImage={uploadImageFile}
                onCreate={(payload) => apiCall('/api/admin/destinations', 'POST', payload)}
                onUpdate={(id, payload) => apiCall(`/api/admin/destinations/${id}`, 'PUT', payload)}
                onDelete={(id) => apiCall(`/api/admin/destinations/${id}`, 'DELETE')}
              />
            )}
            {tab === 'tours' && (
              <ToursPanel
                tours={data.tours}
                isEn={isEn}
                onUploadImage={uploadImageFile}
                onCreate={(payload) => apiCall('/api/admin/tours', 'POST', payload)}
                onUpdate={(id, payload) => apiCall(`/api/admin/tours/${id}`, 'PUT', payload)}
                onDelete={(id) => apiCall(`/api/admin/tours/${id}`, 'DELETE')}
              />
            )}
            {tab === 'fleet' && (
              <FleetInfraPanel
                vehicles={data.vehicles}
                airports={data.airports}
                ports={data.ports}
                isEn={isEn}
                onUploadImage={uploadImageFile}
                onApi={apiCall}
              />
            )}
            {tab === 'services' && (
              <ServicesPromosPanel
                services={data.services}
                promotions={data.promotions}
                isEn={isEn}
                onApi={apiCall}
              />
            )}
            {tab === 'settings' && (
              <SettingsPanel
                settings={data.settings}
                isEn={isEn}
                onSave={(payload) => apiCall('/api/admin/settings', 'PUT', payload)}
              />
            )}
            {tab === 'users' && (
              <UsersInquiriesPanel
                users={data.users}
                inquiries={data.inquiries}
                isEn={isEn}
                onApi={apiCall}
              />
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}

// ---------------- SUB-PANELS ----------------

function OverviewPanel({
  data,
  isEn,
  onDownloadBackup,
  onDownloadSourceZip,
}: {
  data: AdminOverviewData;
  isEn: boolean;
  onDownloadBackup: () => void;
  onDownloadSourceZip: () => void;
}) {
  const st = data.stats;
  const kpis = [
    { label: isEn ? 'Total Bookings' : 'Reservas recibidas', value: st.totalBookings },
    { label: isEn ? 'Confirmed' : 'Confirmadas', value: st.confirmed },
    { label: isEn ? 'Pending' : 'Pendientes', value: st.pending },
    { label: isEn ? 'Completed' : 'Completados', value: st.completed },
    { label: isEn ? 'Cancelled' : 'Canceladas', value: st.cancelled },
    { label: isEn ? 'Projected Revenue' : 'Ingresos Totales', value: `$${st.totalRevenue.toFixed(2)}` },
    { label: isEn ? 'Completed Revenue' : 'Ingresos Completados', value: `$${st.completedRevenue.toFixed(2)}` },
    { label: isEn ? 'Active Hotels' : 'Hoteles en Directorio', value: data.hotels.length },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-white">
            {isEn ? 'Executive Statistics & Exports' : 'Estadísticas Ejecutivas y Reportes'}
          </h2>
          <p className="text-xs text-[#B8C0CC] mt-1">
            {isEn
              ? 'Real-time operational overview and one-click Excel / PDF exports.'
              : 'Resumen operativo en tiempo real y descarga directa en Excel y PDF.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportBookingsExcel(data.bookings)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#121215] border border-white/15 hover:border-[#D4AF37] text-xs font-semibold rounded-lg"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>{isEn ? 'Bookings Excel' : 'Reservas Excel'}</span>
          </button>
          <button
            type="button"
            onClick={() => exportBookingsPDF(data.bookings)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#121215] border border-white/15 hover:border-[#D4AF37] text-xs font-semibold rounded-lg"
          >
            <FileText className="w-4 h-4 text-[#D4AF37]" />
            <span>{isEn ? 'Bookings PDF' : 'Reservas PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => exportHotelsExcel(data.hotels)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#121215] border border-white/15 hover:border-[#D4AF37] text-xs font-semibold rounded-lg"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#F3D16B]" />
            <span>{isEn ? 'Hotels Excel' : 'Hoteles Excel'}</span>
          </button>
          <button
            type="button"
            onClick={onDownloadBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#121215] border border-[#D4AF37]/40 text-[#F3D16B] text-xs font-semibold rounded-lg hover:border-[#D4AF37]"
          >
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Full Backup' : 'Respaldo DB'}</span>
          </button>
          <button
            type="button"
            onClick={onDownloadSourceZip}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg hover:bg-[#F3D16B]"
          >
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download Source (.zip)' : 'Descargar Código (.zip)'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-[#121215] border border-white/10 rounded-xl p-4">
            <div className="text-xs text-[#B8C0CC]">{k.label}</div>
            <div className="font-mono text-2xl font-bold text-[#F3D16B] tabular-nums mt-1">{k.value}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[#121215] border border-white/10 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">
            {isEn ? 'Most Requested Destinations' : 'Destinos Más Solicitados'}
          </h3>
          {st.topDestinations.length === 0 ? (
            <p className="text-xs text-[#B8C0CC]">
              {isEn ? 'Destination demand will appear as bookings arrive.' : 'Los destinos más solicitados aparecerán cuando entren reservas.'}
            </p>
          ) : (
            <div className="space-y-3">
              {st.topDestinations.map((dest) => (
                <div key={dest.name} className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-white truncate">{dest.name}</span>
                  <span className="font-mono text-[#D4AF37] font-semibold tabular-nums">{dest.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#121215] border border-white/10 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">
            {isEn ? 'Latest Reservations' : 'Últimas Reservas Recibidas'}
          </h3>
          {data.bookings.length === 0 ? (
            <p className="text-xs text-[#B8C0CC]">
              {isEn ? 'No bookings recorded yet.' : 'Aún no hay reservas registradas.'}
            </p>
          ) : (
            <div className="space-y-3">
              {data.bookings.slice(0, 5).map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-3 text-xs border-b border-white/5 pb-2">
                  <div className="truncate">
                    <span className="font-mono text-[#F3D16B] mr-2">{b.booking_code}</span>
                    <span className="text-white">{b.client_name}</span>
                  </div>
                  <span className="text-[#B8C0CC] font-mono tabular-nums shrink-0">{b.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BookingsPanel({
  bookings,
  vehicles,
  settings,
  isEn,
  onUpdate,
}: {
  bookings: Booking[];
  vehicles: Vehicle[];
  settings: SiteSettings;
  isEn: boolean;
  onUpdate: (id: number, patch: Partial<Booking>) => void;
}) {
  const [filter, setFilter] = useState('ALL');
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filter !== 'ALL' && b.status !== filter) return false;
      if (!query) return true;
      return (
        b.booking_code.toLowerCase().includes(query) ||
        b.client_name.toLowerCase().includes(query) ||
        b.destination_name.toLowerCase().includes(query) ||
        b.origin_name.toLowerCase().includes(query)
      );
    });
  }, [bookings, filter, q]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl text-white">
          {isEn ? 'Reservations Management' : 'Administración de Reservas'}
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => exportBookingsExcel(filtered)}
            className="px-3 py-1.5 bg-[#121215] border border-white/15 text-xs rounded-lg hover:border-[#D4AF37]"
          >
            Excel
          </button>
          <button
            type="button"
            onClick={() => exportBookingsPDF(filtered)}
            className="px-3 py-1.5 bg-[#121215] border border-white/15 text-xs rounded-lg hover:border-[#D4AF37]"
          >
            PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={isEn ? 'Search code, client, or route...' : 'Buscar código, cliente o ruta...'}
            className="w-full pl-9 pr-3 py-2 bg-[#121215] border border-white/15 rounded-lg text-xs text-white"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-3 py-2 bg-[#121215] border border-white/15 rounded-lg text-xs text-white"
        >
          <option value="ALL">{isEn ? 'All statuses' : 'Todos los estados'}</option>
          <option value="pendiente">Pendiente</option>
          <option value="confirmada">Confirmada</option>
          <option value="en_proceso">En proceso</option>
          <option value="completada">Completada</option>
          <option value="cancelada">Cancelada</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 bg-[#121215] border border-white/10 rounded-xl text-center text-sm text-[#B8C0CC]">
          {isEn ? 'No reservations match this filter.' : 'No hay reservas con ese filtro.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <div key={b.id} className="bg-[#121215] border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-base font-bold text-[#F3D16B]">{b.booking_code}</span>
                    <span className="text-xs text-[#B8C0CC] font-mono tabular-nums">
                      {b.pickup_date} · {b.pickup_time}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-white mt-1">
                    {b.client_name} · <span className="text-[#B8C0CC] font-normal">{b.client_email} · {b.client_phone}</span>
                  </div>
                  <div className="text-xs text-[#B8C0CC] mt-1">
                    <strong className="text-white">{b.origin_name}</strong> → <strong className="text-white">{b.destination_name}</strong>
                    {' '}({b.passengers} pax · {b.luggage} maletas{b.flight_number ? ` · Vuelo ${b.flight_number}` : ''})
                  </div>
                  {b.modification_request && (
                    <div className="mt-2 p-2 bg-amber-500/10 border border-amber-500/30 rounded text-xs text-amber-200">
                      Solicitud modificación: {b.modification_request}
                    </div>
                  )}
                  {b.cancellation_reason && (
                    <div className="mt-2 p-2 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-200">
                      Motivo cancelación: {b.cancellation_reason}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={b.status}
                    onChange={(e) => onUpdate(b.id, { status: e.target.value as BookingStatus })}
                    className="px-2.5 py-1.5 bg-[#0A0A0B] border border-[#D4AF37]/40 rounded-lg text-xs text-white"
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="confirmada">Confirmada</option>
                    <option value="en_proceso">En proceso</option>
                    <option value="completada">Completada</option>
                    <option value="cancelada">Cancelada</option>
                  </select>

                  <select
                    value={b.payment_status}
                    onChange={(e) => onUpdate(b.id, { payment_status: e.target.value as Booking['payment_status'] })}
                    className="px-2.5 py-1.5 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
                  >
                    <option value="pending">Pago Pendiente</option>
                    <option value="pending_verification">Por Verificar</option>
                    <option value="deposit_paid">Anticipo Pagado</option>
                    <option value="paid">Pagado</option>
                    <option value="refunded">Reembolsado</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 pt-3 border-t border-white/10 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[#B8C0CC]">USD:</span>
                  <input
                    type="number"
                    defaultValue={b.quoted_price ?? ''}
                    placeholder="Cotizar"
                    onBlur={(e) => {
                      const val = e.target.value === '' ? null : Number(e.target.value);
                      if (val !== b.quoted_price) {
                        onUpdate(b.id, { quoted_price: val, requires_quote: val === null ? 1 : 0 });
                      }
                    }}
                    className="w-28 px-2 py-1 bg-[#0A0A0B] border border-white/15 rounded font-mono text-white"
                  />
                </div>
                <div>
                  <select
                    value={b.vehicle_id || ''}
                    onChange={(e) => {
                      const v = vehicles.find((veh) => veh.id === Number(e.target.value));
                      if (v) onUpdate(b.id, { vehicle_id: v.id, vehicle_name: v.name });
                    }}
                    className="w-full px-2 py-1 bg-[#0A0A0B] border border-white/15 rounded text-white"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end">
                  <a
                    href={`${settings.whatsapp_url}?text=${encodeURIComponent(
                      `Hola ${b.client_name}, le contactamos de H.G. Travel & Tours Panamá respecto a su reserva ${b.booking_code} (${b.origin_name} -> ${b.destination_name}). Estado actual: ${b.status.toUpperCase()}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 bg-[#25D366] text-[#0A0A0B] font-semibold rounded text-xs"
                  >
                    WhatsApp Cliente
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ClientsRevenuePanel({ data, isEn }: { data: AdminOverviewData; isEn: boolean }) {
  return (
    <div className="space-y-6">
      <h2 className="font-display text-3xl text-white">
        {isEn ? 'Client History & Revenue' : 'Historial de Clientes e Ingresos'}
      </h2>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-[#121215] border border-white/10 rounded-xl p-4">
          <div className="text-xs text-[#B8C0CC]">{isEn ? 'Unique Clients' : 'Clientes Registrados'}</div>
          <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">{data.clients.length}</div>
        </div>
        <div className="bg-[#121215] border border-white/10 rounded-xl p-4">
          <div className="text-xs text-[#B8C0CC]">{isEn ? 'Active Bookings Revenue' : 'Ingresos en Cartera'}</div>
          <div className="font-mono text-2xl font-bold text-[#F3D16B] tabular-nums mt-1">
            ${data.stats.totalRevenue.toFixed(2)}
          </div>
        </div>
        <div className="bg-[#121215] border border-white/10 rounded-xl p-4">
          <div className="text-xs text-[#B8C0CC]">{isEn ? 'Completed Services Revenue' : 'Ingresos Completados'}</div>
          <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums mt-1">
            ${data.stats.completedRevenue.toFixed(2)}
          </div>
        </div>
      </div>

      <div className="bg-[#121215] border border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0A0A0B] border-b border-white/10 text-[#D4AF37]">
            <tr>
              <th className="p-3">{isEn ? 'Client' : 'Cliente'}</th>
              <th className="p-3">{isEn ? 'Contact' : 'Contacto'}</th>
              <th className="p-3">{isEn ? 'Country' : 'País'}</th>
              <th className="p-3 text-right">{isEn ? 'Trips' : 'Reservas'}</th>
              <th className="p-3 text-right">{isEn ? 'Total USD' : 'Total USD'}</th>
              <th className="p-3">{isEn ? 'Codes' : 'Códigos'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {data.clients.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-[#B8C0CC]">
                  {isEn ? 'No client history yet.' : 'Aún no hay historial de clientes.'}
                </td>
              </tr>
            ) : (
              data.clients.map((c) => (
                <tr key={c.email}>
                  <td className="p-3 font-semibold text-white">{c.name}</td>
                  <td className="p-3 text-[#B8C0CC]">
                    {c.email} · {c.phone}
                  </td>
                  <td className="p-3 text-[#B8C0CC]">{c.country || '—'}</td>
                  <td className="p-3 text-right font-mono tabular-nums text-white">{c.bookingsCount}</td>
                  <td className="p-3 text-right font-mono tabular-nums text-[#F3D16B]">${c.totalSpent.toFixed(2)}</td>
                  <td className="p-3 font-mono text-[#B8C0CC]">{c.codes.join(', ')}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RatesPanel({
  rates,
  isEn,
  onCreate,
  onUpdate,
  onDelete,
}: {
  rates: Rate[];
  isEn: boolean;
  onCreate: (payload: Partial<Rate>) => void;
  onUpdate: (id: number, payload: Partial<Rate>) => void;
  onDelete: (id: number) => void;
}) {
  const [newOrigin, setNewOrigin] = useState('');
  const [newDest, setNewDest] = useState('');
  const [p12, setP12] = useState(50);
  const [p3, setP3] = useState(60);
  const [p4, setP4] = useState(70);
  const [p5, setP5] = useState(80);
  const [p6, setP6] = useState(90);
  const [rtPct, setRtPct] = useState(5);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrigin.trim() || !newDest.trim()) return;
    onCreate({
      origin_label_es: newOrigin.trim(),
      origin_label_en: newOrigin.trim(),
      destination_label_es: newDest.trim(),
      destination_label_en: newDest.trim(),
      price_1_2: p12,
      price_3: p3,
      price_4: p4,
      price_5: p5,
      price_6: p6,
      roundtrip_discount_pct: rtPct,
      hourly_rate: 45,
      group_rate: p6 + 40,
    });
    setNewOrigin('');
    setNewDest('');
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-3xl text-white">
        {isEn ? 'Rates & Routes Manager' : 'Gestión de Tarifas, Pasajeros y Rutas'}
      </h2>

      <form onSubmit={handleAdd} className="bg-[#121215] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="text-xs font-semibold text-[#D4AF37]">
          {isEn ? 'Create New Route Rate' : 'Crear Nueva Ruta y Tarifas por Pasajeros'}
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={newOrigin}
            onChange={(e) => setNewOrigin(e.target.value)}
            placeholder={isEn ? 'Origin (e.g. Albrook Airport (PAC))' : 'Origen (Ej. Aeropuerto de Albrook (PAC))'}
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <input
            type="text"
            required
            value={newDest}
            onChange={(e) => setNewDest(e.target.value)}
            placeholder={isEn ? 'Destination (e.g. Gamboa Rainforest)' : 'Destino (Ej. Gamboa Rainforest Reserve)'}
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs">
          {[
            ['1–2 Pax $', p12, setP12],
            ['3 Pax $', p3, setP3],
            ['4 Pax $', p4, setP4],
            ['5 Pax $', p5, setP5],
            ['6 Pax $', p6, setP6],
            ['Ida/Vuelta %', rtPct, setRtPct],
          ].map(([lbl, val, setter]) => (
            <div key={String(lbl)}>
              <label className="block text-[11px] text-[#B8C0CC] mb-1">{String(lbl)}</label>
              <input
                type="number"
                value={Number(val)}
                onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))}
                className="w-full px-2 py-1.5 bg-[#0A0A0B] border border-white/15 rounded font-mono text-white"
              />
            </div>
          ))}
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg hover:bg-[#F3D16B]"
        >
          <Plus className="w-4 h-4" />
          <span>{isEn ? 'Add Route' : 'Agregar Ruta'}</span>
        </button>
      </form>

      <div className="space-y-3">
        {rates.map((r) => (
          <RateRow key={r.id} rate={r} onSave={(patch) => onUpdate(r.id, patch)} onDelete={() => onDelete(r.id)} />
        ))}
      </div>
    </div>
  );
}

function RateRow({
  rate,
  onSave,
  onDelete,
}: {
  rate: Rate;
  onSave: (patch: Partial<Rate>) => void;
  onDelete: () => void;
}) {
  const [draft, setDraft] = useState(rate);
  return (
    <div className="bg-[#121215] border border-white/10 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-white">
          {draft.origin_label_es} <span className="text-[#D4AF37]">→</span> {draft.destination_label_es}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="px-3 py-1 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded"
          >
            Guardar
          </button>
          <button type="button" onClick={onDelete} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-8 gap-2 text-xs">
        {(
          [
            ['1-2 Pax', 'price_1_2'],
            ['3 Pax', 'price_3'],
            ['4 Pax', 'price_4'],
            ['5 Pax', 'price_5'],
            ['6 Pax', 'price_6'],
            ['Grupo', 'group_rate'],
            ['Por Hora', 'hourly_rate'],
            ['Dto I/V %', 'roundtrip_discount_pct'],
          ] as const
        ).map(([lbl, key]) => (
          <div key={key}>
            <label className="block text-[10px] text-[#B8C0CC] mb-0.5">{lbl}</label>
            <input
              type="number"
              value={draft[key]}
              onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) })}
              className="w-full px-2 py-1 bg-[#0A0A0B] border border-white/15 rounded font-mono text-white"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function HotelsPanel({
  hotels,
  isEn,
  onCreate,
  onUpdate,
  onDelete,
}: {
  hotels: Hotel[];
  isEn: boolean;
  onCreate: (payload: Partial<Hotel>) => void;
  onUpdate: (id: number, payload: Partial<Hotel>) => void;
  onDelete: (id: number) => void;
}) {
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [province, setProvince] = useState('Panamá');
  const [city, setCity] = useState('Ciudad de Panamá');
  const [zone, setZone] = useState('');
  const [address, setAddress] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hotels.filter(
      (h) =>
        !q ||
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.province.toLowerCase().includes(q)
    );
  }, [hotels, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate({ name: name.trim(), province, city, zone, address, category: '4 Estrellas', active: 1 });
    setName('');
    setZone('');
    setAddress('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl text-white">
          {isEn ? `Hotels Directory (${hotels.length})` : `Directorio de Hoteles (${hotels.length})`}
        </h2>
        <button
          type="button"
          onClick={() => exportHotelsExcel(hotels)}
          className="px-3.5 py-2 bg-[#121215] border border-white/15 text-xs font-semibold rounded-lg hover:border-[#D4AF37]"
        >
          {isEn ? 'Export Hotels Excel' : 'Descargar Hoteles Excel'}
        </button>
      </div>

      <form onSubmit={handleAdd} className="bg-[#121215] border border-white/10 rounded-xl p-4 grid sm:grid-cols-6 gap-3">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={isEn ? 'New Hotel Name' : 'Nombre del Hotel'}
          className="sm:col-span-2 px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
        />
        <input
          type="text"
          required
          value={province}
          onChange={(e) => setProvince(e.target.value)}
          placeholder="Provincia"
          className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
        />
        <input
          type="text"
          required
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Ciudad"
          className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
        />
        <input
          type="text"
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          placeholder="Zona"
          className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg hover:bg-[#F3D16B]"
        >
          {isEn ? 'Add Hotel' : 'Agregar Hotel'}
        </button>
      </form>

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={isEn ? 'Filter hotels...' : 'Buscar hotel por nombre, ciudad o provincia...'}
        className="w-full px-4 py-2.5 bg-[#121215] border border-white/15 rounded-lg text-xs text-white"
      />

      <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
        {filtered.slice(0, 100).map((h) => (
          <div
            key={h.id}
            className="bg-[#121215] border border-white/10 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div>
              <div className="font-semibold text-white">{h.name}</div>
              <div className="text-[#B8C0CC]">
                {h.province} · {h.city} {h.zone ? `· ${h.zone}` : ''}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdate(h.id, { ...h, active: h.active ? 0 : 1 })}
                className={`px-2.5 py-1 rounded border text-[11px] font-medium ${
                  h.active ? 'border-emerald-500/40 text-emerald-300' : 'border-white/15 text-[#B8C0CC]'
                }`}
              >
                {h.active ? 'Activo' : 'Inactivo'}
              </button>
              <button
                type="button"
                onClick={() => onDelete(h.id)}
                className="p-1.5 text-red-400 hover:bg-red-500/10 rounded"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DestinationsPanel({
  destinations,
  isEn,
  onUploadImage,
  onCreate,
  onUpdate,
  onDelete,
}: {
  destinations: Destination[];
  isEn: boolean;
  onUploadImage: (file: File) => Promise<string | null>;
  onCreate: (payload: Partial<Destination>) => void;
  onUpdate: (id: number, payload: Partial<Destination>) => void;
  onDelete: (id: number) => void;
}) {
  const [nameEs, setNameEs] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [region, setRegion] = useState('Canal de Panamá');
  const [province, setProvince] = useState('Panamá');
  const [descEs, setDescEs] = useState('');
  const [descEn, setDescEn] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEs.trim()) return;
    onCreate({
      name_es: nameEs.trim(),
      name_en: nameEn.trim() || nameEs.trim(),
      region,
      province,
      description_es: descEs,
      description_en: descEn || descEs,
      image_url: imageUrl,
      active: 1,
    });
    setNameEs('');
    setNameEn('');
    setDescEs('');
    setDescEn('');
    setImageUrl('');
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-3xl text-white">
        {isEn ? 'Tourist Destinations' : 'Administración de Destinos Turísticos'}
      </h2>

      <form onSubmit={handleAdd} className="bg-[#121215] border border-white/10 rounded-xl p-5 space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={nameEs}
            onChange={(e) => setNameEs(e.target.value)}
            placeholder="Nombre en Español"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <input
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Name in English"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder="Región (Ej. Colón)"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <input
            type="text"
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            placeholder="Provincia"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <textarea
            rows={2}
            value={descEs}
            onChange={(e) => setDescEs(e.target.value)}
            placeholder="Descripción en Español"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <textarea
            rows={2}
            value={descEn}
            onChange={(e) => setDescEn(e.target.value)}
            placeholder="Description in English"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="URL de fotografía o subir archivo..."
            className="flex-1 px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/15 rounded-lg text-xs cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Subir Foto</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const u = await onUploadImage(f);
                  if (u) setImageUrl(u);
                }
              }}
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg hover:bg-[#F3D16B]"
          >
            Agregar Destino
          </button>
        </div>
      </form>

      <div className="grid sm:grid-cols-2 gap-3">
        {destinations.map((dest) => (
          <div key={dest.id} className="bg-[#121215] border border-white/10 rounded-xl p-4 flex justify-between gap-3 text-xs">
            <div>
              <div className="text-[#D4AF37]">{dest.region} · {dest.province}</div>
              <div className="font-semibold text-white text-sm mt-0.5">{dest.name_es} / {dest.name_en}</div>
              <p className="text-[#B8C0CC] mt-1 line-clamp-2">{dest.description_es}</p>
            </div>
            <div className="flex flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onUpdate(dest.id, { ...dest, active: dest.active ? 0 : 1 })}
                className="px-2 py-1 border border-white/15 rounded text-[11px]"
              >
                {dest.active ? 'Activo' : 'Oculto'}
              </button>
              <button
                type="button"
                onClick={() => onDelete(dest.id)}
                className="p-1.5 text-red-400 hover:bg-red-500/10 rounded self-end"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ToursPanel({
  tours,
  isEn,
  onUploadImage,
  onCreate,
  onUpdate,
  onDelete,
}: {
  tours: Tour[];
  isEn: boolean;
  onUploadImage: (file: File) => Promise<string | null>;
  onCreate: (payload: Partial<Tour>) => void;
  onUpdate: (id: number, payload: Partial<Tour>) => void;
  onDelete: (id: number) => void;
}) {
  const [titleEs, setTitleEs] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [duration, setDuration] = useState(5);
  const [basePrice, setBasePrice] = useState(120);
  const [extraPax, setExtraPax] = useState(25);
  const [summaryEs, setSummaryEs] = useState('');
  const [itineraryEs, setItineraryEs] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEs.trim()) return;
    onCreate({
      title_es: titleEs,
      title_en: titleEn || titleEs,
      duration_hours: duration,
      base_price_1_2: basePrice,
      extra_passenger_price: extraPax,
      summary_es: summaryEs,
      summary_en: summaryEs,
      itinerary_es: itineraryEs,
      itinerary_en: itineraryEs,
      image_url: imageUrl,
      active: 1,
    });
    setTitleEs('');
    setTitleEn('');
    setSummaryEs('');
    setItineraryEs('');
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-3xl text-white">
        {isEn ? 'Private Tours & Custom Itineraries' : 'Gestión de Tours Privados'}
      </h2>

      <form onSubmit={handleAdd} className="bg-[#121215] border border-white/10 rounded-xl p-5 space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={titleEs}
            onChange={(e) => setTitleEs(e.target.value)}
            placeholder="Título del Tour (ES)"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <input
            type="text"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder="Tour Title (EN)"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
        </div>
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div>
            <label className="text-[#B8C0CC] block mb-1">Horas</label>
            <input
              type="number"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full px-3 py-1.5 bg-[#0A0A0B] border border-white/15 rounded font-mono text-white"
            />
          </div>
          <div>
            <label className="text-[#B8C0CC] block mb-1">Precio 1–2 Pax ($)</label>
            <input
              type="number"
              value={basePrice}
              onChange={(e) => setBasePrice(Number(e.target.value))}
              className="w-full px-3 py-1.5 bg-[#0A0A0B] border border-white/15 rounded font-mono text-white"
            />
          </div>
          <div>
            <label className="text-[#B8C0CC] block mb-1">Pasajero Adicional ($)</label>
            <input
              type="number"
              value={extraPax}
              onChange={(e) => setExtraPax(Number(e.target.value))}
              className="w-full px-3 py-1.5 bg-[#0A0A0B] border border-white/15 rounded font-mono text-white"
            />
          </div>
        </div>
        <textarea
          rows={2}
          value={summaryEs}
          onChange={(e) => setSummaryEs(e.target.value)}
          placeholder="Resumen del tour..."
          className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
        />
        <textarea
          rows={2}
          value={itineraryEs}
          onChange={(e) => setItineraryEs(e.target.value)}
          placeholder="Itinerario paso a paso..."
          className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
        />
        <div className="flex gap-2">
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="URL imagen..."
            className="flex-1 px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/10 rounded-lg text-xs cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Foto</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const u = await onUploadImage(f);
                  if (u) setImageUrl(u);
                }
              }}
            />
          </label>
          <button type="submit" className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg">
            Crear Tour
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {tours.map((tr) => (
          <TourEditorCard
            key={tr.id}
            tour={tr}
            onUploadImage={onUploadImage}
            onSave={(patch) => onUpdate(tr.id, patch)}
            onDelete={() => onDelete(tr.id)}
          />
        ))}
      </div>
    </div>
  );
}

function TourEditorCard({
  tour,
  onUploadImage,
  onSave,
  onDelete,
}: {
  tour: Tour;
  onUploadImage: (f: File) => Promise<string | null>;
  onSave: (patch: Partial<Tour>) => void;
  onDelete: () => void;
}) {
  const [draft, setDraft] = useState(tour);
  return (
    <div className="bg-[#121215] border border-white/10 rounded-xl p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-white text-sm">{draft.title_es}</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="px-3 py-1 bg-[#D4AF37] text-[#0A0A0B] font-bold rounded"
          >
            Guardar Cambios
          </button>
          <button type="button" onClick={onDelete} className="p-1.5 text-red-400">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="grid sm:grid-cols-3 gap-2">
        <div>
          <label className="text-[10px] text-[#B8C0CC]">1–2 Pax ($)</label>
          <input
            type="number"
            value={draft.base_price_1_2}
            onChange={(e) => setDraft({ ...draft, base_price_1_2: Number(e.target.value) })}
            className="w-full px-2 py-1 bg-[#0A0A0B] border border-white/15 rounded font-mono text-white"
          />
        </div>
        <div>
          <label className="text-[10px] text-[#B8C0CC]">Extra Pax ($)</label>
          <input
            type="number"
            value={draft.extra_passenger_price}
            onChange={(e) => setDraft({ ...draft, extra_passenger_price: Number(e.target.value) })}
            className="w-full px-2 py-1 bg-[#0A0A0B] border border-white/15 rounded font-mono text-white"
          />
        </div>
        <div>
          <label className="text-[10px] text-[#B8C0CC]">Duración (h)</label>
          <input
            type="number"
            value={draft.duration_hours}
            onChange={(e) => setDraft({ ...draft, duration_hours: Number(e.target.value) })}
            className="w-full px-2 py-1 bg-[#0A0A0B] border border-white/15 rounded font-mono text-white"
          />
        </div>
      </div>
      <div className="flex gap-2 items-center">
        <input
          type="text"
          value={draft.image_url}
          onChange={(e) => setDraft({ ...draft, image_url: e.target.value })}
          className="flex-1 px-2 py-1 bg-[#0A0A0B] border border-white/15 rounded text-white"
        />
        <label className="px-2.5 py-1 bg-white/10 rounded cursor-pointer">
          Cambiar Foto
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                const u = await onUploadImage(f);
                if (u) setDraft({ ...draft, image_url: u });
              }
            }}
          />
        </label>
      </div>
    </div>
  );
}

function FleetInfraPanel({
  vehicles,
  airports,
  ports,
  isEn,
  onUploadImage,
  onApi,
}: {
  vehicles: Vehicle[];
  airports: Airport[];
  ports: Port[];
  isEn: boolean;
  onUploadImage: (f: File) => Promise<string | null>;
  onApi: (url: string, method: string, body?: unknown) => Promise<unknown>;
}) {
  const [vehName, setVehName] = useState('');
  const [vehPax, setVehPax] = useState(12);
  const [airCode, setAirCode] = useState('');
  const [airName, setAirName] = useState('');
  const [portName, setPortName] = useState('');

  return (
    <div className="space-y-8">
      {/* Vehicles */}
      <div className="space-y-4">
        <h2 className="font-display text-3xl text-white">
          {isEn ? 'Fleet Vehicles' : 'Gestión de Vehículos y Flota'}
        </h2>
        <div className="flex flex-wrap gap-2 bg-[#121215] border border-white/10 rounded-xl p-4">
          <input
            type="text"
            value={vehName}
            onChange={(e) => setVehName(e.target.value)}
            placeholder={isEn ? 'New Vehicle (e.g. Mercedes Sprinter VIP 14 pax)' : 'Nueva unidad (Ej. Van Ejecutiva 12 pasajeros)'}
            className="flex-1 min-w-[220px] px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <input
            type="number"
            value={vehPax}
            onChange={(e) => setVehPax(Number(e.target.value))}
            className="w-24 px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs font-mono text-white"
          />
          <button
            type="button"
            onClick={() => {
              if (!vehName.trim()) return;
              onApi('/api/admin/vehicles', 'POST', { name: vehName, max_passengers: vehPax, max_luggage: vehPax });
              setVehName('');
            }}
            className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg"
          >
            Agregar Vehículo
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {vehicles.map((v) => (
            <div key={v.id} className="bg-[#121215] border border-white/10 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-white text-sm">{v.name}</span>
                <button
                  type="button"
                  onClick={() => onApi(`/api/admin/vehicles/${v.id}`, 'DELETE')}
                  className="text-red-400 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="text-[#B8C0CC]">
                {v.year} · {v.max_passengers} pax · {v.max_luggage} maletas
              </div>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  defaultValue={v.image_url}
                  onBlur={(e) => {
                    if (e.target.value !== v.image_url) {
                      onApi(`/api/admin/vehicles/${v.id}`, 'PUT', { ...v, image_url: e.target.value });
                    }
                  }}
                  className="flex-1 px-2 py-1 bg-[#0A0A0B] border border-white/15 rounded text-white"
                />
                <label className="px-2.5 py-1 bg-white/10 rounded cursor-pointer">
                  Subir Foto
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const u = await onUploadImage(f);
                        if (u) onApi(`/api/admin/vehicles/${v.id}`, 'PUT', { ...v, image_url: u });
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Airports */}
      <div className="space-y-3">
        <h3 className="font-display text-2xl text-white">
          {isEn ? 'Airports' : 'Aeropuertos'} ({airports.length})
        </h3>
        <div className="flex flex-wrap gap-2 bg-[#121215] border border-white/10 rounded-xl p-4">
          <input
            type="text"
            value={airCode}
            onChange={(e) => setAirCode(e.target.value.toUpperCase())}
            placeholder="IATA (PTY)"
            className="w-24 px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs font-mono text-white"
          />
          <input
            type="text"
            value={airName}
            onChange={(e) => setAirName(e.target.value)}
            placeholder="Nombre del aeropuerto"
            className="flex-1 px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <button
            type="button"
            onClick={() => {
              if (!airCode.trim() || !airName.trim()) return;
              onApi('/api/admin/airports', 'POST', { code: airCode, name_es: airName, name_en: airName, city: 'Panamá', province: 'Panamá' });
              setAirCode('');
              setAirName('');
            }}
            className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg"
          >
            Agregar Aeropuerto
          </button>
        </div>
        <div className="grid sm:grid-cols-2 gap-2 text-xs">
          {airports.map((a) => (
            <div key={a.id} className="bg-[#121215] border border-white/10 rounded-lg p-3 flex justify-between items-center">
              <span>
                <strong className="font-mono text-[#D4AF37] mr-2">{a.code}</strong>
                {a.name_es}
              </span>
              <button type="button" onClick={() => onApi(`/api/admin/airports/${a.id}`, 'DELETE')} className="text-red-400">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Ports */}
      <div className="space-y-3">
        <h3 className="font-display text-2xl text-white">
          {isEn ? 'Ports & Cruise Terminals' : 'Puertos y Terminales'} ({ports.length})
        </h3>
        <div className="flex flex-wrap gap-2 bg-[#121215] border border-white/10 rounded-xl p-4">
          <input
            type="text"
            value={portName}
            onChange={(e) => setPortName(e.target.value)}
            placeholder="Nombre del puerto o terminal"
            className="flex-1 px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-xs text-white"
          />
          <button
            type="button"
            onClick={() => {
              if (!portName.trim()) return;
              onApi('/api/admin/ports', 'POST', { name_es: portName, name_en: portName, city: 'Panamá', province: 'Panamá' });
              setPortName('');
            }}
            className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg"
          >
            Agregar Puerto
          </button>
        </div>
        <div className="grid sm:grid-cols-2 gap-2 text-xs">
          {ports.map((p) => (
            <div key={p.id} className="bg-[#121215] border border-white/10 rounded-lg p-3 flex justify-between items-center">
              <span className="inline-flex items-center gap-2">
                <Anchor className="w-3.5 h-3.5 text-[#D4AF37]" />
                {p.name_es}
              </span>
              <button type="button" onClick={() => onApi(`/api/admin/ports/${p.id}`, 'DELETE')} className="text-red-400">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ServicesPromosPanel({
  services,
  promotions,
  isEn,
  onApi,
}: {
  services: ServiceItem[];
  promotions: Promotion[];
  isEn: boolean;
  onApi: (url: string, method: string, body?: unknown) => Promise<unknown>;
}) {
  const [code, setCode] = useState('');
  const [titleEs, setTitleEs] = useState('');
  const [val, setVal] = useState(10);
  const [type, setType] = useState<'percent' | 'fixed'>('percent');

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl text-white mb-4">
          {isEn ? 'Active Services Control' : 'Activar / Desactivar Servicios'}
        </h2>
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          {services.map((srv) => (
            <div key={srv.id} className="bg-[#121215] border border-white/10 rounded-xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-white">{srv.title_es}</div>
                <div className="text-[#B8C0CC] mt-0.5">{srv.title_en}</div>
              </div>
              <button
                type="button"
                onClick={() => onApi(`/api/admin/services/${srv.id}`, 'PUT', { ...srv, active: srv.active ? 0 : 1 })}
                className={`px-3 py-1.5 rounded-lg font-semibold ${
                  srv.active ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-white/5 text-[#B8C0CC]'
                }`}
              >
                {srv.active ? 'Activo' : 'Desactivado'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-display text-2xl text-white">
          {isEn ? 'Promotions & Discount Codes' : 'Administración de Promociones'}
        </h3>
        <div className="bg-[#121215] border border-white/10 rounded-xl p-4 grid sm:grid-cols-5 gap-2 text-xs">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CÓDIGO"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg font-mono text-white"
          />
          <input
            type="text"
            value={titleEs}
            onChange={(e) => setTitleEs(e.target.value)}
            placeholder="Título promoción"
            className="sm:col-span-2 px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
          />
          <div className="flex gap-1">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'percent' | 'fixed')}
              className="px-2 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
            >
              <option value="percent">%</option>
              <option value="fixed">USD $</option>
            </select>
            <input
              type="number"
              value={val}
              onChange={(e) => setVal(Number(e.target.value))}
              className="w-20 px-2 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg font-mono text-white"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!code.trim() || !titleEs.trim()) return;
              onApi('/api/admin/promotions', 'POST', { code, title_es: titleEs, title_en: titleEs, discount_type: type, discount_value: val });
              setCode('');
              setTitleEs('');
            }}
            className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] font-bold rounded-lg"
          >
            Crear Promo
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          {promotions.map((p) => (
            <div key={p.id} className="bg-[#121215] border border-white/10 rounded-xl p-4 flex justify-between items-center">
              <div>
                <div className="font-mono font-bold text-[#F3D16B]">{p.code}</div>
                <div className="text-white">{p.title_es}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onApi(`/api/admin/promotions/${p.id}`, 'PUT', { ...p, active: p.active ? 0 : 1 })}
                  className="px-2.5 py-1 border border-white/15 rounded"
                >
                  {p.active ? 'Activa' : 'Pausada'}
                </button>
                <button type="button" onClick={() => onApi(`/api/admin/promotions/${p.id}`, 'DELETE')} className="text-red-400">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SettingsPanel({
  settings,
  isEn,
  onSave,
}: {
  settings: SiteSettings;
  isEn: boolean;
  onSave: (payload: Partial<SiteSettings>) => void;
}) {
  const [draft, setDraft] = useState(settings);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-3xl text-white">
          {isEn ? 'Texts, Contact, Payments & SEO' : 'Editar Textos, Contacto, Pagos y SEO'}
        </h2>
        <button
          type="submit"
          className="px-5 py-2.5 bg-[#D4AF37] text-[#0A0A0B] text-xs font-bold rounded-lg hover:bg-[#F3D16B]"
        >
          {isEn ? 'Save All Settings' : 'Guardar Configuración'}
        </button>
      </div>

      <div className="bg-[#121215] border border-white/10 rounded-xl p-5 grid sm:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="text-[#B8C0CC] block mb-1">Nombre Comercial</label>
          <input
            type="text"
            value={draft.business_name}
            onChange={(e) => setDraft({ ...draft, business_name: e.target.value })}
            className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
          />
        </div>
        <div>
          <label className="text-[#B8C0CC] block mb-1">WhatsApp</label>
          <input
            type="text"
            value={draft.whatsapp_number}
            onChange={(e) => setDraft({ ...draft, whatsapp_number: e.target.value })}
            className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
          />
        </div>
        <div>
          <label className="text-[#B8C0CC] block mb-1">Correo Electrónico</label>
          <input
            type="email"
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
          />
        </div>
        <div>
          <label className="text-[#B8C0CC] block mb-1">RUC / Dominio</label>
          <input
            type="text"
            value={draft.ruc}
            onChange={(e) => setDraft({ ...draft, ruc: e.target.value })}
            className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
          />
        </div>
        <div>
          <label className="text-[#B8C0CC] block mb-1">Porcentaje Anticipo (%)</label>
          <input
            type="number"
            min={10}
            max={100}
            value={draft.deposit_percent}
            onChange={(e) => setDraft({ ...draft, deposit_percent: Number(e.target.value) })}
            className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg font-mono text-white"
          />
        </div>
        <div>
          <label className="text-[#B8C0CC] block mb-1">URL Pasarela de Pagos (opcional)</label>
          <input
            type="url"
            value={draft.payment_gateway_url}
            onChange={(e) => setDraft({ ...draft, payment_gateway_url: e.target.value })}
            placeholder="https://checkout.pasarela.com/..."
            className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
          />
        </div>
        <div>
          <label className="text-[#B8C0CC] block mb-1">Google Analytics (G-XXXX)</label>
          <input
            type="text"
            value={draft.ga_measurement_id}
            onChange={(e) => setDraft({ ...draft, ga_measurement_id: e.target.value })}
            className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg font-mono text-white"
          />
        </div>
        <div>
          <label className="text-[#B8C0CC] block mb-1">Google Search Console Meta Token</label>
          <input
            type="text"
            value={draft.gsc_verification}
            onChange={(e) => setDraft({ ...draft, gsc_verification: e.target.value })}
            className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg font-mono text-white"
          />
        </div>
      </div>

      <div className="bg-[#121215] border border-white/10 rounded-xl p-5 space-y-4 text-xs">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-[#B8C0CC] block mb-1">Encabezado Hero (Español)</label>
            <input
              type="text"
              value={draft.hero_title_es}
              onChange={(e) => setDraft({ ...draft, hero_title_es: e.target.value })}
              className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
            />
          </div>
          <div>
            <label className="text-[#B8C0CC] block mb-1">Hero Title (English)</label>
            <input
              type="text"
              value={draft.hero_title_en}
              onChange={(e) => setDraft({ ...draft, hero_title_en: e.target.value })}
              className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
            />
          </div>
          <div>
            <label className="text-[#B8C0CC] block mb-1">Subtítulo Hero (Español)</label>
            <textarea
              rows={2}
              value={draft.hero_subtitle_es}
              onChange={(e) => setDraft({ ...draft, hero_subtitle_es: e.target.value })}
              className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
            />
          </div>
          <div>
            <label className="text-[#B8C0CC] block mb-1">Hero Subtitle (English)</label>
            <textarea
              rows={2}
              value={draft.hero_subtitle_en}
              onChange={(e) => setDraft({ ...draft, hero_subtitle_en: e.target.value })}
              className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
            />
          </div>
          <div>
            <label className="text-[#B8C0CC] block mb-1">Nosotros (Español)</label>
            <textarea
              rows={3}
              value={draft.about_body_es}
              onChange={(e) => setDraft({ ...draft, about_body_es: e.target.value })}
              className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
            />
          </div>
          <div>
            <label className="text-[#B8C0CC] block mb-1">About Us (English)</label>
            <textarea
              rows={3}
              value={draft.about_body_en}
              onChange={(e) => setDraft({ ...draft, about_body_en: e.target.value })}
              className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
            />
          </div>
        </div>
      </div>
    </form>
  );
}

function UsersInquiriesPanel({
  users,
  inquiries,
  isEn,
  onApi,
}: {
  users: AdminUser[];
  inquiries: Inquiry[];
  isEn: boolean;
  onApi: (url: string, method: string, body?: unknown) => Promise<unknown>;
}) {
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h2 className="font-display text-3xl text-white">
          {isEn ? 'Admin Users Management' : 'Administración de Usuarios'}
        </h2>
        <div className="bg-[#121215] border border-white/10 rounded-xl p-4 grid sm:grid-cols-5 gap-2 text-xs">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Usuario"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
          />
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nombre"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Correo"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña (mín 6)"
            className="px-3 py-2 bg-[#0A0A0B] border border-white/15 rounded-lg text-white"
          />
          <button
            type="button"
            onClick={() => {
              if (!username.trim() || password.length < 6) return;
              onApi('/api/admin/users', 'POST', { username, full_name: fullName, email, password, role: 'manager' });
              setUsername('');
              setFullName('');
              setEmail('');
              setPassword('');
            }}
            className="px-4 py-2 bg-[#D4AF37] text-[#0A0A0B] font-bold rounded-lg"
          >
            Agregar Usuario
          </button>
        </div>

        <div className="space-y-2 text-xs">
          {users.map((u) => (
            <div key={u.id} className="bg-[#121215] border border-white/10 rounded-lg p-3 flex justify-between items-center">
              <div>
                <span className="font-semibold text-white">{u.full_name}</span>{' '}
                <span className="font-mono text-[#D4AF37]">@{u.username}</span>{' '}
                <span className="text-[#B8C0CC]">· {u.email} · {u.role}</span>
              </div>
              {users.length > 1 && (
                <button
                  type="button"
                  onClick={() => onApi(`/api/admin/users/${u.id}`, 'DELETE')}
                  className="text-red-400 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-display text-2xl text-white">
          {isEn ? 'Contact Form Inquiries' : 'Mensajes de Contacto Recibidos'} ({inquiries.length})
        </h3>
        {inquiries.length === 0 ? (
          <p className="text-xs text-[#B8C0CC]">{isEn ? 'No inquiries yet.' : 'Sin consultas todavía.'}</p>
        ) : (
          <div className="space-y-3 text-xs">
            {inquiries.map((inq) => (
              <div key={inq.id} className="bg-[#121215] border border-white/10 rounded-xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-white">
                    {inq.name} · <span className="text-[#D4AF37]">{inq.email}</span> · {inq.phone}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onApi(`/api/admin/inquiries/${inq.id}`, 'PUT', {
                        status: inq.status === 'nuevo' ? 'respondido' : 'archivado',
                      })
                    }
                    className="px-2.5 py-1 border border-white/15 rounded text-white"
                  >
                    {inq.status}
                  </button>
                </div>
                <p className="text-[#B8C0CC]">{inq.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
