// Shared "subject designs": subject, code, template, college, picture settings
// and the "Submitted To" (teacher) details. They NEVER contain student details.
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";
import { emptyCover, toNumber, subjectKey, validDate, bestDate } from "../data.js";
import { COVER_TEMPLATES } from "../templates/covers.jsx";
import ScaledPage from "./ScaledPage.jsx";

export function designFromCover(cover, coverTpl, indexTpl) {
  const shareable = (url) => (url && !url.startsWith("data:") ? url : "");
  return {
    subjectName: cover.subjectName,
    subjectCode: cover.subjectCode,
    reportType: cover.reportType,
    level: cover.level,
    term: cover.term,
    collegeId: cover.collegeId || "",
    collegeName: cover.collegeName,
    logoUrl: shareable(cover.logo),
    coverTemplate: coverTpl,
    indexTemplate: indexTpl,
    illustration: shareable(cover.illustration),
    feather: cover.feather,
    featherShape: cover.featherShape,
    blend: cover.blend,
    submissionDate: cover.submissionDate || "",
    teacher: {
      name: cover.teacher?.name || "",
      designation: cover.teacher?.designation || "",
      department: cover.teacher?.department || "",
      college: cover.teacher?.college || "",
    },
  };
}

// A saved design laid over a cover (the student's own cover, or an empty one for the admin preview).
export function coverFromDesign(d, cv = emptyCover()) {
  const hasTeacher = d.teacher && Object.values(d.teacher).some((v) => v);
  return {
    ...cv,
    subjectName: d.subjectName || "",
    subjectCode: d.subjectCode || "",
    reportType: d.reportType || cv.reportType,
    // The department on top of the cover is NOT part of a design: each student keeps their own.
    level: toNumber(d.level) || cv.level,
    term: toNumber(d.term) || cv.term,
    collegeId: d.collegeId || cv.collegeId,
    collegeName: d.collegeName || cv.collegeName,
    logo: d.logoUrl || cv.logo,
    illustration: d.illustration || cv.illustration,
    illustrationTrial: d.illustration ? null : cv.illustrationTrial,
    feather: typeof d.feather === "number" ? d.feather : cv.feather,
    featherShape: d.featherShape || cv.featherShape,
    blend: d.blend !== false,
    // "Submitted To" and the submission date come with the design; the student only fills "Submitted By".
    teacher: hasTeacher ? { ...emptyCover().teacher, ...d.teacher } : cv.teacher,
    // Only a today/future date is used; a past saved date is cleared. No saved date: keep the student's own.
    submissionDate: d.submissionDate ? validDate(d.submissionDate) : cv.submissionDate,
  };
}

export default function DesignLibrary({ templateNames, onApply, version, cover }) {
  const [designs, setDesigns] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState(null); // the subject whose designs are being previewed

  async function load() {
    setError("");
    try {
      const { designs } = await api("/api/designs", { auth: false });
      setDesigns(designs);
    } catch (err) {
      setDesigns([]);
      setError(err.message);
    }
  }
  useEffect(() => {
    load();
  }, [version]);

  // One row per subject; each subject holds all of its designs.
  const subjects = useMemo(() => {
    const map = new Map();
    for (const d of designs || []) {
      const key = subjectKey(d) || d.id;
      if (!map.has(key)) map.set(key, { key, subjectName: d.subjectName, subjectCode: d.subjectCode, designs: [] });
      map.get(key).designs.push(d);
    }
    return [...map.values()];
  }, [designs]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const all = subjects.filter(
      (g) => !s || g.designs.some((d) => `${d.subjectName} ${d.subjectCode} ${d.collegeName} ${d.teacher?.name || ""}`.toLowerCase().includes(s))
    );
    return showAll ? all : all.slice(0, 6);
  }, [subjects, q, showAll]);

  return (
    <section className="form-card">
      <h3>
        <span aria-hidden="true">📚</span> Ready subject designs
      </h3>
      <p className="hint">Find your subject, press "Select design" and swipe through its designs. Subject and teacher (Submitted To) are filled in, so just add your own details.</p>
      <input placeholder="Search subject, code or teacher, e.g. WPE-302" value={q} onChange={(e) => setQ(e.target.value)} />
      {designs === null && <p className="hint">Loading designs…</p>}
      {error && (
        <p className="hint error-text">
          {error}{" "}
          <button type="button" className="btn-link" onClick={load}>
            Retry
          </button>
        </p>
      )}
      {designs && !error && list.length === 0 && <p className="hint">{q ? "No design found for this search." : "No designs yet. Download a cover and yours appears here."}</p>}
      <ul className="design-list">
        {list.map((g) => (
          <li key={g.key}>
            <span className="design-pic">{g.designs[0].illustration ? <img src={g.designs[0].illustration} alt="" loading="lazy" /> : null}</span>
            <div>
              <strong>{g.subjectCode ? g.subjectCode + " · " : ""}{g.subjectName}</strong>
              <span>
                {g.designs.length} design{g.designs.length > 1 ? "s" : ""}
              </span>
            </div>
            <button type="button" className="btn-soft" onClick={() => setOpen(g)}>
              Select design
            </button>
          </li>
        ))}
      </ul>
      {subjects.length > 6 && !q && (
        <button type="button" className="btn-link" onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show less" : `Show all subjects (${subjects.length})`}
        </button>
      )}
      <p className="hint">Designs are saved automatically when a cover is downloaded (one per subject and picture, with the teacher and date; student details are never shared).</p>
      {open && (
        <DesignCarousel
          group={open}
          cover={cover}
          templateNames={templateNames}
          onClose={() => setOpen(null)}
          onUse={(d) => {
            setOpen(null);
            onApply(d);
          }}
        />
      )}
    </section>
  );
}

// Full previews of one subject's designs. Phones: swipe left/right. Computers: arrows or ← → keys.
function DesignCarousel({ group, cover, templateNames, onClose, onUse }) {
  const track = useRef(null);
  const [at, setAt] = useState(0);
  const n = group.designs.length;
  // One date for the whole subject: the latest today/future date saved on any of its designs.
  const date = bestDate(group.designs);
  const withDate = (d) => ({ ...d, submissionDate: date || (d.submissionDate ? "0000-00-00" : "") });

  const go = (i) => {
    const el = track.current;
    if (!el) return;
    const k = Math.max(0, Math.min(n - 1, i));
    el.scrollTo({ left: k * el.clientWidth, behavior: "smooth" });
  };
  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth) setAt(Math.round(el.scrollLeft / el.clientWidth));
  };
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(at + 1);
      if (e.key === "ArrowLeft") go(at - 1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal design-carousel" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="dc-head">
          <strong>{group.subjectCode ? group.subjectCode + " · " : ""}{group.subjectName}</strong>
          <button type="button" className="btn-link" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="dc-track" ref={track} onScroll={onScroll}>
          {group.designs.map((d) => {
            const T = (COVER_TEMPLATES.find((t) => t.id === d.coverTemplate) || COVER_TEMPLATES[0]).Component;
            return (
              <div className="dc-slide" key={d.id}>
                <ScaledPage maxWidth={340}>
                  <T d={coverFromDesign(withDate(d), cover || emptyCover())} />
                </ScaledPage>
                <p className="hint dc-info">
                  {templateNames[d.coverTemplate] || d.coverTemplate}
                  {d.teacher?.name ? " · " + d.teacher.name : ""}
                </p>
                <button type="button" className="btn-main" onClick={() => onUse(withDate(d))}>
                  Use it
                </button>
              </div>
            );
          })}
        </div>
        {n > 1 && (
          <div className="dc-nav">
            <button type="button" className="btn-soft" disabled={at === 0} onClick={() => go(at - 1)} aria-label="Previous design">‹</button>
            <span>{at + 1} / {n}</span>
            <button type="button" className="btn-soft" disabled={at >= n - 1} onClick={() => go(at + 1)} aria-label="Next design">›</button>
          </div>
        )}
        {n > 1 && <p className="hint dc-swipe">Swipe left or right to see more designs.</p>}
      </div>
    </div>
  );
}
