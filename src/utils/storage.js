import initialMedicines from '../data/medicines.json';
import { SAMPLE_POS, SAMPLE_SUPPLIERS } from '../data/sampleData';

const KEYS = {
  POS: 'trubeca_pos_v1',
  MEDICINES: 'trubeca_medicines_v1',
  SUPPLIERS: 'trubeca_suppliers_v1',
  SAMPLE_CLEARED: 'trubeca_sample_cleared_v1',
};

function safeRead(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function safeWrite(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

export function loadInitialData() {
  const sampleCleared = localStorage.getItem(KEYS.SAMPLE_CLEARED) === 'true';

  let medicines = safeRead(KEYS.MEDICINES);
  if (!Array.isArray(medicines) || medicines.length === 0) {
    medicines = initialMedicines;
    safeWrite(KEYS.MEDICINES, medicines);
  }

  let suppliers = safeRead(KEYS.SUPPLIERS);
  if (!Array.isArray(suppliers)) {
    suppliers = sampleCleared ? [] : SAMPLE_SUPPLIERS;
    safeWrite(KEYS.SUPPLIERS, suppliers);
  }

  let pos = safeRead(KEYS.POS);
  if (!Array.isArray(pos)) {
    pos = sampleCleared ? [] : SAMPLE_POS;
    safeWrite(KEYS.POS, pos);
  }

  return { medicines, suppliers, pos };
}

export function saveMedicines(medicines) {
  safeWrite(KEYS.MEDICINES, medicines);
}

export function saveSuppliers(suppliers) {
  safeWrite(KEYS.SUPPLIERS, suppliers);
}

export function savePOs(pos) {
  safeWrite(KEYS.POS, pos);
}

export function markSampleCleared() {
  localStorage.setItem(KEYS.SAMPLE_CLEARED, 'true');
}

export function hasSampleData(pos, suppliers) {
  return pos.some((p) => p.isSample) || suppliers.some((s) => s.isSample);
}
