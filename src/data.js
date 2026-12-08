// Default values and helpers for the Cover and Index documents.
// The college list comes from the database; GTEC is the default. Every field stays editable.

export const DEFAULT_COLLEGE = {
  id: "gopalganj-textile-engineering-college-gopalganj",
  name: "Gopalganj Textile Engineering College, Gopalganj",
  logo: "/gtec-logo.jpeg",
};

export const DEPARTMENTS = [
  "Wet Process Engineering",
  "Yarn Engineering",
  "Fabric Engineering",
  "Apparel Engineering",
  "Fashion Design & Technology",
  "Textile Machine Design & Maintenance",
  "Industrial & Production Engineering",
];

export const LEVELS = ["1", "2", "3", "4"];
export const TERMS = ["1", "2"];

// Old drafts and saved designs used Roman numerals; show them as numbers.
const ROMAN = { I: "1", II: "2", III: "3", IV: "4" };
export function toNumber(v) {
  const t = String(v || "").trim();
  return ROMAN[t.toUpperCase()] || t;
}

// Default picture (one of the built-in common pictures).
export const SAMPLE_ILLUSTRATION = "/img/sample-dyeing.jpg";

export function emptyCover() {
  return {
    collegeId: DEFAULT_COLLEGE.id,
    collegeName: DEFAULT_COLLEGE.name,
    logo: DEFAULT_COLLEGE.logo,
    department: "Wet Process Engineering",
    reportType: "Lab Report",
    subjectName: "",
    subjectCode: "",
    level: "",
    term: "",
    student: { name: "", department: "", id: "", reg: "", session: "", contact: "" },
    teacher: { name: "", designation: "", department: "", college: "" },
    submissionDate: "",
    illustration: SAMPLE_ILLUSTRATION,
    illustrationTrial: null, // signed token when the picture is an AI trial (approved on download)
    feather: 0, // 0 = sharp edges (default), 100 = very soft
    featherShape: "oval", // "oval" | "soft-rect"
    blend: true, // white parts of the image melt into the white page
  };
}

export function emptyIndex() {
  return {
    rows: [{ id: newId(), name: "", date: "" }],
  };
}

export function newId() {
  return Math.random().toString(36).slice(2, 10);
}

// "2026-06-30" -> "30-06-2026"
export function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}-${m}-${y}`;
}

// Only rows that have an experiment name are printed, numbered 01, 02, ...
export function completedRows(rows) {
  return rows
    .filter((r) => r.name.trim() !== "")
    .map((r, i) => ({ ...r, no: String(i + 1).padStart(2, "0") }));
}

export const MAX_INDEX_ROWS = 10;
export const MAX_IMAGE_MB = 2;

// Same key the server uses for a subject (code + name), so teachers can be matched to the subject.
export function subjectKey(cover) {
  return `${cover.subjectCode || ""} ${cover.subjectName || ""}`
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\u0980-\u09ff]+/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 120);
}

// Today on this device as "YYYY-MM-DD".
export function todayISO() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}
// A saved submission date is used only if it is today or later; a past date is dropped.
export function validDate(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso || "") && iso >= todayISO() ? iso : "";
}
// The latest usable (today or future) date among several saved ones, or "".
export function bestDate(list) {
  return list.map((x) => validDate(x?.submissionDate)).filter(Boolean).sort().pop() || "";
}
