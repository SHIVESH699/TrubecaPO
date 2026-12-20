import React, { useMemo, useState } from 'react';
import { AlertCircle, Plus, Trash2, X } from 'lucide-react';
import MedicineSelect from './MedicineSelect';
import { formatINR, generateNextPONumber, todayISO } from '../utils/format';

function createEmptyLine() {
  return {
    lineId: `l-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    medicineId: null,
    name: '',
    composition: '',
    category: '',
    packSize: '',
    packingStyle: '',
    quantity: 1,
    rate: '',
    mrp: '',
    missingPriceHint: false,
  };
}

export default function POFormModal({ existingPO, existingPOs, medicines, suppliers, onSave, onClose }) {
  const isEdit = Boolean(existingPO);

  const [poNumber, setPoNumber] = useState(
    existingPO?.poNumber || generateNextPONumber(existingPOs)
  );
  const [poDate, setPoDate] = useState(existingPO?.poDate || todayISO());
  const [supplierId, setSupplierId] = useState(existingPO?.supplierId || '');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    existingPO?.expectedDeliveryDate || ''
  );
  const [notes, setNotes] = useState(existingPO?.notes || '');
  const [freight, setFreight] = useState(
    existingPO?.freight !== undefined && existingPO?.freight !== null ? String(existingPO.freight) : '0'
  );
  const [items, setItems] = useState(() => {
    if (existingPO?.items?.length) {
      return existingPO.items.map((it) => ({
        ...it,
        quantity: it.quantity ?? 1,
        rate: it.rate === null || it.rate === undefined ? '' : String(it.rate),
        mrp: it.mrp === null || it.mrp === undefined ? '' : String(it.mrp),
        missingPriceHint: false,
      }));
    }
    return [createEmptyLine()];
  });
  const [errors, setErrors] = useState({});

  const subtotal = useMemo(
    () =>
      items.reduce((sum, it) => {
        const q = Number(it.quantity) || 0;
        const r = Number(it.rate) || 0;
        return sum + q * r;
      }, 0),
    [items]
  );

  const freightNum = Number(freight) || 0;
  const totalValue = subtotal + freightNum;

  const updateLine = (idx, patch) => {
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const handleSelectMedicine = (idx, med) => {
    updateLine(idx, {
      medicineId: med.id,
      name: med.name,
      composition: med.composition || '',
      category: med.category || '',
      packSize: med.packSize || '',
      packingStyle: med.packingStyle || '',
      rate: med.rate === null || med.rate === undefined ? '' : String(med.rate),
      mrp: med.mrp === null || med.mrp === undefined ? '' : String(med.mrp),
      missingPriceHint: med.rate === null || med.mrp === null,
    });
  };

  const validate = () => {
    const nextErrors = {};
    if (!poNumber.trim()) {
      nextErrors.poNumber = 'PO number is required.';
    } else {
      const dup = existingPOs.find(
        (p) =>
          p.poNumber.toLowerCase() === poNumber.trim().toLowerCase() &&
          (!existingPO || p.id !== existingPO.id)
      );
      if (dup) nextErrors.poNumber = 'This PO number already exists.';
    }
    if (!poDate) nextErrors.poDate = 'PO date is required.';
    if (!supplierId) nextErrors.supplierId = 'Please select a supplier.';
    if (expectedDeliveryDate && poDate && expectedDeliveryDate < poDate) {
      nextErrors.expectedDeliveryDate = 'Expected delivery cannot be earlier than PO date.';
    }
    if (freight !== '' && (Number.isNaN(Number(freight)) || Number(freight) < 0)) {
      nextErrors.freight = 'Freight must be 0 or a positive number.';
    }

    const lineErrors = {};
    if (items.length === 0) {
      nextErrors.items = 'Add at least one medicine line item.';
    } else {
      items.forEach((it, idx) => {
        const rowErr = [];
        if (!it.name.trim()) rowErr.push('Select a medicine');
        if (!it.quantity || Number(it.quantity) <= 0) rowErr.push('Quantity must be > 0');
        if (it.rate === '' || Number.isNaN(Number(it.rate)) || Number(it.rate) < 0) {
          rowErr.push('Enter a valid rate');
        }
        if (it.mrp !== '' && (Number.isNaN(Number(it.mrp)) || Number(it.mrp) < 0)) {
          rowErr.push('Invalid MRP');
        }
        if (rowErr.length) lineErrors[idx] = rowErr.join(' • ');
      });
    }
    if (Object.keys(lineErrors).length) nextErrors.lineErrors = lineErrors;

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const supplier = suppliers.find((s) => s.id === supplierId);
    const cleanedItems = items.map((it) => {
      const qty = Number(it.quantity) || 0;
      const rate = Number(it.rate) || 0;
      const mrp = it.mrp === '' ? null : Number(it.mrp);
      return {
        lineId: it.lineId,
        medicineId: it.medicineId,
        name: it.name.trim(),
        composition: it.composition,
        category: it.category,
        packSize: it.packSize,
        packingStyle: it.packingStyle,
        quantity: qty,
        rate,
        mrp,
        lineTotal: Number((qty * rate).toFixed(2)),
        receivedQuantity: it.receivedQuantity ?? null,
        actualRate: it.actualRate ?? null,
        actualMrp: it.actualMrp ?? null,
        batchNumber: it.batchNumber || '',
        expiryDate: it.expiryDate || '',
      };
    });

    const payload = {
      ...(existingPO || {}),
      id: existingPO?.id || `po-${Date.now()}`,
      poNumber: poNumber.trim(),
      poDate,
      supplierId,
      supplierName: supplier ? supplier.name : existingPO?.supplierName || '',
      expectedDeliveryDate,
      notes: notes.trim(),
      freight: Number(freightNum.toFixed(2)),
      subtotal: Number(subtotal.toFixed(2)),
      totalValue: Number(totalValue.toFixed(2)),
      status: existingPO?.status || 'Ordered',
      shippedDate: existingPO?.shippedDate || '',
      receivedDate: existingPO?.receivedDate || '',
      invoiceNumber: existingPO?.invoiceNumber || '',
      invoiceDate: existingPO?.invoiceDate || '',
      finalBillValue: existingPO?.finalBillValue ?? null,
      amountPaid: existingPO?.amountPaid ?? 0,
      paymentDate: existingPO?.paymentDate || '',
      paymentStatus: existingPO?.paymentStatus || 'Unpaid',
      items: cleanedItems,
    };

    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 sm:p-4 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-brand-700 to-tealbrand-700 px-6 py-4 text-white">
          <div>
            <h2 className="text-lg font-bold">
              {isEdit ? `Edit Purchase Order — ${existingPO.poNumber}` : 'New Purchase Order'}
            </h2>
            <p className="text-xs text-brand-100">
              All auto-filled prices and details remain editable. Direct net pricing — enter rates and freight directly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Top Metadata */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                PO Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm font-medium focus:outline-none ${
                  errors.poNumber ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-brand-500'
                }`}
              />
              {errors.poNumber && <p className="mt-1 text-xs text-rose-600">{errors.poNumber}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                PO Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={poDate}
                onChange={(e) => setPoDate(e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${
                  errors.poDate ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-brand-500'
                }`}
              />
              {errors.poDate && <p className="mt-1 text-xs text-rose-600">{errors.poDate}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supplier / Manufacturer <span className="text-rose-500">*</span>
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className={`w-full rounded-lg border bg-white px-3 py-2 text-sm focus:outline-none ${
                  errors.supplierId ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-brand-500'
                }`}
              >
                <option value="">Select supplier...</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {errors.supplierId && <p className="mt-1 text-xs text-rose-600">{errors.supplierId}</p>}
              {suppliers.length === 0 && (
                <p className="mt-1 text-xs text-amber-700">
                  No suppliers yet. Add one in the Suppliers screen first.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expected Delivery Date
              </label>
              <input
                type="date"
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${
                  errors.expectedDeliveryDate
                    ? 'border-rose-400 bg-rose-50'
                    : 'border-slate-300 focus:border-brand-500'
                }`}
              />
              {errors.expectedDeliveryDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.expectedDeliveryDate}</p>
              )}
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Medicine Line Items</h3>
                <p className="text-xs text-slate-500">
                  Search by product name or composition, filter by category, and adjust rates as needed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, createEmptyLine()])}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 border border-brand-200 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
              >
                <Plus className="h-4 w-4" />
                Add Medicine Row
              </button>
            </div>

            {errors.items && (
              <div className="flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {errors.items}
              </div>
            )}

            <div className="space-y-3">
              {items.map((item, idx) => {
                const lineTotal = (Number(item.quantity) || 0) * (Number(item.rate) || 0);
                const rowError = errors.lineErrors?.[idx];
                return (
                  <div
                    key={item.lineId}
                    className={`rounded-xl border p-4 space-y-3 ${
                      rowError ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200 bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                          Item #{idx + 1} — Medicine (Name | Pack Size | Packing Style)
                        </label>
                        <MedicineSelect
                          medicines={medicines}
                          selectedId={item.medicineId}
                          valueLabel={
                            item.name
                              ? `${item.name} | ${item.packSize || '-'} | ${item.packingStyle || '-'}`
                              : ''
                          }
                          onSelect={(med) => handleSelectMedicine(idx, med)}
                        />
                      </div>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="mt-5 rounded-lg p-2 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                          title="Remove row"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {item.missingPriceHint && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs text-amber-800">
                        Price not listed in master list for this item — please enter Rate / MRP manually.
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Composition (editable)
                        </label>
                        <input
                          type="text"
                          value={item.composition}
                          onChange={(e) => updateLine(idx, { composition: e.target.value })}
                          placeholder="Auto-filled on medicine selection"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Pack Size
                        </label>
                        <input
                          type="text"
                          value={item.packSize}
                          onChange={(e) => updateLine(idx, { packSize: e.target.value })}
                          placeholder="e.g. 10*10"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Packing Style
                        </label>
                        <input
                          type="text"
                          value={item.packingStyle}
                          onChange={(e) => updateLine(idx, { packingStyle: e.target.value })}
                          placeholder="e.g. Alu/Alu"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 items-end">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Quantity (Packs) *
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={item.quantity}
                          onChange={(e) => updateLine(idx, { quantity: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Rate / Pack (₹) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.rate}
                          onChange={(e) => updateLine(idx, { rate: e.target.value })}
                          placeholder="Enter rate"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          MRP / Pack (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.mrp}
                          onChange={(e) => updateLine(idx, { mrp: e.target.value })}
                          placeholder="Enter MRP"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-right">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          Line Total
                        </div>
                        <div className="text-sm font-bold text-brand-700">{formatINR(lineTotal)}</div>
                      </div>
                    </div>

                    {rowError && <p className="text-xs font-medium text-rose-600">{rowError}</p>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Notes & Totals */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 pt-2 border-t border-slate-200">
            <div className="lg:col-span-7">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Order Notes / Special Instructions
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Shelf-life requirements, packing instructions, dispatch preference..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Items Subtotal</span>
                <span className="font-semibold text-slate-900">{formatINR(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm">
                <label className="text-slate-600">Freight / Transport (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={freight}
                  onChange={(e) => setFreight(e.target.value)}
                  className="w-32 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-right text-sm font-medium focus:border-brand-500 focus:outline-none"
                />
              </div>
              {errors.freight && <p className="text-xs text-rose-600">{errors.freight}</p>}
              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <span className="text-sm font-bold text-slate-800">Total Bill Value</span>
                <span className="text-lg font-bold text-brand-700">{formatINR(totalValue)}</span>
              </div>
            </div>
          </div>
        </form>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-lg bg-gradient-to-r from-brand-600 to-tealbrand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:from-brand-700 hover:to-tealbrand-700"
          >
            {isEdit ? 'Save Changes' : 'Create Purchase Order'}
          </button>
        </div>
      </div>
    </div>
  );
}
