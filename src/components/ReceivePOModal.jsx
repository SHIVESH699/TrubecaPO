import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, X } from 'lucide-react';
import { PAYMENT_COLORS, formatINR, getPaymentStatus, todayISO } from '../utils/format';

export default function ReceivePOModal({ po, onSave, onClose }) {
  const [receivedDate, setReceivedDate] = useState(po.receivedDate || todayISO());
  const [invoiceNumber, setInvoiceNumber] = useState(po.invoiceNumber || '');
  const [invoiceDate, setInvoiceDate] = useState(po.invoiceDate || todayISO());
  const [freight, setFreight] = useState(String(po.freight ?? 0));

  const [lines, setLines] = useState(() =>
    (po.items || []).map((it) => ({
      ...it,
      receivedQuantity:
        it.receivedQuantity !== null && it.receivedQuantity !== undefined
          ? String(it.receivedQuantity)
          : String(it.quantity ?? 0),
      actualRate:
        it.actualRate !== null && it.actualRate !== undefined
          ? String(it.actualRate)
          : String(it.rate ?? 0),
      actualMrp:
        it.actualMrp !== null && it.actualMrp !== undefined
          ? String(it.actualMrp)
          : it.mrp !== null && it.mrp !== undefined
          ? String(it.mrp)
          : '',
      batchNumber: it.batchNumber || '',
      expiryDate: it.expiryDate || '',
    }))
  );

  const calculatedFinalBill = useMemo(() => {
    const itemsSum = lines.reduce(
      (sum, it) => sum + (Number(it.receivedQuantity) || 0) * (Number(it.actualRate) || 0),
      0
    );
    return Number((itemsSum + (Number(freight) || 0)).toFixed(2));
  }, [lines, freight]);

  const [manualBillOverride, setManualBillOverride] = useState(
    po.finalBillValue !== null &&
      po.finalBillValue !== undefined &&
      Math.abs(Number(po.finalBillValue) - calculatedFinalBill) > 0.01
  );
  const [finalBillInput, setFinalBillInput] = useState(
    po.finalBillValue !== null && po.finalBillValue !== undefined
      ? String(po.finalBillValue)
      : String(calculatedFinalBill)
  );

  const effectiveFinalBill = manualBillOverride ? Number(finalBillInput) || 0 : calculatedFinalBill;

  const [amountPaid, setAmountPaid] = useState(String(po.amountPaid ?? 0));
  const [paymentDate, setPaymentDate] = useState(po.paymentDate || '');
  const [errors, setErrors] = useState({});

  const paidNum = Number(amountPaid) || 0;
  const balanceDue = Math.max(0, Number((effectiveFinalBill - paidNum).toFixed(2)));
  const payStatus = getPaymentStatus(effectiveFinalBill, paidNum);

  const isPartialReceipt = useMemo(() => {
    return lines.some((it) => (Number(it.receivedQuantity) || 0) < (Number(it.quantity) || 0));
  }, [lines]);

  const [receiptStatus, setReceiptStatus] = useState(() => {
    if (po.status === 'Partially Received' || po.status === 'Received') return po.status;
    return 'auto';
  });

  const resolvedStatus =
    receiptStatus === 'auto' ? (isPartialReceipt ? 'Partially Received' : 'Received') : receiptStatus;

  const updateLine = (idx, patch) => {
    setLines((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const validate = () => {
    const next = {};
    if (!receivedDate) next.receivedDate = 'Received date is required.';
    if (effectiveFinalBill < 0 || Number.isNaN(effectiveFinalBill)) {
      next.finalBill = 'Enter a valid final bill value.';
    }
    if (paidNum < 0) next.amountPaid = 'Amount paid cannot be negative.';
    if (paidNum > 0 && !paymentDate) {
      next.paymentDate = 'Enter payment date when recording a payment.';
    }
    lines.forEach((it, idx) => {
      if (it.receivedQuantity === '' || Number(it.receivedQuantity) < 0) {
        next[`qty_${idx}`] = 'Qty must be 0 or more';
      }
      if (it.actualRate === '' || Number(it.actualRate) < 0) {
        next[`rate_${idx}`] = 'Valid rate required';
      }
    });
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const updatedItems = lines.map((it) => ({
      ...it,
      receivedQuantity: Number(it.receivedQuantity) || 0,
      actualRate: Number(it.actualRate) || 0,
      actualMrp: it.actualMrp === '' ? null : Number(it.actualMrp),
      batchNumber: it.batchNumber.trim(),
      expiryDate: it.expiryDate,
    }));

    const updatedPO = {
      ...po,
      status: resolvedStatus,
      shippedDate: po.shippedDate || receivedDate,
      receivedDate,
      invoiceNumber: invoiceNumber.trim(),
      invoiceDate,
      freight: Number(freight) || 0,
      finalBillValue: Number(effectiveFinalBill.toFixed(2)),
      amountPaid: Number(paidNum.toFixed(2)),
      paymentDate: paidNum > 0 ? paymentDate : '',
      paymentStatus: payStatus,
      items: updatedItems,
    };

    onSave(updatedPO);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 sm:p-4 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-tealbrand-700 to-brand-700 px-6 py-4 text-white">
          <div>
            <h2 className="text-lg font-bold">Receive Order & Track Payment — {po.poNumber}</h2>
            <p className="text-xs text-tealbrand-50">
              Supplier: {po.supplierName} • Differences from ordered quantity or price are highlighted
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Invoice & Receipt Details */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Received Date *
              </label>
              <input
                type="date"
                value={receivedDate}
                onChange={(e) => setReceivedDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
              {errors.receivedDate && <p className="mt-1 text-xs text-rose-600">{errors.receivedDate}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Invoice Number</label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="e.g. INV/2026/0412"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Invoice Date</label>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Receipt Status
              </label>
              <select
                value={receiptStatus}
                onChange={(e) => setReceiptStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="auto">
                  Auto ({isPartialReceipt ? 'Partially Received' : 'Received'})
                </option>
                <option value="Received">Received</option>
                <option value="Partially Received">Partially Received</option>
              </select>
            </div>
          </div>

          {/* Line Items Comparison */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800">Received Quantities, Rates & Batches</h3>
            {lines.map((it, idx) => {
              const ordQty = Number(it.quantity) || 0;
              const recQty = Number(it.receivedQuantity) || 0;
              const qtyDiff = recQty - ordQty;

              const ordRate = Number(it.rate) || 0;
              const actRate = Number(it.actualRate) || 0;
              const rateDiff = Number((actRate - ordRate).toFixed(2));

              const ordMrp = it.mrp !== null && it.mrp !== undefined ? Number(it.mrp) : null;
              const actMrp = it.actualMrp !== '' ? Number(it.actualMrp) : null;
              const mrpChanged = ordMrp !== null && actMrp !== null && Math.abs(actMrp - ordMrp) > 0.001;

              const hasDiff = qtyDiff !== 0 || Math.abs(rateDiff) > 0.001 || mrpChanged;

              return (
                <div
                  key={it.lineId}
                  className={`rounded-xl border p-4 space-y-3 transition-colors ${
                    hasDiff ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {it.name}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({it.packSize} • {it.packingStyle})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">{it.composition}</div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {qtyDiff !== 0 && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            qtyDiff < 0
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-sky-100 text-sky-800 border border-sky-300'
                          }`}
                        >
                          Qty {qtyDiff > 0 ? `+${qtyDiff}` : qtyDiff} packs
                        </span>
                      )}
                      {Math.abs(rateDiff) > 0.001 && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            rateDiff > 0
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          }`}
                        >
                          Rate {rateDiff > 0 ? `+${formatINR(rateDiff)}` : formatINR(rateDiff)}/pack
                        </span>
                      )}
                      {mrpChanged && (
                        <span className="rounded-full bg-indigo-100 border border-indigo-200 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                          MRP changed ({formatINR(ordMrp)} → {formatINR(actMrp)})
                        </span>
                      )}
                      {!hasDiff && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Matches PO
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Rec Qty (Ord: {ordQty})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={it.receivedQuantity}
                        onChange={(e) => updateLine(idx, { receivedQuantity: e.target.value })}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-sm font-semibold focus:outline-none ${
                          qtyDiff < 0
                            ? 'border-amber-400 bg-amber-50 text-amber-900'
                            : qtyDiff > 0
                            ? 'border-sky-400 bg-sky-50 text-sky-900'
                            : 'border-slate-300 bg-white'
                        }`}
                      />
                      {errors[`qty_${idx}`] && (
                        <p className="text-[11px] text-rose-600 mt-0.5">{errors[`qty_${idx}`]}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Actual Rate (Ord: ₹{ordRate})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={it.actualRate}
                        onChange={(e) => updateLine(idx, { actualRate: e.target.value })}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-sm font-semibold focus:outline-none ${
                          rateDiff > 0
                            ? 'border-rose-400 bg-rose-50 text-rose-900'
                            : rateDiff < 0
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                            : 'border-slate-300 bg-white'
                        }`}
                      />
                      {errors[`rate_${idx}`] && (
                        <p className="text-[11px] text-rose-600 mt-0.5">{errors[`rate_${idx}`]}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Actual MRP (Ord: {ordMrp !== null ? `₹${ordMrp}` : '—'})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={it.actualMrp}
                        onChange={(e) => updateLine(idx, { actualMrp: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Batch Number
                      </label>
                      <input
                        type="text"
                        value={it.batchNumber}
                        onChange={(e) => updateLine(idx, { batchNumber: e.target.value })}
                        placeholder="e.g. BT2610A"
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="date"
                        value={it.expiryDate}
                        onChange={(e) => updateLine(idx, { expiryDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                      />
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right">
                      <div className="text-[10px] uppercase text-slate-400">Received Amt</div>
                      <div className="text-sm font-bold text-slate-900">
                        {formatINR(recQty * actRate)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Ord: {formatINR(ordQty * ordRate)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Final Bill & Payment Tracking */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 border-t border-slate-200 pt-5">
            {/* Final Bill Card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <h3 className="text-sm font-bold text-slate-800">Final Bill Calculation</h3>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Original PO Total</span>
                <span className="font-medium text-slate-700">{formatINR(po.totalValue)}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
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
              <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
                <div>
                  <label className="block text-sm font-bold text-slate-900">
                    Final Bill Value (₹)
                  </label>
                  {manualBillOverride && (
                    <button
                      type="button"
                      onClick={() => {
                        setManualBillOverride(false);
                        setFinalBillInput(String(calculatedFinalBill));
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-brand-600 hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset to auto ({formatINR(calculatedFinalBill)})
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={manualBillOverride ? finalBillInput : calculatedFinalBill}
                  onChange={(e) => {
                    setManualBillOverride(true);
                    setFinalBillInput(e.target.value);
                  }}
                  className="w-36 rounded-lg border border-brand-300 bg-white px-2.5 py-1.5 text-right text-base font-bold text-brand-700 focus:border-brand-500 focus:outline-none"
                />
              </div>
              {errors.finalBill && <p className="text-xs text-rose-600">{errors.finalBill}</p>}
              {Math.abs(effectiveFinalBill - (Number(po.totalValue) || 0)) > 0.01 && (
                <div className="rounded-lg bg-amber-100/80 px-3 py-1.5 text-xs font-medium text-amber-900">
                  Bill variance vs PO:{' '}
                  {effectiveFinalBill > po.totalValue ? '+' : ''}
                  {formatINR(effectiveFinalBill - (Number(po.totalValue) || 0))}
                </div>
              )}
            </div>

            {/* Payment Tracking Card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">Payment Tracking</h3>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    PAYMENT_COLORS[payStatus]
                  }`}
                >
                  {payStatus}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Amount Paid (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold focus:border-brand-500 focus:outline-none"
                  />
                  {errors.amountPaid && <p className="text-xs text-rose-600 mt-1">{errors.amountPaid}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  {errors.paymentDate && (
                    <p className="text-xs text-rose-600 mt-1">{errors.paymentDate}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <span className="text-sm font-semibold text-slate-700">Balance Due</span>
                <span
                  className={`text-base font-bold ${
                    balanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {formatINR(balanceDue)}
                </span>
              </div>

              {balanceDue > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAmountPaid(String(effectiveFinalBill));
                    if (!paymentDate) setPaymentDate(todayISO());
                  }}
                  className="w-full rounded-lg border border-emerald-300 bg-emerald-50 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  Mark Fully Paid ({formatINR(effectiveFinalBill)})
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Footer */}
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
            className="rounded-lg bg-gradient-to-r from-tealbrand-600 to-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:from-tealbrand-700 hover:to-brand-700"
          >
            Save Receipt & Payment ({resolvedStatus})
          </button>
        </div>
      </div>
    </div>
  );
}
