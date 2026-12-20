import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatINR } from '../utils/format';

const PAGE_SIZE = 25;

export default function MedicinesPage({
  medicines,
  onAddMedicine,
  onUpdateMedicine,
  onDeleteMedicine,
  onExportMedicines,
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [missingPriceOnly, setMissingPriceOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    composition: '',
    category: 'Tablets & Capsules',
    packSize: '',
    packingStyle: '',
    mrp: '',
    rate: '',
  });
  const [errors, setErrors] = useState({});

  const categories = useMemo(() => {
    const set = new Set(medicines.map((m) => m.category).filter(Boolean));
    return Array.from(set).sort();
  }, [medicines]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicines.filter((m) => {
      if (categoryFilter !== 'ALL' && m.category !== categoryFilter) return false;
      if (missingPriceOnly && m.mrp !== null && m.rate !== null) return false;
      if (!q) return true;
      return (
        m.name?.toLowerCase().includes(q) ||
        m.composition?.toLowerCase().includes(q) ||
        m.packSize?.toLowerCase().includes(q) ||
        m.packingStyle?.toLowerCase().includes(q)
      );
    });
  }, [medicines, search, categoryFilter, missingPriceOnly]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      composition: '',
      category: categories[0] || 'Tablets & Capsules',
      packSize: '',
      packingStyle: '',
      mrp: '',
      rate: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (med) => {
    setEditing(med);
    setForm({
      name: med.name || '',
      composition: med.composition || '',
      category: med.category || '',
      packSize: med.packSize || '',
      packingStyle: med.packingStyle || '',
      mrp: med.mrp === null || med.mrp === undefined ? '' : String(med.mrp),
      rate: med.rate === null || med.rate === undefined ? '' : String(med.rate),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const nextErr = {};
    if (!form.name.trim()) nextErr.name = 'Product name is required.';
    if (!form.category.trim()) nextErr.category = 'Category is required.';
    if (form.mrp !== '' && (Number.isNaN(Number(form.mrp)) || Number(form.mrp) < 0)) {
      nextErr.mrp = 'Enter a valid non-negative MRP or leave blank.';
    }
    if (form.rate !== '' && (Number.isNaN(Number(form.rate)) || Number(form.rate) < 0)) {
      nextErr.rate = 'Enter a valid non-negative rate or leave blank.';
    }
    setErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    const payload = {
      id: editing ? editing.id : medicines.reduce((max, m) => Math.max(max, Number(m.id) || 0), 0) + 1,
      name: form.name.trim(),
      composition: form.composition ? form.composition : null,
      category: form.category.trim(),
      packSize: form.packSize.trim() || null,
      packingStyle: form.packingStyle.trim() || null,
      mrp: form.mrp === '' ? null : Number(form.mrp),
      rate: form.rate === '' ? null : Number(form.rate),
    };

    if (editing) {
      onUpdateMedicine(payload);
    } else {
      onAddMedicine(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Manage Medicines ({medicines.length})</h2>
          <p className="text-xs text-slate-500">
            Master catalog of medicines with composition, pack variants, MRP and manufacturer rates
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onExportMedicines('xlsx')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-tealbrand-600" />
            Export .xlsx
          </button>
          <button
            type="button"
            onClick={() => onExportMedicines('csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export .csv
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-tealbrand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-brand-700 hover:to-tealbrand-700"
          >
            <Plus className="h-4 w-4" />
            Add Medicine
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12 items-center">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by product name or composition..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="ALL">All Categories ({medicines.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <label className="md:col-span-3 flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={missingPriceOnly}
            onChange={(e) => {
              setMissingPriceOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          Missing MRP / Rate only
        </label>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left w-14">#</th>
                <th className="px-4 py-3 text-left">Product Name</th>
                <th className="px-4 py-3 text-left">Composition</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Pack</th>
                <th className="px-4 py-3 text-right">MRP</th>
                <th className="px-4 py-3 text-right">Rate</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    No medicines match your filter.
                  </td>
                </tr>
              ) : (
                pageItems.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-xs text-slate-400">{m.id}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                      {m.name}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 max-w-md">
                      {m.composition || '—'}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                        {m.category}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                      {m.packSize || '—'} • {m.packingStyle || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap text-slate-700">
                      {m.mrp === null ? (
                        <span className="text-xs text-amber-600">Manual</span>
                      ) : (
                        formatINR(m.mrp)
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap font-semibold text-slate-900">
                      {m.rate === null ? (
                        <span className="text-xs font-medium text-amber-600">Manual</span>
                      ) : (
                        formatINR(m.rate)
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-700"
                          title="Edit medicine"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMedicine(m)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete medicine"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} medicines
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium disabled:opacity-40 hover:bg-slate-100"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="px-2 font-semibold">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium disabled:opacity-40 hover:bg-slate-100"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit Medicine Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-brand-700 px-5 py-3.5 text-white">
              <h3 className="font-bold">{editing ? 'Edit Medicine' : 'Add New Medicine'}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-white/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Composition</label>
                <textarea
                  rows={2}
                  value={form.composition}
                  onChange={(e) => setForm({ ...form, composition: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <input
                    list="med-categories"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  <datalist id="med-categories">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                  {errors.category && <p className="mt-1 text-xs text-rose-600">{errors.category}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pack Size</label>
                  <input
                    type="text"
                    value={form.packSize}
                    onChange={(e) => setForm({ ...form, packSize: e.target.value })}
                    placeholder="e.g. 10*10"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Packing Style
                  </label>
                  <input
                    type="text"
                    value={form.packingStyle}
                    onChange={(e) => setForm({ ...form, packingStyle: e.target.value })}
                    placeholder="e.g. Alu/Alu"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    MRP (₹) <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                    placeholder="Leave blank if N/A"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  {errors.mrp && <p className="mt-1 text-xs text-rose-600">{errors.mrp}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Rate / Price (₹) <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.rate}
                    onChange={(e) => setForm({ ...form, rate: e.target.value })}
                    placeholder="Leave blank if N/A"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  {errors.rate && <p className="mt-1 text-xs text-rose-600">{errors.rate}</p>}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  {editing ? 'Save Changes' : 'Add Medicine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
