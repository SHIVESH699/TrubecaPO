import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { BRAND } from './config/brand';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import PurchaseOrders from './components/PurchaseOrders';
import POFormModal from './components/POFormModal';
import ReceivePOModal from './components/ReceivePOModal';
import POViewModal from './components/POViewModal';
import MedicinesPage from './components/MedicinesPage';
import SuppliersPage from './components/SuppliersPage';
import ConfirmModal from './components/ConfirmModal';
import {
  hasSampleData,
  loadInitialData,
  markSampleCleared,
  saveMedicines,
  savePOs,
  saveSuppliers,
} from './utils/storage';
import {
  exportAllToExcel,
  exportMedicinesToFile,
  exportPOsToCSV,
  importDataFromFile,
} from './utils/exportImport';
import { downloadPOPdf } from './utils/pdfGenerator';
import { todayISO } from './utils/format';

export default function App() {
  const [initial] = useState(() => loadInitialData());
  const [pos, setPos] = useState(initial.pos);
  const [medicines, setMedicines] = useState(initial.medicines);
  const [suppliers, setSuppliers] = useState(initial.suppliers);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [poFormOpen, setPoFormOpen] = useState(false);
  const [editingPO, setEditingPO] = useState(null);
  const [receivingPO, setReceivingPO] = useState(null);
  const [viewingPO, setViewingPO] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.title = BRAND.browserTitle;
  }, []);

  useEffect(() => {
    savePOs(pos);
  }, [pos]);

  useEffect(() => {
    saveMedicines(medicines);
  }, [medicines]);

  useEffect(() => {
    saveSuppliers(suppliers);
  }, [suppliers]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // PO handlers
  const handleSavePO = (savedPO) => {
    setPos((prev) => {
      const exists = prev.some((p) => p.id === savedPO.id);
      return exists ? prev.map((p) => (p.id === savedPO.id ? savedPO : p)) : [savedPO, ...prev];
    });
    setPoFormOpen(false);
    setEditingPO(null);
    showToast(`Purchase Order ${savedPO.poNumber} saved.`);
  };

  const handleSaveReceipt = (updatedPO) => {
    setPos((prev) => prev.map((p) => (p.id === updatedPO.id ? updatedPO : p)));
    if (viewingPO?.id === updatedPO.id) setViewingPO(updatedPO);
    setReceivingPO(null);
    showToast(`Receipt & payment updated for ${updatedPO.poNumber}.`);
  };

  const handleQuickStatus = (po, nextStatus) => {
    const apply = () => {
      const updated = {
        ...po,
        status: nextStatus,
        shippedDate: nextStatus === 'Shipped' ? po.shippedDate || todayISO() : po.shippedDate,
      };
      setPos((prev) => prev.map((p) => (p.id === po.id ? updated : p)));
      showToast(`${po.poNumber} marked as ${nextStatus}.`);
    };

    if (nextStatus === 'Cancelled') {
      setConfirmState({
        open: true,
        title: `Cancel ${po.poNumber}?`,
        message: 'This purchase order will be marked as Cancelled and excluded from active spend totals.',
        confirmLabel: 'Yes, Cancel PO',
        confirmVariant: 'danger',
        onConfirm: () => {
          apply();
          setConfirmState({ open: false });
        },
      });
    } else {
      apply();
    }
  };

  const handleDeletePO = (po) => {
    setConfirmState({
      open: true,
      title: `Delete ${po.poNumber}?`,
      message: 'This action permanently deletes the purchase order and cannot be undone.',
      confirmLabel: 'Delete PO',
      confirmVariant: 'danger',
      onConfirm: () => {
        setPos((prev) => prev.filter((p) => p.id !== po.id));
        setConfirmState({ open: false });
        showToast(`${po.poNumber} deleted.`);
      },
    });
  };

  const handleDownloadPDF = (po) => {
    const sup = suppliers.find((s) => s.id === po.supplierId || s.name === po.supplierName);
    downloadPOPdf(po, sup);
  };

  // Medicine handlers
  const handleAddMedicine = (med) => {
    setMedicines((prev) => [...prev, med]);
    showToast(`${med.name} added to master list.`);
  };

  const handleUpdateMedicine = (med) => {
    setMedicines((prev) => prev.map((m) => (m.id === med.id ? med : m)));
    showToast(`${med.name} updated.`);
  };

  const handleDeleteMedicine = (med) => {
    setConfirmState({
      open: true,
      title: `Delete ${med.name}?`,
      message: `Remove "${med.name} | ${med.packSize || '-'} | ${med.packingStyle || '-'}" from the medicine master list? Existing POs will not be affected.`,
      confirmLabel: 'Delete Medicine',
      confirmVariant: 'danger',
      onConfirm: () => {
        setMedicines((prev) => prev.filter((m) => m.id !== med.id));
        setConfirmState({ open: false });
        showToast(`${med.name} deleted.`);
      },
    });
  };

  // Supplier handlers
  const handleAddSupplier = (sup) => {
    setSuppliers((prev) => [...prev, sup]);
    showToast(`Supplier ${sup.name} added.`);
  };

  const handleUpdateSupplier = (sup) => {
    setSuppliers((prev) => prev.map((s) => (s.id === sup.id ? sup : s)));
    setPos((prev) =>
      prev.map((p) => (p.supplierId === sup.id ? { ...p, supplierName: sup.name } : p))
    );
    showToast(`Supplier ${sup.name} updated.`);
  };

  const handleDeleteSupplier = (sup) => {
    setConfirmState({
      open: true,
      title: `Delete ${sup.name}?`,
      message: 'Remove this supplier from your directory? Existing purchase orders will keep the supplier name.',
      confirmLabel: 'Delete Supplier',
      confirmVariant: 'danger',
      onConfirm: () => {
        setSuppliers((prev) => prev.filter((s) => s.id !== sup.id));
        setConfirmState({ open: false });
        showToast(`Supplier ${sup.name} deleted.`);
      },
    });
  };

  // Sample data clear
  const handleClearSample = () => {
    setConfirmState({
      open: true,
      title: 'Clear all sample data?',
      message:
        'This will remove the 3 sample purchase orders and 2 sample suppliers. Your 194-medicine master list and any real orders/suppliers you added will be preserved.',
      confirmLabel: 'Clear Sample Data',
      confirmVariant: 'warning',
      onConfirm: () => {
        setPos((prev) => prev.filter((p) => !p.isSample));
        setSuppliers((prev) => prev.filter((s) => !s.isSample));
        markSampleCleared();
        setConfirmState({ open: false });
        showToast('Sample data cleared.');
      },
    });
  };

  // Import Excel / CSV
  const handleImportFile = async (file) => {
    try {
      const result = await importDataFromFile(file, { pos, medicines, suppliers });
      if (result.importedSuppliers) setSuppliers(result.importedSuppliers);
      if (result.importedMedicines) setMedicines(result.importedMedicines);
      if (result.importedPOs) setPos(result.importedPOs);
      showToast(`Imported: ${result.summary}`);
    } catch (err) {
      showToast(err.message || 'Failed to import file.', 'error');
    }
  };

  const samplePresent = hasSampleData(pos, suppliers);

  return (
    <>
      <Layout
        activeTab={activeTab}
        onTabChange={setActiveTab}
        hasSample={samplePresent}
        onClearSample={handleClearSample}
        onExportExcel={() => {
          exportAllToExcel({ pos, medicines, suppliers });
          showToast('Exported complete Excel backup (.xlsx).');
        }}
        onExportCSV={() => {
          exportPOsToCSV(pos);
          showToast('Exported purchase orders (.csv).');
        }}
        onImportFile={handleImportFile}
      >
        {activeTab === 'dashboard' && (
          <Dashboard
            pos={pos}
            suppliers={suppliers}
            onViewPO={(po) => setViewingPO(po)}
            onNavigateOrders={() => setActiveTab('orders')}
          />
        )}

        {activeTab === 'orders' && (
          <PurchaseOrders
            pos={pos}
            suppliers={suppliers}
            onNewPO={() => {
              setEditingPO(null);
              setPoFormOpen(true);
            }}
            onEditPO={(po) => {
              setEditingPO(po);
              setPoFormOpen(true);
            }}
            onViewPO={(po) => setViewingPO(po)}
            onReceivePO={(po) => setReceivingPO(po)}
            onQuickStatus={handleQuickStatus}
            onDeletePO={handleDeletePO}
            onDownloadPDF={handleDownloadPDF}
            onExportCSV={() => {
              exportPOsToCSV(pos);
              showToast('Exported purchase orders (.csv).');
            }}
          />
        )}

        {activeTab === 'medicines' && (
          <MedicinesPage
            medicines={medicines}
            onAddMedicine={handleAddMedicine}
            onUpdateMedicine={handleUpdateMedicine}
            onDeleteMedicine={handleDeleteMedicine}
            onExportMedicines={(fmt) => {
              exportMedicinesToFile(medicines, fmt);
              showToast(`Exported medicines (.${fmt}).`);
            }}
          />
        )}

        {activeTab === 'suppliers' && (
          <SuppliersPage
            suppliers={suppliers}
            pos={pos}
            onAddSupplier={handleAddSupplier}
            onUpdateSupplier={handleUpdateSupplier}
            onDeleteSupplier={handleDeleteSupplier}
          />
        )}
      </Layout>

      {/* Modals */}
      {poFormOpen && (
        <POFormModal
          existingPO={editingPO}
          existingPOs={pos}
          medicines={medicines}
          suppliers={suppliers}
          onSave={handleSavePO}
          onClose={() => {
            setPoFormOpen(false);
            setEditingPO(null);
          }}
        />
      )}

      {receivingPO && (
        <ReceivePOModal
          po={receivingPO}
          onSave={handleSaveReceipt}
          onClose={() => setReceivingPO(null)}
        />
      )}

      {viewingPO && (
        <POViewModal
          po={viewingPO}
          supplier={suppliers.find(
            (s) => s.id === viewingPO.supplierId || s.name === viewingPO.supplierName
          )}
          onClose={() => setViewingPO(null)}
          onDownloadPDF={handleDownloadPDF}
          onReceive={(po) => {
            setViewingPO(null);
            setReceivingPO(po);
          }}
        />
      )}

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        confirmVariant={confirmState.confirmVariant}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState({ open: false })}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-2xl">
          {toast.type === 'error' ? (
            <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-tealbrand-500 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}
