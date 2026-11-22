export type Lang = "fa" | "en";
export type Bi = { fa: string; en: string };

export type GameId = "car" | "logo" | "reaction" | "engine" | "gearshift" | "quiz";
export type ChoiceGameId = "car" | "logo" | "quiz" | "engine";
export type Level = 1 | 2 | 3;

export type Role = "player" | "admin";

export type User = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  avatar: string; // preset key ("helmet-red") or "media:<id>"
  createdAt: number;
  isGuest?: boolean;
  seeded?: boolean; // fictional sample player
  demoAccount?: boolean; // one-click demo login
  banned?: boolean;
  passwordHash?: string; // demo only: salted SHA-256, stored in this browser
  salt?: string;
};

export type Media =
  | { kind: "none" }
  | { kind: "logo"; key: string } // built-in demo emblem artwork
  | { kind: "car"; key: string } // built-in demo silhouette artwork
  | { kind: "image"; mediaId: string } // uploaded via admin
  | { kind: "audio"; mediaId: string }; // uploaded via admin

export type Question = {
  id: string;
  game: ChoiceGameId;
  categoryId: string;
  difficulty: Level;
  prompt: Bi;
  media: Media;
  options: Bi[]; // exactly 4
  correctIndex: number;
  hint?: Bi;
  explanation?: Bi;
  published: boolean;
  createdAt: number;
  updatedAt: number;
  shown: number;
  correct: number;
};

export type Category = {
  id: string;
  game: ChoiceGameId;
  name: Bi;
};

export type Verification = "server" | "seed" | "unverified" | "rejected";

export type Play = {
  id: string;
  userId: string;
  game: GameId;
  level: Level;
  points: number; // contribution to shared points
  metric: number; // ranking value: score, or ms for reaction (lower better)
  detail: Record<string, number | string | boolean>;
  verified: Verification;
  verifyNote?: string;
  daily?: string; // yyyy-mm-dd if played as daily challenge
  hidden?: boolean; // removed from leaderboards by admin
  createdAt: number;
};

export type Settings = {
  lang: Lang;
  digits: "fa" | "en";
  sound: boolean;
  presentation: boolean; // collapse demo controls
};

export type DB = {
  version: 3;
  seededAt: number;
  users: User[];
  sessionUserId: string;
  questions: Question[];
  categories: Category[];
  plays: Play[];
  settings: Settings;
};
