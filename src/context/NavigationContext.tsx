import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { dbOps, seedInitialData } from '../services/db';
import type { Patient, ScanRecord } from '../services/db';
import { supabase } from '../services/supabaseClient';

export type Page =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'scanner'
  | 'assistant'
  | 'history'
  | 'nearby'
  | 'admin';

interface User {
  email: string;
  name: string;
  role: 'user' | 'admin';
}

interface NavigationContextType {
  currentPage: Page;
  currentParams: Record<string, unknown> | null;
  navigateTo: (page: Page, params?: Record<string, unknown> | null) => void;
  user: User | null;
  login: (email: string, name: string, role: 'user' | 'admin') => void;
  logout: () => void;
  isOnline: boolean;
  syncOfflineQueue: () => Promise<void>;
  pendingSyncCount: number;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPage, setCurrentPage] = useState<Page>('landing');
  const [currentParams, setCurrentParams] = useState<Record<string, unknown> | null>(null);
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('bloodscan-user');
    return saved ? JSON.parse(saved) : null;
  });
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);

  const updatePendingSyncCount = useCallback(async () => {
    const queue = await dbOps.getSyncQueue();
    setPendingSyncCount(queue.length);
  }, []);

  const syncOfflineQueue = useCallback(async () => {
    const queue = await dbOps.getSyncQueue();
    if (queue.length === 0) return;

    if (supabase) {
      for (const item of queue) {
        try {
          if (item.type === 'add_patient') {
            const p = item.data as Patient;
            const { error } = await supabase.from('patients').upsert({
              id: p.id,
              name: p.name,
              age: p.age,
              gender: p.gender,
              blood_group: p.bloodGroup,
              phone: p.phone,
              created_at: p.createdAt
            });
            if (error) throw error;
          } else if (item.type === 'add_scan') {
            const s = item.data as ScanRecord;
            const { error } = await supabase.from('scans').upsert({
              id: s.id,
              patient_id: s.patientId,
              patient_name: s.patientName,
              date: s.date,
              hemoglobin: s.hemoglobin,
              glucose: s.glucose,
              malaria: s.malaria,
              confidence: s.confidence,
              risk_level: s.riskLevel,
              notes: s.notes,
              agent_report: s.agentReport
            });
            if (error) throw error;
            
            // Mark as synced locally
            s.syncStatus = 'synced';
            await dbOps.addScan(s);
          }
          await dbOps.removeFromSyncQueue(item.id);
        } catch (err) {
          console.error("Failed to sync item from queue:", item, err);
          // Stop queue processing on error
          break;
        }
      }
    } else {
      // Mock mode fallback
      for (const item of queue) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        await dbOps.removeFromSyncQueue(item.id);
      }
    }

    // Trigger service worker postMessage sync completion message if present
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'SYNC_DATA' });
    } else {
      updatePendingSyncCount();
    }
  }, [updatePendingSyncCount]);

  // Sync state with online/offline browser events
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial database seeding
    seedInitialData().then(() => {
      updatePendingSyncCount();
    });

    // Check for service worker message sync completion
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'SYNC_COMPLETE') {
          updatePendingSyncCount();
        }
      });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncOfflineQueue, updatePendingSyncCount]);

  const navigateTo = (page: Page, params: Record<string, unknown> | null = null) => {
    setCurrentPage(page);
    setCurrentParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const login = (email: string, name: string, role: 'user' | 'admin') => {
    const sessionUser: User = { email, name, role };
    setUser(sessionUser);
    localStorage.setItem('bloodscan-user', JSON.stringify(sessionUser));
    navigateTo('dashboard');
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('bloodscan-user');
    navigateTo('landing');
  };

  // syncOfflineQueue is declared above via useCallback

  return (
    <NavigationContext.Provider
      value={{
        currentPage,
        currentParams,
        navigateTo,
        user,
        login,
        logout,
        isOnline,
        syncOfflineQueue,
        pendingSyncCount
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};
