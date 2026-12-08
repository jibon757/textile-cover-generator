// Shared "subject designs": subject, code, template, college, picture settings
// and the "Submitted To" (teacher) details. They NEVER contain student details.
import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { emptyCover, toNumber } from "../data.js";

export function designFromCover(cover, coverTpl, indexTpl) {
  const shareable = (url) => (url && !url.startsWith("data:") ? url : "");
  return {
    subjectName: cover.subjectName,
    subjectCode: cover.subjectCode,
    reportType: cover.reportType,
    department: cover.department,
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
    department: d.department || cv.department,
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
    submissionDate: d.submissionDate || cv.submissionDate,
  };
}

export default function DesignLibrary({ templateNames, onApply, version }) {
  const [designs, setDesigns] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);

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

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const all = (designs || []).filter((d) => !s || `${d.subjectName} ${d.subjectCode} ${d.collegeName} ${d.teacher?.name || ""}`.toLowerCase().includes(s));
    return showAll ? all : all.slice(0, 6);
  }, [designs, q, showAll]);

  return (
    <section className="form-card">
      <h3>
        <span aria-hidden="true">📚</span> Ready subject designs
      </h3>
      <p className="hint">Pick a design other students saved. Subject and teacher (Submitted To) are filled in, so just add your own details.</p>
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
        {list.map((d) => (
          <li key={d.id}>
            <span className="design-pic">{d.illustration ? <img src={d.illustration} alt="" loading="lazy" /> : null}</span>
            <div>
              <strong>{d.subjectCode ? d.subjectCode + " · " : ""}{d.subjectName}</strong>
              <span>
                {templateNames[d.coverTemplate] || d.coverTemplate}
                {d.teacher?.name ? " · " + d.teacher.name : ""}
                {d.collegeName ? " · " + d.collegeName : ""}
              </span>
            </div>
            <button type="button" className="btn-soft" onClick={() => onApply(d)}>
              Use
            </button>
          </li>
        ))}
      </ul>
      {designs && designs.length > 6 && !q && (
        <button type="button" className="btn-link" onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show less" : `Show all (${designs.length})`}
        </button>
      )}
      <p className="hint">Designs are saved automatically when a cover is downloaded (one per subject and picture, with the teacher and date; student details are never shared).</p>
    </section>
  );
}
