import * as XLSX from 'xlsx';
import { getEffectivePOValue, getPaymentStatus, todayISO } from './format';

export function exportAllToExcel({ pos, medicines, suppliers }) {
  const wb = XLSX.utils.book_new();

  const poRows = pos.map((po) => {
    const effective = getEffectivePOValue(po);
    const paid = Number(po.amountPaid) || 0;
    return {
      'PO Number': po.poNumber,
      'PO Date': po.poDate,
      Supplier: po.supplierName,
      'Expected Delivery': po.expectedDeliveryDate || '',
      Status: po.status,
      'Shipped Date': po.shippedDate || '',
      'Received Date': po.receivedDate || '',
      'Invoice Number': po.invoiceNumber || '',
      'Invoice Date': po.invoiceDate || '',
      'Items Subtotal (Rs)': po.subtotal ?? 0,
      'Freight (Rs)': po.freight ?? 0,
      'Ordered Total (Rs)': po.totalValue ?? 0,
      'Final Bill Value (Rs)': po.finalBillValue ?? '',
      'Amount Paid (Rs)': paid,
      'Balance Due (Rs)': Math.max(0, effective - paid),
      'Payment Date': po.paymentDate || '',
      'Payment Status': getPaymentStatus(effective, paid),
      Notes: po.notes || '',
    };
  });

  const itemRows = [];
  for (const po of pos) {
    for (const item of po.items || []) {
      itemRows.push({
        'PO Number': po.poNumber,
        'Medicine ID': item.medicineId ?? '',
        'Product Name': item.name,
        Composition: item.composition || '',
        Category: item.category || '',
        'Pack Size': item.packSize || '',
        'Packing Style': item.packingStyle || '',
        'Ordered Qty': item.quantity ?? 0,
        'Ordered Rate (Rs)': item.rate ?? 0,
        'Ordered MRP (Rs)': item.mrp ?? '',
        'Ordered Line Total (Rs)': item.lineTotal ?? 0,
        'Received Qty': item.receivedQuantity ?? '',
        'Actual Rate (Rs)': item.actualRate ?? '',
        'Actual MRP (Rs)': item.actualMrp ?? '',
        'Batch Number': item.batchNumber || '',
        'Expiry Date': item.expiryDate || '',
      });
    }
  }

  const medRows = medicines.map((m) => ({
    'S.No': m.id,
    'Product Name': m.name,
    Composition: m.composition ?? '',
    Category: m.category ?? '',
    'Pack Size': m.packSize ?? '',
    'Packing Style': m.packingStyle ?? '',
    'MRP (Rs)': m.mrp ?? '',
    'Rate / Price (Rs)': m.rate ?? '',
  }));

  const supRows = suppliers.map((s) => ({
    ID: s.id,
    'Supplier Name': s.name,
    'Contact Person': s.contactPerson || '',
    Phone: s.phone || '',
    Email: s.email || '',
    Address: s.address || '',
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(poRows), 'Purchase Orders');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(itemRows), 'PO Line Items');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(medRows), 'Medicines');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(supRows), 'Suppliers');

  XLSX.writeFile(wb, `Trubeca_PO_Portal_Backup_${todayISO()}.xlsx`);
}

export function exportPOsToCSV(pos) {
  const rows = pos.map((po) => {
    const effective = getEffectivePOValue(po);
    const paid = Number(po.amountPaid) || 0;
    return {
      'PO Number': po.poNumber,
      'PO Date': po.poDate,
      Supplier: po.supplierName,
      'Expected Delivery': po.expectedDeliveryDate || '',
      Status: po.status,
      'Shipped Date': po.shippedDate || '',
      'Received Date': po.receivedDate || '',
      'Invoice Number': po.invoiceNumber || '',
      'Freight (Rs)': po.freight ?? 0,
      'Ordered Total (Rs)': po.totalValue ?? 0,
      'Final Bill Value (Rs)': po.finalBillValue ?? '',
      'Amount Paid (Rs)': paid,
      'Balance Due (Rs)': Math.max(0, effective - paid),
      'Payment Status': getPaymentStatus(effective, paid),
      Notes: po.notes || '',
    };
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  downloadTextFile(csv, `Trubeca_Purchase_Orders_${todayISO()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportMedicinesToFile(medicines, format = 'xlsx') {
  const rows = medicines.map((m) => ({
    'S.No': m.id,
    'Product Name': m.name,
    Composition: m.composition ?? '',
    Category: m.category ?? '',
    'Pack Size': m.packSize ?? '',
    'Packing Style': m.packingStyle ?? '',
    'MRP (Rs)': m.mrp ?? '',
    'Rate / Price (Rs)': m.rate ?? '',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  if (format === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(ws);
    downloadTextFile(csv, `Trubeca_Medicines_${todayISO()}.csv`, 'text/csv;charset=utf-8;');
  } else {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Medicines');
    XLSX.writeFile(wb, `Trubeca_Medicines_${todayISO()}.xlsx`);
  }
}

function downloadTextFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function parseNullableNumber(val) {
  if (val === '' || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
}

export async function importDataFromFile(file, existing) {
  const data = await file.arrayBuffer();
  const wb = XLSX.read(data, { type: 'array' });
  const sheetNames = wb.SheetNames;

  let importedPOs = null;
  let importedSuppliers = null;
  let importedMedicines = null;
  const summary = [];

  // Full backup workbook
  if (sheetNames.includes('Suppliers')) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets['Suppliers'], { defval: '' });
    if (rows.length > 0) {
      importedSuppliers = rows
        .filter((r) => r['Supplier Name'] || r.name)
        .map((r, idx) => ({
          id: String(r.ID || r.id || `sup-imp-${Date.now()}-${idx}`),
          name: String(r['Supplier Name'] || r.name).trim(),
          contactPerson: String(r['Contact Person'] || r.contactPerson || '').trim(),
          phone: String(r.Phone || r.phone || '').trim(),
          email: String(r.Email || r.email || '').trim(),
          address: String(r.Address || r.address || '').trim(),
        }));
      summary.push(`${importedSuppliers.length} suppliers`);
    }
  }

  if (sheetNames.includes('Medicines')) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets['Medicines'], { defval: '' });
    if (rows.length > 0) {
      importedMedicines = rows
        .filter((r) => r['Product Name'] || r.name)
        .map((r, idx) => ({
          id: parseNullableNumber(r['S.No'] ?? r.id) ?? idx + 1,
          name: String(r['Product Name'] || r.name).trim(),
          composition: r.Composition || r.composition ? String(r.Composition ?? r.composition) : null,
          category: String(r.Category || r.category || 'Other').trim(),
          packSize: r['Pack Size'] || r.packSize ? String(r['Pack Size'] ?? r.packSize).trim() : null,
          packingStyle:
            r['Packing Style'] || r.packingStyle ? String(r['Packing Style'] ?? r.packingStyle).trim() : null,
          mrp: parseNullableNumber(r['MRP (Rs)'] ?? r.mrp),
          rate: parseNullableNumber(r['Rate / Price (Rs)'] ?? r.rate),
        }));
      summary.push(`${importedMedicines.length} medicines`);
    }
  }

  if (sheetNames.includes('Purchase Orders')) {
    const poRows = XLSX.utils.sheet_to_json(wb.Sheets['Purchase Orders'], { defval: '' });
    const lineRows = sheetNames.includes('PO Line Items')
      ? XLSX.utils.sheet_to_json(wb.Sheets['PO Line Items'], { defval: '' })
      : [];

    const suppliersList = importedSuppliers || existing.suppliers;
    const byPO = {};
    lineRows.forEach((lr, idx) => {
      const key = String(lr['PO Number'] || '').trim();
      if (!key) return;
      if (!byPO[key]) byPO[key] = [];
      const qty = Number(lr['Ordered Qty']) || 0;
      const rate = Number(lr['Ordered Rate (Rs)']) || 0;
      byPO[key].push({
        lineId: `imp-l-${Date.now()}-${idx}`,
        medicineId: parseNullableNumber(lr['Medicine ID']),
        name: String(lr['Product Name'] || '').trim(),
        composition: String(lr.Composition || ''),
        category: String(lr.Category || ''),
        packSize: String(lr['Pack Size'] || ''),
        packingStyle: String(lr['Packing Style'] || ''),
        quantity: qty,
        rate,
        mrp: parseNullableNumber(lr['Ordered MRP (Rs)']),
        lineTotal: Number(lr['Ordered Line Total (Rs)']) || qty * rate,
        receivedQuantity: parseNullableNumber(lr['Received Qty']),
        actualRate: parseNullableNumber(lr['Actual Rate (Rs)']),
        actualMrp: parseNullableNumber(lr['Actual MRP (Rs)']),
        batchNumber: String(lr['Batch Number'] || ''),
        expiryDate: String(lr['Expiry Date'] || ''),
      });
    });

    importedPOs = poRows
      .filter((r) => r['PO Number'])
      .map((r, idx) => {
        const poNum = String(r['PO Number']).trim();
        const supName = String(r.Supplier || '').trim();
        const matchedSup = suppliersList.find((s) => s.name.toLowerCase() === supName.toLowerCase());
        const items = byPO[poNum] || [];
        const subtotal = Number(r['Items Subtotal (Rs)']) || items.reduce((s, it) => s + (Number(it.lineTotal) || 0), 0);
        const freight = Number(r['Freight (Rs)']) || 0;
        const totalValue = Number(r['Ordered Total (Rs)']) || subtotal + freight;
        const finalBillValue = parseNullableNumber(r['Final Bill Value (Rs)']);
        const amountPaid = Number(r['Amount Paid (Rs)']) || 0;
        const effective = finalBillValue !== null ? finalBillValue : totalValue;
        return {
          id: `po-imp-${Date.now()}-${idx}`,
          poNumber: poNum,
          poDate: String(r['PO Date'] || todayISO()),
          supplierId: matchedSup ? matchedSup.id : '',
          supplierName: supName,
          expectedDeliveryDate: String(r['Expected Delivery'] || ''),
          status: String(r.Status || 'Ordered'),
          shippedDate: String(r['Shipped Date'] || ''),
          receivedDate: String(r['Received Date'] || ''),
          invoiceNumber: String(r['Invoice Number'] || ''),
          invoiceDate: String(r['Invoice Date'] || ''),
          freight,
          subtotal,
          totalValue,
          finalBillValue,
          amountPaid,
          paymentDate: String(r['Payment Date'] || ''),
          paymentStatus: getPaymentStatus(effective, amountPaid),
          notes: String(r.Notes || ''),
          items,
        };
      });
    summary.push(`${importedPOs.length} purchase orders`);
  }

  // Fallback: single-sheet CSV or Excel (Medicines list or PO CSV)
  if (!importedPOs && !importedMedicines && !importedSuppliers && sheetNames.length > 0) {
    const firstRows = XLSX.utils.sheet_to_json(wb.Sheets[sheetNames[0]], { defval: '' });
    if (firstRows.length === 0) {
      throw new Error('The uploaded file contains no rows.');
    }
    const cols = Object.keys(firstRows[0]);
    if (cols.includes('Product Name') || cols.includes('name')) {
      importedMedicines = firstRows
        .filter((r) => r['Product Name'] || r.name)
        .map((r, idx) => ({
          id: parseNullableNumber(r['S.No'] ?? r.id) ?? idx + 1,
          name: String(r['Product Name'] || r.name).trim(),
          composition: r.Composition || r.composition ? String(r.Composition ?? r.composition) : null,
          category: String(r.Category || r.category || 'Other').trim(),
          packSize: r['Pack Size'] || r.packSize ? String(r['Pack Size'] ?? r.packSize).trim() : null,
          packingStyle:
            r['Packing Style'] || r.packingStyle ? String(r['Packing Style'] ?? r.packingStyle).trim() : null,
          mrp: parseNullableNumber(r['MRP (Rs)'] ?? r.mrp),
          rate: parseNullableNumber(r['Rate / Price (Rs)'] ?? r.rate),
        }));
      summary.push(`${importedMedicines.length} medicines`);
    } else if (cols.includes('PO Number')) {
      importedPOs = firstRows
        .filter((r) => r['PO Number'])
        .map((r, idx) => {
          const totalValue = Number(r['Ordered Total (Rs)']) || 0;
          const finalBillValue = parseNullableNumber(r['Final Bill Value (Rs)']);
          const amountPaid = Number(r['Amount Paid (Rs)']) || 0;
          const effective = finalBillValue !== null ? finalBillValue : totalValue;
          return {
            id: `po-csv-${Date.now()}-${idx}`,
            poNumber: String(r['PO Number']).trim(),
            poDate: String(r['PO Date'] || todayISO()),
            supplierId: '',
            supplierName: String(r.Supplier || '').trim(),
            expectedDeliveryDate: String(r['Expected Delivery'] || ''),
            status: String(r.Status || 'Ordered'),
            shippedDate: String(r['Shipped Date'] || ''),
            receivedDate: String(r['Received Date'] || ''),
            invoiceNumber: String(r['Invoice Number'] || ''),
            invoiceDate: '',
            freight: Number(r['Freight (Rs)']) || 0,
            subtotal: totalValue - (Number(r['Freight (Rs)']) || 0),
            totalValue,
            finalBillValue,
            amountPaid,
            paymentDate: '',
            paymentStatus: getPaymentStatus(effective, amountPaid),
            notes: String(r.Notes || ''),
            items: [],
          };
        });
      summary.push(`${importedPOs.length} purchase orders`);
    } else {
      throw new Error('Unrecognized columns. Please upload a Trubeca™ Excel backup or Medicines/PO CSV file.');
    }
  }

  return { importedPOs, importedSuppliers, importedMedicines, summary: summary.join(', ') };
}
