import React, { useRef, useState } from 'react';
import {
  Building2,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  Pill,
  ShoppingCart,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BRAND } from '../config/brand';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Purchase Orders', icon: ShoppingCart },
  { id: 'medicines', label: 'Medicines', icon: Pill },
  { id: 'suppliers', label: 'Suppliers', icon: Building2 },
];

export default function Layout({
  activeTab,
  onTabChange,
  hasSample,
  onClearSample,
  onExportExcel,
  onExportCSV,
  onImportFile,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
      e.target.value = '';
    }
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-gradient-to-b from-slate-900 via-brand-900 to-slate-900 text-white">
      {/* Sidebar Brand Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <div className="flex items-center gap-3 min-w-0">
          {!logoError ? (
            <div className="flex h-10 w-16 shrink-0 items-center justify-center rounded-lg bg-white px-1.5 py-1 shadow-sm">
              <img
                src={BRAND.logoPath}
                alt={BRAND.companyName}
                onError={() => setLogoError(true)}
                className="max-h-8 w-auto object-contain"
              />
            </div>
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-500 font-bold text-white">
              T
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-lg font-bold tracking-tight text-white">
              {BRAND.companyName}
            </div>
            <div className="truncate text-[11px] font-medium text-brand-200">{BRAND.portalName}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTabChange(item.id);
                setMobileOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-brand-500 to-tealbrand-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Data Tools in Sidebar */}
      <div className="border-t border-white/10 p-3 space-y-2">
        <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-brand-200">
          Backup & Data
        </div>
        <button
          type="button"
          onClick={onExportExcel}
          className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20"
        >
          <FileSpreadsheet className="h-4 w-4 text-tealbrand-500" />
          Export All (.xlsx)
        </button>
        <button
          type="button"
          onClick={onExportCSV}
          className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20"
        >
          <Download className="h-4 w-4 text-brand-300" />
          Export POs (.csv)
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20"
        >
          <Upload className="h-4 w-4 text-amber-300" />
          Import Excel / CSV
        </button>
        {hasSample && (
          <button
            type="button"
            onClick={onClearSample}
            className="flex w-full items-center gap-2 rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-2 text-xs font-medium text-rose-100 hover:bg-rose-500/30"
          >
            <Trash2 className="h-4 w-4" />
            Clear sample data
          </button>
        )}
      </div>

      <div className="border-t border-white/10 px-4 py-3 text-[11px] text-slate-400">
        {BRAND.footerText}
      </div>
    </div>
  );

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 shadow-xl no-print">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw]">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              {!logoError && (
                <img
                  src={BRAND.logoPath}
                  alt={BRAND.companyName}
                  onError={() => setLogoError(true)}
                  className="hidden sm:block h-7 w-auto object-contain"
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-brand-700 text-sm sm:text-base truncate">
                    {BRAND.companyName}
                  </span>
                  <span className="text-slate-300">/</span>
                  <h1 className="text-sm sm:text-base font-semibold text-slate-800 truncate">
                    {currentNav?.label || BRAND.portalName}
                  </h1>
                </div>
                <p className="hidden md:block text-xs text-slate-500 truncate">{BRAND.tagline}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasSample && (
              <button
                type="button"
                onClick={onClearSample}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear sample data
              </button>
            )}
            <button
              type="button"
              onClick={onExportExcel}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-tealbrand-600" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5 text-brand-600" />
              Import
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6">{children}</main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white px-6 py-3.5 text-center text-xs text-slate-500 no-print">
          {BRAND.footerText}
        </footer>
      </div>
    </div>
  );
}
