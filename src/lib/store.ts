"use client";

/**
 * Demo data layer.
 * Everything lives in this browser's localStorage. It stands in for the production
 * REST API + PostgreSQL described in the Client Review area — it is NOT a database,
 * and the role checks below are UI/demo guards, not production authorization.
 */
import { useSyncExternalStore } from "react";
import { createSeed, DEMO_ADMIN_ID, DEMO_PLAYER_ID, GUEST_ID } from "./seed";
import type { Bi, Category, DB, Play, Question, Settings, User } from "./types";
import { sha256, uid } from "./util";

const KEY = "agc:db:v3";
const MEDIA_PREFIX = "agc:media:";

export class StorageFullError extends Error {}
export class PermissionError extends Error {}
export class ValidationError extends Error {}

let state: DB | null = null;
const listeners = new Set<() => void>();

function readStorage(): DB | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DB;
    if (parsed?.version !== 3 || !Array.isArray(parsed.users)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStorage(db: DB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {
    if (e instanceof DOMException && (e.name === "QuotaExceededError" || e.code === 22)) throw new StorageFullError();
    // Private mode / blocked storage: keep working in memory.
  }
}

function ensure(): DB {
  if (state) return state;
  const stored = typeof window !== "undefined" ? readStorage() : null;
  if (stored) {
    state = stored;
  } else {
    state = createSeed();
    if (typeof window !== "undefined") writeStorage(state);
  }
  return state;
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      const next = readStorage();
      if (next) {
        state = next;
        emit();
      }
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** Returns null during server render / first hydration pass, then the live DB. */
export function useDB(): DB | null {
  return useSyncExternalStore(subscribe, ensure, () => null);
}

export function getDB(): DB {
  return ensure();
}

function commit(mutator: (db: DB) => void): DB {
  const next = structuredClone(ensure());
  mutator(next);
  writeStorage(next); // throws StorageFullError before state changes
  state = next;
  emit();
  return next;
}

/* ---------------- Session & users ---------------- */

export function currentUser(db: DB): User {
  return db.users.find((u) => u.id === db.sessionUserId) ?? db.users.find((u) => u.id === GUEST_ID)!;
}

function requireAdmin(db: DB) {
  const me = currentUser(db);
  if (me.role !== "admin" || me.banned) throw new PermissionError("admin only");
}

export function setSettings(patch: Partial<Settings>) {
  commit((db) => {
    db.settings = { ...db.settings, ...patch };
  });
}

export function switchToDemoAccount(which: "guest" | "player" | "admin") {
  commit((db) => {
    db.sessionUserId = which === "guest" ? GUEST_ID : which === "player" ? DEMO_PLAYER_ID : DEMO_ADMIN_ID;
  });
}

export function logout() {
  commit((db) => {
    db.sessionUserId = GUEST_ID;
  });
}

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

export async function register(username: string, displayName: string, password: string): Promise<User> {
  const db = ensure();
  const uname = username.trim();
  if (!USERNAME_RE.test(uname)) throw new ValidationError("username");
  if (password.length < 6) throw new ValidationError("password");
  if (!displayName.trim()) throw new ValidationError("displayName");
  if (db.users.some((u) => u.username.toLowerCase() === uname.toLowerCase())) throw new ValidationError("taken");
  const salt = uid();
  const passwordHash = await sha256(`${salt}:${password}`);
  const user: User = {
    id: uid("u-"),
    username: uname,
    displayName: displayName.trim().slice(0, 32),
    role: "player",
    avatar: "helmet-red",
    createdAt: Date.now(),
    passwordHash,
    salt,
  };
  commit((d) => {
    d.users.push(user);
    // Carry guest progress over to the new account.
    const wasGuest = d.sessionUserId === GUEST_ID;
    if (wasGuest) d.plays.forEach((p) => p.userId === GUEST_ID && (p.userId = user.id));
    d.sessionUserId = user.id;
  });
  return user;
}

export async function login(username: string, password: string): Promise<User> {
  const db = ensure();
  const u = db.users.find((x) => x.username.toLowerCase() === username.trim().toLowerCase() && x.passwordHash && x.salt);
  if (!u) throw new ValidationError("bad");
  const h = await sha256(`${u.salt}:${password}`);
  if (h !== u.passwordHash) throw new ValidationError("bad");
  commit((d) => {
    d.sessionUserId = u.id;
  });
  return u;
}

export function updateProfile(patch: { displayName?: string; avatar?: string }) {
  commit((db) => {
    const me = db.users.find((u) => u.id === db.sessionUserId);
    if (!me || me.isGuest) throw new PermissionError("guest");
    if (patch.displayName !== undefined) {
      const n = patch.displayName.trim();
      if (!n) throw new ValidationError("displayName");
      me.displayName = n.slice(0, 32);
    }
    if (patch.avatar) me.avatar = patch.avatar;
  });
}

/* ---------------- Plays ---------------- */

export function recordPlay(p: Omit<Play, "id" | "userId" | "createdAt">): Play {
  const db = ensure();
  const play: Play = { ...p, id: uid("p-"), userId: db.sessionUserId, createdAt: Date.now() };
  commit((d) => {
    d.plays.push(play);
    // Keep the demo dataset bounded.
    if (d.plays.length > 3000) d.plays.splice(0, d.plays.length - 3000);
  });
  return play;
}

export function setPlayVerification(id: string, verified: Play["verified"], note?: string) {
  commit((db) => {
    const p = db.plays.find((x) => x.id === id);
    if (p) {
      p.verified = verified;
      p.verifyNote = note;
    }
  });
}

export function recordQuestionStats(results: { id: string; correct: boolean }[]) {
  commit((db) => {
    for (const r of results) {
      const q = db.questions.find((x) => x.id === r.id);
      if (q) {
        q.shown++;
        if (r.correct) q.correct++;
      }
    }
  });
}

/* ---------------- Admin: content ---------------- */

export type QuestionInput = Omit<Question, "id" | "createdAt" | "updatedAt" | "shown" | "correct">;

function validateQuestion(q: QuestionInput) {
  const filled = (b?: Bi) => !!b && b.fa.trim() !== "" && b.en.trim() !== "";
  if (!filled(q.prompt)) throw new ValidationError("prompt");
  if (q.options.length !== 4 || !q.options.every(filled)) throw new ValidationError("options");
  if (!(q.correctIndex >= 0 && q.correctIndex < 4)) throw new ValidationError("correct");
  // Media is only required to publish; drafts (e.g. from CSV import) may be saved without it.
  if (q.published && (q.game === "car" || q.game === "logo") && q.media.kind === "none") throw new ValidationError("media");
  if (q.published && q.game === "engine" && q.media.kind !== "audio") throw new ValidationError("media");
}

export function saveQuestion(input: QuestionInput, id?: string): string {
  validateQuestion(input);
  const qid = id ?? uid("q-");
  commit((db) => {
    requireAdmin(db);
    const now = Date.now();
    const existing = id ? db.questions.find((q) => q.id === id) : undefined;
    if (existing) Object.assign(existing, input, { updatedAt: now });
    else db.questions.unshift({ ...input, id: qid, createdAt: now, updatedAt: now, shown: 0, correct: 0 });
  });
  return qid;
}

export function importQuestions(items: QuestionInput[]): number {
  items.forEach(validateQuestion);
  commit((db) => {
    requireAdmin(db);
    const now = Date.now();
    items.forEach((q, i) => db.questions.unshift({ ...q, id: uid("q-"), createdAt: now + i, updatedAt: now + i, shown: 0, correct: 0 }));
  });
  return items.length;
}

export function setPublished(ids: string[], published: boolean) {
  commit((db) => {
    requireAdmin(db);
    db.questions.forEach((q) => {
      if (ids.includes(q.id)) {
        if (published) validateQuestion({ ...q, published: true });
        q.published = published;
        q.updatedAt = Date.now();
      }
    });
  });
}

export function deleteQuestion(id: string) {
  commit((db) => {
    requireAdmin(db);
    const q = db.questions.find((x) => x.id === id);
    if (q && (q.media.kind === "image" || q.media.kind === "audio")) {
      const mid = q.media.mediaId;
      const usedElsewhere = db.questions.some((x) => x.id !== id && (x.media.kind === "image" || x.media.kind === "audio") && x.media.mediaId === mid);
      if (!usedElsewhere) deleteMedia(mid);
    }
    db.questions = db.questions.filter((x) => x.id !== id);
  });
}

export function saveCategory(c: Omit<Category, "id">, id?: string) {
  if (!c.name.fa.trim() || !c.name.en.trim()) throw new ValidationError("name");
  commit((db) => {
    requireAdmin(db);
    const ex = id ? db.categories.find((x) => x.id === id) : undefined;
    if (ex) ex.name = { fa: c.name.fa.trim(), en: c.name.en.trim() };
    else db.categories.push({ id: uid("cat-"), game: c.game, name: { fa: c.name.fa.trim(), en: c.name.en.trim() } });
  });
}

export function deleteCategory(id: string) {
  commit((db) => {
    requireAdmin(db);
    if (db.questions.some((q) => q.categoryId === id)) throw new ValidationError("inUse");
    db.categories = db.categories.filter((c) => c.id !== id);
  });
}

/* ---------------- Admin: players & boards ---------------- */

export function setBanned(userId: string, banned: boolean) {
  commit((db) => {
    requireAdmin(db);
    if (userId === db.sessionUserId) throw new PermissionError("self");
    const u = db.users.find((x) => x.id === userId);
    if (u && !u.isGuest) u.banned = banned;
  });
}

export function setPlayHidden(playId: string, hidden: boolean) {
  commit((db) => {
    requireAdmin(db);
    const p = db.plays.find((x) => x.id === playId);
    if (p) p.hidden = hidden;
  });
}

/* ---------------- Media (uploaded files, demo storage) ---------------- */

export function saveMedia(dataUrl: string): string {
  const id = uid("m");
  try {
    localStorage.setItem(MEDIA_PREFIX + id, dataUrl);
  } catch {
    throw new StorageFullError();
  }
  return id;
}

export function getMedia(id: string): string | null {
  try {
    return localStorage.getItem(MEDIA_PREFIX + id);
  } catch {
    return null;
  }
}

export function deleteMedia(id: string) {
  try {
    localStorage.removeItem(MEDIA_PREFIX + id);
  } catch {
    /* ignore */
  }
}

/* ---------------- Reset ---------------- */

export function resetDemo() {
  const keep = ensure().settings;
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(MEDIA_PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
  const fresh = createSeed();
  fresh.settings = { ...fresh.settings, lang: keep.lang, digits: keep.digits, sound: keep.sound, presentation: keep.presentation };
  writeStorage(fresh);
  state = fresh;
  emit();
}
