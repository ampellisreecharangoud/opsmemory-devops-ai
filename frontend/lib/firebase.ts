import { initializeApp, getApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { Incident, Runbook } from '../../lib/types.ts';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const googleAuthProvider = new GoogleAuthProvider();

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
} as const;

export type OperationTypeValue = (typeof OperationType)[keyof typeof OperationType];

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationTypeValue;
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
  operationType: OperationTypeValue,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);
export const logOut = () => signOut(auth);
export { onAuthStateChanged, type User };

export async function syncIncidentToFirestore(incident: Incident): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const docPath = `incidents/${incident.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: incident.id,
      ownerId: user.uid,
      bank: incident.bank,
      title: incident.title.slice(0, 240),
      serviceName: incident.service.slice(0, 120),
      environment: incident.environment.slice(0, 60),
      severity: incident.severity,
      incident: incident.incident.slice(0, 4000),
      symptoms: (incident.symptoms || '').slice(0, 2000),
      errorLogs: (incident.errorLogs || '').slice(0, 4000),
      deploymentInfo: (incident.deploymentInfo || '').slice(0, 1000),
      occurredAt: (incident.occurredAt || incident.createdAt).slice(0, 64),
      outcome: incident.outcome || 'open',
      memoryRetained: Boolean(incident.memoryRetained),
      evidenceCount: Math.min(100, Math.max(0, incident.analysis.supportingEvidence.length)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (incident.confirmedCause) payload.confirmedCause = incident.confirmedCause.slice(0, 2000);
    if (incident.correctiveAction) payload.correctiveAction = incident.correctiveAction.slice(0, 2000);
    if (incident.verificationResult) payload.verificationResult = incident.verificationResult.slice(0, 2000);
    if (incident.lessonsLearned) payload.lessonsLearned = incident.lessonsLearned.slice(0, 2000);

    await setDoc(doc(db, 'incidents', incident.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function syncRunbookToFirestore(runbook: Runbook): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const docPath = `runbooks/${runbook.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: runbook.id,
      ownerId: user.uid,
      title: runbook.title.slice(0, 240),
      status: runbook.status,
      services: runbook.services.slice(0, 10).map((s) => s.slice(0, 500)),
      symptoms: runbook.symptoms.slice(0, 10).map((s) => s.slice(0, 500)),
      prerequisites: (runbook.prerequisites || '').slice(0, 2000),
      diagnosticSteps: runbook.diagnosticSteps.slice(0, 20).map((s) => s.slice(0, 500)),
      resolutionProcedure: runbook.resolutionProcedure.slice(0, 20).map((s) => s.slice(0, 500)),
      verificationChecklist: runbook.verificationChecklist.slice(0, 15).map((s) => s.slice(0, 500)),
      rollbackConsiderations: (runbook.rollbackConsiderations || '').slice(0, 2000),
      relatedIncidentIds: runbook.relatedIncidentIds.slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (runbook.approvedBy) payload.approvedBy = runbook.approvedBy.slice(0, 128);
    await setDoc(doc(db, 'runbooks', runbook.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function listUserFirestoreIncidentCount(): Promise<number> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return 0;
  const colPath = 'incidents';
  try {
    const q = query(collection(db, colPath), where('ownerId', '==', user.uid), limit(50));
    const snap = await getDocs(q);
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}
