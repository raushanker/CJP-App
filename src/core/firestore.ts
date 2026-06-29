/**
 * CJP App — Generic Firestore CRUD Service
 *
 * Provides typed helper functions for common Firestore operations.
 * All functions use the shared `db` instance from the Firebase config.
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  QueryConstraint,
  DocumentData,
  WithFieldValue,
  WhereFilterOp,
  OrderByDirection,
} from 'firebase/firestore';

import { db } from './firebase';

// ─── Read ────────────────────────────────────────────────────────────────────

/**
 * Fetch all documents in a collection.
 */
export async function getCollection<T extends DocumentData>(
  collectionName: string,
): Promise<(T & { id: string })[]> {
  const snap = await getDocs(collection(db, collectionName));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
}

/**
 * Fetch a single document by ID.
 */
export async function getDocument<T extends DocumentData>(
  collectionName: string,
  documentId: string,
): Promise<(T & { id: string }) | null> {
  const snap = await getDoc(doc(db, collectionName, documentId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as T) };
}

// ─── Write ───────────────────────────────────────────────────────────────────

/**
 * Add a new document (auto-generated ID). Returns the new document ID.
 */
export async function addDocument<T extends DocumentData>(
  collectionName: string,
  data: WithFieldValue<T>,
): Promise<string> {
  const ref = await addDoc(collection(db, collectionName), data);
  return ref.id;
}

/**
 * Update fields on an existing document.
 */
export async function updateDocument(
  collectionName: string,
  documentId: string,
  data: Partial<DocumentData>,
): Promise<void> {
  const ref = doc(db, collectionName, documentId);
  await updateDoc(ref, data);
}

/**
 * Delete a document by ID.
 */
export async function deleteDocument(
  collectionName: string,
  documentId: string,
): Promise<void> {
  await deleteDoc(doc(db, collectionName, documentId));
}

// ─── Query ───────────────────────────────────────────────────────────────────

export interface QueryFilter {
  field: string;
  operator: WhereFilterOp;
  value: unknown;
}

export interface QueryOptions {
  filters?: QueryFilter[];
  orderByField?: string;
  orderDirection?: OrderByDirection;
  limitCount?: number;
}

/**
 * Query a collection with optional filters, ordering, and limit.
 */
export async function queryCollection<T extends DocumentData>(
  collectionName: string,
  options: QueryOptions = {},
): Promise<(T & { id: string })[]> {
  const constraints: QueryConstraint[] = [];

  if (options.filters) {
    for (const f of options.filters) {
      constraints.push(where(f.field, f.operator, f.value));
    }
  }

  if (options.orderByField) {
    constraints.push(orderBy(options.orderByField, options.orderDirection ?? 'desc'));
  }

  if (options.limitCount) {
    constraints.push(limit(options.limitCount));
  }

  const q = query(collection(db, collectionName), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
}
