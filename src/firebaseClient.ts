import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  memoryLocalCache,
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyC97LcqnBIaw6L9TfZO8WUNbPHJe8hpWck',
  authDomain: 'dr-mustafa-1f25a.firebaseapp.com',
  databaseURL: 'https://dr-mustafa-1f25a-default-rtdb.firebaseio.com',
  projectId: 'dr-mustafa-1f25a',
  storageBucket: 'dr-mustafa-1f25a.firebasestorage.app',
  messagingSenderId: '92591843930',
  appId: '1:92591843930:web:676d366bb9dfbc37444663',
  measurementId: 'G-CRH1EEWV1R',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Use memoryLocalCache() so all data is strictly live from Firebase with zero local data persistence
export const db = initializeFirestore(app, {
  localCache: memoryLocalCache(),
});

export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirebaseConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'settings', 'clinic'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    } else {
      console.error('Firebase connection test error:', error);
    }
    return false;
  }
}

export async function getSettings() {
  const clinicDocPath = 'settings/clinic';
  try {
    const clinicSnap = await getDocFromServer(doc(db, 'settings', 'clinic'));
    if (clinicSnap.exists()) {
      return { id: clinicSnap.id, ...clinicSnap.data() };
    }
    const allSnap = await getDocsFromServer(collection(db, 'settings'));
    if (!allSnap.empty) {
      const first = allSnap.docs[0];
      return { id: first.id, ...first.data() };
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, clinicDocPath);
  }
}

export async function getDoctors() {
  const path = 'doctors';
  try {
    const snap = await getDocsFromServer(collection(db, path));
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Record<string, any>));
    return list.sort((a, b) =>
      String(a.created_at || '').localeCompare(String(b.created_at || ''))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getServices() {
  const path = 'services';
  try {
    const snap = await getDocsFromServer(collection(db, path));
    const list = snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Record<string, any>))
      .filter((s) => s.active !== false);
    return list.sort((a, b) => Number(a.sort_order ?? 99) - Number(b.sort_order ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getGallery() {
  const path = 'gallery';
  try {
    const snap = await getDocsFromServer(collection(db, path));
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Record<string, any>));
    return list.sort((a, b) =>
      String(b.created_at || '').localeCompare(String(a.created_at || ''))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

let inMemoryDeviceId: string | null = null;

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server-side';
  if (inMemoryDeviceId) return inMemoryDeviceId;
  try {
    let id = window.sessionStorage.getItem('rifai_session_device_id');
    if (!id) {
      id =
        typeof window.crypto?.randomUUID === 'function'
          ? `device-${window.crypto.randomUUID()}`
          : `device-${Math.random().toString(36).substring(2, 12)}-${Date.now().toString(36)}`;
      window.sessionStorage.setItem('rifai_session_device_id', id);
    }
    inMemoryDeviceId = id;
    return id;
  } catch {
    inMemoryDeviceId = `device-${Math.random().toString(36).substring(2, 12)}-${Date.now().toString(36)}`;
    return inMemoryDeviceId;
  }
}

export function toAsciiDigits(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function validateAndNormalizeIraqPhone(raw: string): {
  valid: boolean;
  normalized: string;
  errorAr: string;
  errorEn: string;
} {
  const cleaned = toAsciiDigits(raw).replace(/[\s\-().]/g, '').trim();

  if (!cleaned) {
    return {
      valid: false,
      normalized: '',
      errorAr: 'يرجى إدخال رقم الهاتف العراقي (+964).',
      errorEn: 'Please enter an Iraqi phone number (+964).',
    };
  }

  // Reject explicit non-Iraq international country codes
  if (
    (cleaned.startsWith('+') && !cleaned.startsWith('+964')) ||
    (cleaned.startsWith('00') && !cleaned.startsWith('00964'))
  ) {
    return {
      valid: false,
      normalized: cleaned,
      errorAr: 'يُقبل فقط أرقام العراق التي تبدأ بـ +964 (مثال: +964 750 123 4567).',
      errorEn: 'Only Iraqi phone numbers (+964) are accepted (e.g. +964 750 123 4567).',
    };
  }

  let local = cleaned;
  if (local.startsWith('+964')) local = local.slice(4);
  else if (local.startsWith('00964')) local = local.slice(5);
  else if (local.startsWith('964')) local = local.slice(3);

  if (local.startsWith('0')) {
    local = local.slice(1);
  }

  if (!/^7[3-9]\d{8}$/.test(local)) {
    return {
      valid: false,
      normalized: cleaned,
      errorAr: 'يرجى إدخال رقم عراقي صحيح من 10 أرقام بعد +964 (مثال: 750 123 4567).',
      errorEn: 'Please enter a valid 10-digit Iraqi mobile number after +964 (e.g. 750 123 4567).',
    };
  }

  return {
    valid: true,
    normalized: `+964${local}`,
    errorAr: '',
    errorEn: '',
  };
}

export function normalizePhone(raw: string): string {
  const check = validateAndNormalizeIraqPhone(raw);
  if (check.valid) return check.normalized;
  return toAsciiDigits(raw).replace(/[\s\-().]/g, '').trim();
}

export async function getAppointment(id: string) {
  const path = `Appointments/${id}`;
  try {
    const snap = await getDocFromServer(doc(db, 'Appointments', id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getActiveAppointmentByDevice(deviceId?: string) {
  const path = 'Appointments';
  const devId = deviceId || getOrCreateDeviceId();
  try {
    const q = query(collection(db, path), where('device_id', '==', devId));
    const snap = await getDocsFromServer(q);
    const active = snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Record<string, any>))
      .filter((a) => a.status === 'pending' || a.status === 'approved')
      .sort((a, b) =>
        String(b.created_at_iso || b.created_at || '').localeCompare(
          String(a.created_at_iso || a.created_at || '')
        )
      );
    return active[0] || null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function findActiveAppointmentByPhone(phone: string) {
  const path = 'Appointments';
  const normalized = normalizePhone(phone);
  try {
    const snap = await getDocsFromServer(collection(db, path));
    const matches = snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Record<string, any>))
      .filter(
        (a) =>
          (a.status === 'pending' || a.status === 'approved') &&
          normalizePhone(String(a.phone || '')) === normalized
      )
      .sort((a, b) =>
        String(b.created_at_iso || b.created_at || '').localeCompare(
          String(a.created_at_iso || a.created_at || '')
        )
      );
    return matches[0] || null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getBookedSlotsForDate(dateStr: string): Promise<string[]> {
  const path = 'Appointments';
  try {
    const q = query(collection(db, path), where('appointment_date', '==', dateStr));
    const snap = await getDocsFromServer(q);
    return snap.docs
      .map((d) => d.data() as Record<string, any>)
      .filter((a) => a.status !== 'cancelled')
      .map((a) => String(a.appointment_time || ''))
      .filter(Boolean);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAppointment(appointment: {
  patient_name: string;
  phone: string;
  email?: string;
  service_id?: string | null;
  service_name?: string;
  preferred_language?: 'ar' | 'en';
  appointment_date: string;
  appointment_time: string;
  notes?: string;
  device_id?: string;
}) {
  const path = 'Appointments';
  try {
    const devId = appointment.device_id || getOrCreateDeviceId();
    const cleanedPhone = normalizePhone(appointment.phone);

    // Anti-spam check directly against Firebase Firestore
    const existingByPhone = await findActiveAppointmentByPhone(cleanedPhone);
    if (existingByPhone) {
      return { data: existingByPhone, error: null, existingDuplicate: true };
    }

    const nowIso = new Date().toISOString();
    const payload = {
      device_id: devId,
      patient_name: appointment.patient_name.trim(),
      phone: cleanedPhone,
      email: appointment.email?.trim() || null,
      service_id: appointment.service_id || null,
      service_name: appointment.service_name || '',
      preferred_language: appointment.preferred_language || 'ar',
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time,
      notes: appointment.notes?.trim() || '',
      status: 'pending',
      created_at_iso: nowIso,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, path), payload);
    return {
      data: { id: docRef.id, ...payload, created_at: nowIso },
      error: null,
      existingDuplicate: false,
    };
  } catch (error: any) {
    try {
      handleFirestoreError(error, OperationType.CREATE, path);
    } catch (wrappedErr: any) {
      return { data: null, error: wrappedErr, existingDuplicate: false };
    }
  }
}

export async function updateAppointment(
  id: string,
  updates: {
    appointment_date: string;
    appointment_time: string;
    service_id?: string | null;
    service_name?: string;
    notes?: string;
  }
) {
  const path = `Appointments/${id}`;
  try {
    const updatePayload: Record<string, any> = {
      appointment_date: updates.appointment_date,
      appointment_time: updates.appointment_time,
      updated_at: serverTimestamp(),
      updated_at_iso: new Date().toISOString(),
    };
    if (updates.service_id !== undefined) updatePayload.service_id = updates.service_id;
    if (updates.service_name !== undefined) updatePayload.service_name = updates.service_name;
    if (updates.notes !== undefined) updatePayload.notes = updates.notes.trim();

    await updateDoc(doc(db, 'Appointments', id), updatePayload);
    return {
      data: { id, ...updates },
      error: null,
    };
  } catch (error: any) {
    try {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } catch (wrappedErr: any) {
      return { data: null, error: wrappedErr };
    }
  }
}

export async function cancelAppointment(id: string) {
  const path = `Appointments/${id}`;
  try {
    await deleteDoc(doc(db, 'Appointments', id));
    return { error: null };
  } catch (error: any) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch (wrappedErr: any) {
      return { error: wrappedErr };
    }
  }
}

export function subscribeToAppointment(
  id: string,
  onUpdate: (data: Record<string, any> | null) => void
): () => void {
  const docRef = doc(db, 'Appointments', id);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
      } else {
        onUpdate({ id: snap.id, ...snap.data() });
      }
    },
    (err) => {
      console.warn('Appointment real-time listener error:', err);
    }
  );
}

export async function submitContactMessage(msg: {
  name: string;
  phone: string;
  email?: string;
  subject?: string;
  message: string;
  preferred_language: 'ar' | 'en';
}) {
  const path = 'contact_messages';
  try {
    const nowIso = new Date().toISOString();
    const payload = {
      name: msg.name.trim(),
      phone: msg.phone.trim(),
      email: msg.email?.trim() || null,
      subject: msg.subject?.trim() || '',
      message: msg.message.trim(),
      preferred_language: msg.preferred_language,
      status: 'unread',
      created_at_iso: nowIso,
      created_at: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, path), payload);
    return { data: { id: docRef.id, ...payload }, error: null };
  } catch (error: any) {
    try {
      handleFirestoreError(error, OperationType.CREATE, path);
    } catch (wrappedErr: any) {
      return { data: null, error: wrappedErr };
    }
  }
}
