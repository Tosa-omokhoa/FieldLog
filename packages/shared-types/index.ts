// Shared types between apps/web and server.
// Copy or symlink this file into each project until we set up a proper workspace build.

export type EntryStatus = "normal" | "warning" | "critical";
export type SyncStatus = "pending" | "synced" | "failed";
export type EntryCategory = "infrastructure" | "environmental" | "equipment" | "other";

export interface FieldEntry {
  id: string;
  siteId: string;
  category: EntryCategory;
  conditionRating: number; // 1 (poor) to 5 (excellent)
  notes: string;
  gpsLat: number | null;
  gpsLng: number | null;
  timestamp: string; // ISO 8601
  status: EntryStatus;
  photoBlobId: string | null;
  photoKey: string | null;
  syncStatus: SyncStatus;
  deviceId: string;
  submittedBy: string | null;
}

export interface FormTemplate {
  id: string;
  name: string;
  version: number;
  fields: FormField[];
}

export type FieldType =
  | "text"
  | "number"
  | "date"
  | "gps"
  | "photo"
  | "dropdown"
  | "multi_select"
  | "signature"
  | "calculated"
  | "barcode"
  | "drawing";

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  required: boolean;
  options?: string[];
}
