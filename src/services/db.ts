import { supabase } from './supabaseClient';

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  bloodGroup: string;
  phone: string;
  createdAt: string;
}

export interface ScanRecord {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  hemoglobin: number; // g/dL
  glucose: number; // mg/dL
  malaria: 'Positive' | 'Negative';
  confidence: number; // Percentage
  riskLevel: 'Low' | 'Medium' | 'High';
  notes: string;
  agentReport?: string;
  syncStatus: 'synced' | 'pending';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  language: 'en' | 'hi' | 'gu';
}

export interface SyncItem {
  id: string;
  type: 'add_patient' | 'add_scan';
  data: unknown;
  timestamp: string;
}

const DB_NAME = 'BloodScanDB';
const DB_VERSION = 1;

export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = () => {
      const db = request.result;
      
      if (!db.objectStoreNames.contains('patients')) {
        db.createObjectStore('patients', { keyPath: 'id' });
      }
      
      if (!db.objectStoreNames.contains('scans')) {
        const scanStore = db.createObjectStore('scans', { keyPath: 'id' });
        scanStore.createIndex('patientId', 'patientId', { unique: false });
        scanStore.createIndex('date', 'date', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('chats')) {
        const chatStore = db.createObjectStore('chats', { keyPath: 'id' });
        chatStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('syncQueue')) {
        db.createObjectStore('syncQueue', { keyPath: 'id' });
      }
    };
  });
};

// Generic store operations helper
const getStore = async (storeName: string, mode: IDBTransactionMode = 'readonly'): Promise<IDBObjectStore> => {
  const db = await initDB();
  const transaction = db.transaction(storeName, mode);
  return transaction.objectStore(storeName);
};

export const dbOps = {
  // Patients
  async addPatient(patient: Patient): Promise<void> {
    const store = await getStore('patients', 'readwrite');
    await new Promise<void>((resolve, reject) => {
      const req = store.put(patient);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    const isOnline = typeof navigator !== 'undefined' && navigator.onLine;
    let synced = false;

    if (isOnline && supabase) {
      try {
        const { error } = await supabase.from('patients').upsert({
          id: patient.id,
          name: patient.name,
          age: patient.age,
          gender: patient.gender,
          blood_group: patient.bloodGroup,
          phone: patient.phone,
          created_at: patient.createdAt
        });
        if (!error) {
          synced = true;
        } else {
          console.error("Supabase patient upload failed:", error);
        }
      } catch (e) {
        console.error("Supabase connection error:", e);
      }
    }

    if (!synced) {
      await this.addToSyncQueue({
        id: `sync-pat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type: 'add_patient',
        data: patient,
        timestamp: new Date().toISOString()
      });
    }
  },

  async getPatients(): Promise<Patient[]> {
    const store = await getStore('patients');
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async getPatient(id: string): Promise<Patient | undefined> {
    const store = await getStore('patients');
    return new Promise((resolve, reject) => {
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  // Scans
  async addScan(scan: ScanRecord): Promise<void> {
    const isOnline = typeof navigator !== 'undefined' && navigator.onLine;
    let synced = false;

    if (isOnline && supabase) {
      try {
        const { error } = await supabase.from('scans').upsert({
          id: scan.id,
          patient_id: scan.patientId,
          patient_name: scan.patientName,
          date: scan.date,
          hemoglobin: scan.hemoglobin,
          glucose: scan.glucose,
          malaria: scan.malaria,
          confidence: scan.confidence,
          risk_level: scan.riskLevel,
          notes: scan.notes,
          agent_report: scan.agentReport
        });
        if (!error) {
          synced = true;
          scan.syncStatus = 'synced';
        } else {
          console.error("Supabase scan upload failed:", error);
        }
      } catch (e) {
        console.error("Supabase connection error:", e);
      }
    }

    if (!synced) {
      scan.syncStatus = 'pending';
    }

    const store = await getStore('scans', 'readwrite');
    await new Promise<void>((resolve, reject) => {
      const req = store.put(scan);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    if (!synced) {
      await this.addToSyncQueue({
        id: `sync-scan-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type: 'add_scan',
        data: scan,
        timestamp: new Date().toISOString()
      });
    }
  },

  async getScans(): Promise<ScanRecord[]> {
    const store = await getStore('scans');
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => {
        // Sort scans descending by date
        const sorted = (req.result || []).sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        resolve(sorted);
      };
      req.onerror = () => reject(req.error);
    });
  },

  async getScansForPatient(patientId: string): Promise<ScanRecord[]> {
    const db = await initDB();
    const transaction = db.transaction('scans');
    const store = transaction.objectStore('scans');
    const index = store.index('patientId');
    return new Promise((resolve, reject) => {
      const req = index.getAll(patientId);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  // Chat History
  async addChatMessage(msg: ChatMessage): Promise<void> {
    const store = await getStore('chats', 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.put(msg);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  async getChatMessages(): Promise<ChatMessage[]> {
    const store = await getStore('chats');
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => {
        const sorted = (req.result || []).sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
        resolve(sorted);
      };
      req.onerror = () => reject(req.error);
    });
  },

  async clearChatMessages(): Promise<void> {
    const store = await getStore('chats', 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  // Sync Queue
  async addToSyncQueue(item: SyncItem): Promise<void> {
    const store = await getStore('syncQueue', 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  async getSyncQueue(): Promise<SyncItem[]> {
    const store = await getStore('syncQueue');
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async removeFromSyncQueue(id: string): Promise<void> {
    const store = await getStore('syncQueue', 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }
};

// Seed initial data if DB is empty
export const seedInitialData = async () => {
  const patients = await dbOps.getPatients();
  if (patients.length === 0) {
    const initialPatients: Patient[] = [
      { id: 'pat-1', name: 'Rajesh Sharma', age: 42, gender: 'Male', bloodGroup: 'O+', phone: '+91 98765 43210', createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() },
      { id: 'pat-2', name: 'Priya Patel', age: 29, gender: 'Female', bloodGroup: 'B+', phone: '+91 99887 76655', createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString() },
      { id: 'pat-3', name: 'Amit Desai', age: 56, gender: 'Male', bloodGroup: 'A-', phone: '+91 91234 56789', createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() }
    ];

    for (const p of initialPatients) {
      await dbOps.addPatient(p);
    }

    const mockReports = [
      `DIAGNOSIS REPORT\nPatient: Rajesh Sharma\nHemoglobin: 14.2 g/dL (Normal)\nGlucose: 95 mg/dL (Normal)\nMalaria: Negative\nConfidence: 98%\n\nRECOMMENDATIONS:\n- Maintain current balanced diet.\n- Stay hydrated and continue physical activity.`,
      `DIAGNOSIS REPORT\nPatient: Priya Patel\nHemoglobin: 10.5 g/dL (Low - Anemia Alert)\nGlucose: 110 mg/dL (Normal)\nMalaria: Negative\nConfidence: 96%\n\nRECOMMENDATIONS:\n- Supplement iron intake with spinach, beetroot, and lentils.\n- Consume Vitamin C foods (lemons, oranges) to aid iron absorption.\n- Re-check in 2 weeks. Consult a physician.`,
      `DIAGNOSIS REPORT\nPatient: Amit Desai\nHemoglobin: 13.8 g/dL (Normal)\nGlucose: 240 mg/dL (High - Diabetes Risk)\nMalaria: Positive (Plasmodium Vivax detected)\nConfidence: 94%\n\nRECOMMENDATIONS:\n- Urgent medical evaluation required for Malaria.\n- Begin prescribed antimalarial regimen immediately.\n- Keep track of blood glucose levels and cut back on fast-absorbing sugars.\n- Seek immediate consultation with an endocrinologist.`
    ];

    const initialScans: ScanRecord[] = [
      {
        id: 'scan-1',
        patientId: 'pat-1',
        patientName: 'Rajesh Sharma',
        date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        hemoglobin: 14.2,
        glucose: 95,
        malaria: 'Negative',
        confidence: 98,
        riskLevel: 'Low',
        notes: 'Annual health checkup scan.',
        agentReport: mockReports[0],
        syncStatus: 'synced'
      },
      {
        id: 'scan-2',
        patientId: 'pat-2',
        patientName: 'Priya Patel',
        date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        hemoglobin: 10.5,
        glucose: 110,
        malaria: 'Negative',
        confidence: 96,
        riskLevel: 'Medium',
        notes: 'Patient complained of chronic fatigue.',
        agentReport: mockReports[1],
        syncStatus: 'synced'
      },
      {
        id: 'scan-3',
        patientId: 'pat-3',
        patientName: 'Amit Desai',
        date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        hemoglobin: 13.8,
        glucose: 240,
        malaria: 'Positive',
        confidence: 94,
        riskLevel: 'High',
        notes: 'Urgent screening for acute fever and high thirst symptoms.',
        agentReport: mockReports[2],
        syncStatus: 'synced'
      }
    ];

    for (const s of initialScans) {
      await dbOps.addScan(s);
    }
  }
};
