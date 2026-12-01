import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { initialJobs, stages } from "./data/jobs.js";
import { initialProfile, readDemoProfile } from "./data/profile.js";
import { analyzeJob } from "./lib/matchScore.js";
import { firebaseConfigured } from "./firebase.js";

const AuthScreen = lazy(() => import("./AuthScreen.jsx"));

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const paths = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    bookmark: (
      <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-3.6L6 21V4.75Z" />
    ),
    chart: (
      <>
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="m7 15 3.5-4 3 2.5L19 7" />
        <path d="M15.5 7H19v3.5" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2A1.7 1.7 0 0 0 7.8 17l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2A1.7 1.7 0 0 0 5.4 6.8l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a1.7 1.7 0 0 1 3.4 0v.2A1.7 1.7 0 0 0 17 4.4l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.3 1.9Z" />
      </>
    ),
    search: (
      <>
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 4.5 4.5" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </>
    ),
    note: (
      <path d="M5 3h14a1 1 0 0 1 1 1v12l-5 5H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm10 18v-5h5M8 8h8m-8 4h8" />
    ),
    dots: (
      <>
        <circle cx="5" cy="12" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
      </>
    ),
    close: (
      <>
        <path d="m18 6-12 12" />
        <path d="m6 6 12 12" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    external: (
      <>
        <path d="M14 4h6v6" />
        <path d="m20 4-9 9" />
        <path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

function formatDate(value) {
  if (!value) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function followUpLabel(value, today) {
  if (value === today) return "Today";
  const tomorrow = new Date(`${today}T12:00:00`);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (value === localDateKey(tomorrow)) return "Tomorrow";
  return formatDate(value);
}

function readDemoJobs() {
  try {
    const saved = localStorage.getItem("roletrail-demo-jobs");
    return saved ? JSON.parse(saved) : initialJobs;
  } catch {
    return initialJobs;
  }
}

function saveDemoValue(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
}

function Modal({
  children,
  className = "",
  initialFocus,
  labelledBy,
  onClose,
  saving,
}) {
  const dialogRef = useRef(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    dialog.showModal();
    if (initialFocus) dialog.querySelector(initialFocus)?.focus();
    return () => {
      dialog.close();
      if (opener?.isConnected) opener.focus();
      else document.getElementById("roles-heading")?.focus();
    };
  }, [initialFocus]);

  function dismiss() {
    if (!saving) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog-backdrop job-modal"
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => event.target === event.currentTarget && dismiss()}
    >
      <section className={`dialog ${className}`}>{children}</section>
    </dialog>
  );
}

function JobDialog({ job, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    company: job?.company || "",
    role: job?.role || "",
    location: job?.location || "",
    salary: job?.salary || "",
    stage: job?.stage || "Saved",
    url: job?.url || "",
    description: job?.description || "",
    followUp: /^\d{4}-\d{2}-\d{2}$/.test(job?.followUp || "")
      ? job.followUp
      : "",
  }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  function update(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    if (!form.company.trim() || !form.role.trim()) {
      setError("Enter a role title and company.");
      event.currentTarget.elements[
        !form.role.trim() ? "role" : "company"
      ].focus();
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSave(form);
    } catch {
      setError("This role could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      className="role-dialog"
      labelledBy="dialog-title"
      initialFocus='[name="role"]'
      onClose={onClose}
      saving={saving}
    >
      <div className="dialog-heading">
        <div>
          <h2 id="dialog-title">{job ? "Edit role" : "Add role"}</h2>
        </div>
        <button
          className="icon-button"
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close dialog"
        >
          <Icon name="close" />
        </button>
      </div>
      <form className="job-form" onSubmit={submit}>
        <div className="job-fields">
          <label>
            Role title
            <input
              type="text"
              name="role"
              value={form.role}
              onChange={update}
              placeholder="Product Designer"
              aria-required="true"
            />
          </label>
          <label>
            Company
            <input
              type="text"
              name="company"
              value={form.company}
              onChange={update}
              placeholder="Company name"
              aria-required="true"
            />
          </label>
          <div className="form-row">
            <label>
              Location
              <input
                type="text"
                name="location"
                value={form.location}
                onChange={update}
                placeholder="Remote · Europe"
              />
            </label>
            <label>
              Salary range
              <input
                type="text"
                name="salary"
                value={form.salary}
                onChange={update}
                placeholder="€70k–€90k"
              />
            </label>
          </div>
          <label className="description-label">
            Job description
            <textarea
              name="description"
              value={form.description}
              onChange={update}
              rows="5"
              placeholder="Paste the listing text to check for skill matches."
            />
          </label>
          <label>
            Job link
            <input
              type="text"
              name="url"
              value={form.url}
              onChange={update}
              placeholder="https://"
              inputMode="url"
            />
          </label>
          <label>
            Follow-up date
            <input
              name="followUp"
              value={form.followUp}
              onChange={update}
              type="date"
            />
          </label>
          <label>
            Current stage
            <select name="stage" value={form.stage} onChange={update}>
              <option>Saved</option>
              <option>Applied</option>
              <option>Interview</option>
              <option>Offer</option>
              <option>Closed</option>
            </select>
          </label>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button
            className="button button-quiet"
            type="button"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            className="button button-primary"
            type="submit"
            disabled={saving}
          >
            {saving ? "Saving…" : job ? "Update role" : "Save role"}{" "}
            <Icon name="arrow" size={16} />
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ProfileDialog({ skills, onClose, onSave }) {
  const [items, setItems] = useState(skills);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function addSkill(event) {
    event.preventDefault();
    const skill = value.trim();
    if (!skill) return;
    if (items.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      setError("That skill is already on your list.");
      return;
    }
    if (items.length >= 30) {
      setError("Keep your profile to 30 skills or fewer.");
      return;
    }
    setItems((current) => [...current, skill]);
    setValue("");
    setError("");
  }

  async function save() {
    if (saving) return;
    if (!items.length) {
      setError("Add at least one skill to calculate a match.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSave(items);
    } catch {
      setError("Your skills could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      className="profile-dialog"
      labelledBy="profile-title"
      onClose={onClose}
      saving={saving}
    >
      <div className="dialog-heading">
        <div>
          <h2 id="profile-title">Your skills</h2>
        </div>
        <button
          className="icon-button"
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close dialog"
        >
          <Icon name="close" />
        </button>
      </div>
      <p className="dialog-intro">
        Match scores use these skills to check saved role text.
      </p>
      <form className="skill-entry" onSubmit={addSkill}>
        <label className="visually-hidden" htmlFor="new-skill">
          Add a skill
        </label>
        <input
          type="text"
          id="new-skill"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Add a skill, e.g. User research"
        />
        <button className="button button-quiet" type="submit">
          <Icon name="plus" size={15} /> Add
        </button>
      </form>
      <div className="skill-chip-list" aria-label="Your skills">
        {items.map((skill) => (
          <span className="skill-chip" key={skill}>
            {skill}
            <button
              type="button"
              onClick={() =>
                setItems((current) => current.filter((item) => item !== skill))
              }
              aria-label={`Remove ${skill}`}
            >
              <Icon name="close" size={12} />
            </button>
          </span>
        ))}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <p className="field-hint">
        Up to 30 skills · Match scores update when your profile changes.
      </p>
      <div className="dialog-actions">
        <button className="button button-quiet" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="button button-primary"
          type="button"
          onClick={save}
          disabled={saving}
        >
          Save skills <Icon name="arrow" size={16} />
        </button>
      </div>
    </Modal>
  );
}

function MatchDialog({ job, skills, onClose }) {
  const analysis = analyzeJob(`${job.role} ${job.description || ""}`, skills);
  const level =
    analysis.score >= 80
      ? "Strong overlap"
      : analysis.score >= 50
        ? "Some overlap"
        : "Low overlap";

  return (
    <Modal className="match-dialog" labelledBy="match-title" onClose={onClose}>
      <div className="dialog-heading">
        <div>
          <h2 id="match-title">Skill match</h2>
          <p className="dialog-intro">
            {job.role} · {job.company}
          </p>
        </div>
        <button
          className="icon-button"
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="match-overview">
        <div className="analysis-score">
          <div>
            <strong>{analysis.score}</strong>
            <span>%</span>
          </div>
        </div>
        <div>
          <h3>{level}</h3>
          <p>
            {analysis.matchedSkills.length} of{" "}
            {analysis.matchedSkills.length + analysis.missingSkills.length}{" "}
            skills appear in the saved role text.
          </p>
        </div>
      </div>
      <div className="skill-breakdown">
        <section>
          <h3>
            <span className="breakdown-dot found" />
            Found in the description{" "}
            <span>{analysis.matchedSkills.length}</span>
          </h3>
          {analysis.matchedSkills.length ? (
            <div className="skill-chip-list">
              {analysis.matchedSkills.map((skill) => (
                <span className="skill-chip found-chip" key={skill}>
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="breakdown-empty">
              No saved skills found in this text yet.
            </p>
          )}
        </section>
        <section>
          <h3>
            <span className="breakdown-dot missing" />
            Not mentioned <span>{analysis.missingSkills.length}</span>
          </h3>
          {analysis.missingSkills.length ? (
            <div className="skill-chip-list">
              {analysis.missingSkills.map((skill) => (
                <span className="skill-chip muted-chip" key={skill}>
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="breakdown-empty">
              Every saved skill appears in the description.
            </p>
          )}
        </section>
      </div>
      <p className="match-method">
        This is a phrase overlap check on the text you saved, not a prediction
        of hiring outcomes. Review the role yourself before applying.
      </p>
      {job.description && (
        <details className="saved-description">
          <summary>View saved description</summary>
          <p>{job.description}</p>
        </details>
      )}
      {job.url && (
        <a
          className="job-source-link"
          href={job.url}
          target="_blank"
          rel="noreferrer"
        >
          Open original listing <Icon name="external" size={14} />
        </a>
      )}
    </Modal>
  );
}

function focusWorkspaceHeading(id) {
  const heading = document.getElementById(id);
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "start" });
}

function InsightsPanel({
  jobs,
  counts,
  averageMatch,
  topRole,
  today,
  upcomingFollowUps,
  onOpenNote,
}) {
  const stagesInOrder = ["Saved", "Applied", "Interview", "Offer", "Closed"];
  return (
    <section className="insights-panel" aria-label="Follow-up overview">
      <section className="follow-up-panel" aria-labelledby="follow-up-title">
        <h2 id="follow-up-title" tabIndex={-1}>
          Scheduled reminders
        </h2>
        {upcomingFollowUps.length ? (
          <>
            <FollowUpGroup
              title="Overdue"
              jobs={upcomingFollowUps.filter((job) => job.followUp < today)}
              today={today}
              overdue
              onOpenNote={onOpenNote}
            />
            <FollowUpGroup
              title="Next 7 days"
              jobs={upcomingFollowUps.filter((job) => job.followUp >= today)}
              today={today}
              onOpenNote={onOpenNote}
            />
          </>
        ) : (
          <p className="follow-up-empty">
            No follow-ups due in the next 7 days.
          </p>
        )}
      </section>
      <section className="insight-summary" aria-labelledby="insights-title">
        <h2 id="insights-title">Application summary</h2>
        <dl className="pipeline-summary">
          {stagesInOrder.map((stage) => (
            <div key={stage}>
              <dt>{stage}</dt>
              <dd>{counts[stage] || 0}</dd>
            </div>
          ))}
        </dl>
        {jobs.length > 0 && (
          <p>
            Average skill overlap <strong>{averageMatch}%</strong>
            {topRole && (
              <>
                {" "}
                · Closest match{" "}
                <strong>
                  {topRole.company} ({topRole.match}%)
                </strong>
              </>
            )}
          </p>
        )}
      </section>
    </section>
  );
}

function FollowUpGroup({ title, jobs, today, overdue = false, onOpenNote }) {
  if (!jobs.length) return null;

  return (
    <div className="follow-up-group">
      <h3>{title}</h3>
      <ul className="follow-up-list">
        {jobs.map((job) => (
          <li key={job.id}>
            <button type="button" onClick={() => onOpenNote(job)}>
              <span className="follow-up-company">{job.company}</span>
              <span className="follow-up-role">{job.role}</span>
              <time
                className={
                  overdue ? "follow-up-date overdue" : "follow-up-date"
                }
                dateTime={job.followUp}
              >
                {overdue
                  ? formatDate(job.followUp)
                  : followUpLabel(job.followUp, today)}
              </time>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function JobRow({
  job,
  analysis,
  today,
  onStageChange,
  onToggleNote,
  onEdit,
  onRemove,
  onViewMatch,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTrigger = useRef(null);
  const menuContainer = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    function dismissOutside(event) {
      if (!menuContainer.current.contains(event.target)) setMenuOpen(false);
    }
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [menuOpen]);

  return (
    <article className="job-row">
      <div className="job-main">
        <h3>
          <button
            className="job-title"
            type="button"
            onClick={() => onEdit(job)}
          >
            {job.role}
          </button>
        </h3>
        <p className="job-meta">
          <strong>{job.company}</strong>
          {[job.location, job.salary].filter(Boolean).map((detail, index) => (
            <span key={index}> · {detail}</span>
          ))}
        </p>
      </div>
      <div className="job-stage">
        <select
          className="stage-select"
          aria-label={`Stage for ${job.role} at ${job.company}`}
          value={job.stage}
          onChange={(event) => onStageChange(job.id, event.target.value)}
        >
          {stages.slice(1).map((stage) => (
            <option key={stage}>{stage}</option>
          ))}
        </select>
      </div>
      <div className="job-date">
        {job.followUp ? (
          <button
            className={`text-button ${job.followUp < today && job.stage !== "Closed" ? "overdue" : ""}`}
            type="button"
            onClick={() => onToggleNote(job)}
          >
            {followUpLabel(job.followUp, today)}
            {job.followUp < today && job.stage !== "Closed" && (
              <small>Overdue</small>
            )}
          </button>
        ) : (
          <span className="no-follow-up">No date</span>
        )}
      </div>
      <button
        className="match-score"
        type="button"
        onClick={() => onViewMatch(job)}
        aria-label={`View skill match for ${job.role} at ${job.company}`}
      >
        {analysis.score}% match
      </button>
      <div className="row-actions">
        <button
          className={`icon-button ${job.note ? "has-note" : ""}`}
          type="button"
          aria-label={job.note ? "View note" : "Add note or follow-up"}
          onClick={() => onToggleNote(job)}
        >
          <Icon name="note" />
        </button>
        <div
          className="row-menu-wrap"
          ref={menuContainer}
          onKeyDown={(event) => {
            if (event.key === "Escape" && menuOpen) {
              setMenuOpen(false);
              menuTrigger.current.focus();
            }
          }}
        >
          <button
            className="icon-button"
            type="button"
            aria-label={`Actions for ${job.role} at ${job.company}`}
            ref={menuTrigger}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name="dots" />
          </button>
          {menuOpen && (
            <div className="row-menu">
              <button
                type="button"
                onClick={() => {
                  menuTrigger.current.focus();
                  onEdit(job);
                  setMenuOpen(false);
                }}
              >
                Edit details
              </button>
              <button
                className="danger-action"
                type="button"
                onClick={() => {
                  onRemove(job);
                  setMenuOpen(false);
                }}
              >
                Remove role
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [demo, setDemo] = useState(() =>
    new URLSearchParams(location.search).has("demo"),
  );

  function openDemo(enabled) {
    const url = new URL(location.href);
    if (enabled) url.searchParams.set("demo", "");
    else url.searchParams.delete("demo");
    history.replaceState(null, "", url);
    setDemo(enabled);
  }
  const [authReady, setAuthReady] = useState(!firebaseConfigured);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    let active = true;
    let unsubscribe;
    import("./auth.js")
      .then(({ observeAuth }) => {
        if (!active) return;
        unsubscribe = observeAuth((currentUser) => {
          if (!active) return;
          setUser(currentUser);
          setAuthReady(true);
        });
      })
      .catch(() => {
        if (active) setAuthError(true);
      });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  if (authError)
    return (
      <main className="app-loading">
        <div>
          <p role="alert">
            Sign-in could not start. Check your connection and try again.
          </p>
          <button
            className="button button-primary"
            type="button"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      </main>
    );
  if (firebaseConfigured && !authReady)
    return <div className="app-loading">Opening your workspace…</div>;
  if (firebaseConfigured && !user && !demo)
    return (
      <Suspense
        fallback={<div className="app-loading">Opening your workspace…</div>}
      >
        <AuthScreen onDemo={() => openDemo(true)} />
      </Suspense>
    );
  return (
    <Workspace
      key={user?.uid ?? "demo"}
      user={user}
      onExitDemo={firebaseConfigured ? () => openDemo(false) : undefined}
    />
  );
}

function Workspace({ user, onExitDemo }) {
  const uid = user?.uid;
  const [jobsReady, setJobsReady] = useState(!user);
  const [profileReady, setProfileReady] = useState(!user);
  const [jobs, setJobs] = useState(() => (user ? [] : readDemoJobs()));
  const [profile, setProfile] = useState(() =>
    user ? initialProfile : readDemoProfile(),
  );
  const [activeStage, setActiveStage] = useState("All roles");
  const [query, setQuery] = useState("");
  const [roleOrder, setRoleOrder] = useState("default");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [activeNav, setActiveNav] = useState("Applications");
  const [appError, setAppError] = useState("");

  useEffect(() => {
    if (!uid) return undefined;
    let active = true;
    let unsubscribeJobs;
    let unsubscribeProfile;

    import("./data/firestore.js")
      .then(({ subscribeToJobs, subscribeToProfile }) => {
        if (!active) return;
        unsubscribeJobs = subscribeToJobs(
          uid,
          (records) => {
            if (!active) return;
            setJobs(records);
            setJobsReady(true);
          },
          () => {
            if (!active) return;
            setAppError("Your roles could not be loaded.");
            setJobsReady(true);
          },
        );
        unsubscribeProfile = subscribeToProfile(
          uid,
          (savedProfile) => {
            if (!active) return;
            setProfile(savedProfile);
            setProfileReady(true);
          },
          () => {
            if (!active) return;
            setAppError("Your skill profile could not be loaded.");
            setProfileReady(true);
          },
        );
      })
      .catch(() => {
        if (!active) return;
        setAppError("Firestore could not start. Check the project setup.");
        setJobsReady(true);
        setProfileReady(true);
      });

    return () => {
      active = false;
      unsubscribeJobs?.();
      unsubscribeProfile?.();
    };
  }, [uid]);

  useEffect(() => {
    if (!uid) saveDemoValue("roletrail-demo-jobs", jobs);
  }, [jobs, uid]);

  useEffect(() => {
    if (!uid) saveDemoValue("roletrail-demo-profile", profile);
  }, [profile, uid]);

  useEffect(() => {
    if (activeNav === "Follow-ups") focusWorkspaceHeading("follow-up-title");
  }, [activeNav]);

  const searchQuery = query.trim();
  const hasFilters = Boolean(searchQuery) || activeStage !== "All roles";
  const filteredJobs = useMemo(() => {
    const search = searchQuery.toLowerCase();
    const records = jobs.filter((job) => {
      const stageMatches =
        activeStage === "All roles" || job.stage === activeStage;
      const searchText = [job.role, job.company, job.location]
        .join(" ")
        .toLowerCase();
      return stageMatches && searchText.includes(search);
    });

    if (roleOrder === "company") {
      records.sort((first, second) =>
        first.company.localeCompare(second.company),
      );
    }
    if (roleOrder === "follow-up") {
      records.sort((first, second) => {
        const firstDate = first.stage === "Closed" ? "" : first.followUp;
        const secondDate = second.stage === "Closed" ? "" : second.followUp;
        return (firstDate || "9999").localeCompare(secondDate || "9999");
      });
    }
    return records;
  }, [jobs, activeStage, searchQuery, roleOrder]);

  const counts = useMemo(
    () =>
      jobs.reduce((result, job) => {
        result[job.stage] = (result[job.stage] || 0) + 1;
        return result;
      }, {}),
    [jobs],
  );

  const today = localDateKey();
  const followUpHorizon = new Date();
  followUpHorizon.setDate(followUpHorizon.getDate() + 7);
  const lastFollowUpDay = localDateKey(followUpHorizon);
  const upcomingFollowUps = jobs
    .filter(
      (job) =>
        job.stage !== "Closed" &&
        /^\d{4}-\d{2}-\d{2}$/.test(job.followUp || "") &&
        job.followUp <= lastFollowUpDay,
    )
    .sort((first, second) => first.followUp.localeCompare(second.followUp));
  const jobAnalysis = (job) =>
    analyzeJob(
      `${job.role} ${job.description || ""}`,
      profile.skills || initialProfile.skills,
    );
  const averageMatch = jobs.length
    ? Math.round(
        jobs.reduce((total, job) => total + jobAnalysis(job).score, 0) /
          jobs.length,
      )
    : 0;
  const topRole = jobs.reduce(
    (best, job) =>
      !best || jobAnalysis(job).score > jobAnalysis(best).score
        ? { ...job, match: jobAnalysis(job).score }
        : best,
    null,
  );

  if (!jobsReady || !profileReady)
    return <main className="app-loading">Loading your workspace…</main>;

  function clearFilters() {
    setActiveStage("All roles");
    setQuery("");
  }

  async function addJob(form) {
    const company = form.company.trim();
    const initials = company
      .split(/\s+/)
      .map((word) => word[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
    const today = new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
    }).format(new Date());
    const description = form.description.trim();
    const record = {
      ...form,
      company,
      role: form.role.trim(),
      description,
      initials,
      color: "peach",
      date: today,
      note: "",
      type: "Full-time",
      url: form.url.trim(),
    };
    if (user) {
      const { createJob } = await import("./data/firestore.js");
      await createJob(user.uid, record);
    } else {
      setJobs((current) => [
        { ...record, id: crypto.randomUUID() },
        ...current,
      ]);
    }
    clearFilters();
    setShowAddDialog(false);
  }

  async function updateJobDetails(form) {
    const company = form.company.trim();
    const changes = {
      company,
      initials: company
        .split(/\s+/)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase(),
      role: form.role.trim(),
      location: form.location.trim(),
      salary: form.salary.trim(),
      stage: form.stage,
      url: form.url.trim(),
      description: form.description.trim(),
      followUp: form.followUp,
    };
    if (user) {
      const { updateJob } = await import("./data/firestore.js");
      await updateJob(user.uid, editingJob.id, changes);
    } else {
      setJobs((current) =>
        current.map((job) =>
          job.id === editingJob.id ? { ...job, ...changes } : job,
        ),
      );
    }
    setEditingJob(null);
  }

  async function changeStage(id, stage) {
    if (user) {
      try {
        const { updateJob } = await import("./data/firestore.js");
        await updateJob(user.uid, id, { stage });
      } catch {
        setAppError("The application stage could not be updated.");
      }
      return;
    }
    setJobs((current) =>
      current.map((job) => (job.id === id ? { ...job, stage } : job)),
    );
  }

  function openNote(job) {
    setSelectedNote(job);
  }

  function openAnalysis(job) {
    setSelectedAnalysis(job);
  }

  async function saveProfile(skills) {
    const nextProfile = { skills };
    if (user) {
      const { saveProfile: saveCloudProfile } =
        await import("./data/firestore.js");
      await saveCloudProfile(user.uid, skills);
    }
    setProfile(nextProfile);
    setShowProfileDialog(false);
  }

  async function saveNote({ note, followUp }) {
    if (user) {
      const { updateJob } = await import("./data/firestore.js");
      await updateJob(user.uid, selectedNote.id, { note, followUp });
      setSelectedNote(null);
      return;
    }
    setJobs((current) =>
      current.map((job) =>
        job.id === selectedNote.id ? { ...job, note, followUp } : job,
      ),
    );
    setSelectedNote(null);
  }

  async function deleteJob(job) {
    if (!window.confirm(`Remove ${job.role} at ${job.company}?`)) return;
    if (user) {
      try {
        const { removeJob } = await import("./data/firestore.js");
        await removeJob(user.uid, job.id);
      } catch {
        setAppError("This role could not be removed.");
      }
      return;
    }
    setJobs((current) => current.filter((entry) => entry.id !== job.id));
  }

  function signOutUser() {
    if (user)
      import("./auth.js")
        .then(({ endSession }) => endSession())
        .catch(() => setAppError("Could not sign out. Try again."));
  }

  function openWorkspaceSection(section) {
    setActiveNav(section);
    if (section === "Applications")
      requestAnimationFrame(() => focusWorkspaceHeading("roles-heading"));
  }

  const overdueCount = upcomingFollowUps.filter(
    (job) => job.followUp < today,
  ).length;
  const showAgenda = activeNav === "Follow-ups";

  return (
    <div className="app-shell">
      <header className="workspace-header">
        <div className="header-content">
          <button
            className="brand"
            type="button"
            onClick={() => openWorkspaceSection("Applications")}
            aria-label="Roletrail home"
          >
            <BrandMark />
            <span>roletrail</span>
          </button>
          <nav className="primary-nav" aria-label="Main navigation">
            {[
              ["Applications", "bookmark"],
              ["Follow-ups", "clock"],
            ].map(([label, icon]) => (
              <button
                type="button"
                className="nav-item"
                key={label}
                aria-current={activeNav === label ? "page" : undefined}
                onClick={() => openWorkspaceSection(label)}
              >
                <Icon name={icon} size={17} />
                {label}
                {label === "Follow-ups" && overdueCount > 0 && (
                  <span className="nav-count">{overdueCount}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="account-tools">
            <button
              type="button"
              className="icon-button"
              aria-label="Skill settings"
              title="Skill settings"
              onClick={() => setShowProfileDialog(true)}
            >
              <Icon name="settings" />
            </button>
            {!user && onExitDemo && (
              <button
                type="button"
                className="text-button"
                onClick={onExitDemo}
              >
                Sign in
              </button>
            )}
            {user && (
              <button
                type="button"
                className="text-button"
                onClick={signOutUser}
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="page-wrap" id="overview">
        <header className="page-header">
          <div>
            <h1 id="roles-heading" tabIndex={-1}>
              {showAgenda ? "Follow-ups" : "Applications"}
            </h1>
            {showAgenda ? (
              <time className="page-context" dateTime={today}>
                {formatDate(today)}
              </time>
            ) : (
              <p className="page-context">
                {jobs.length} {jobs.length === 1 ? "role" : "roles"}
                {!user && " · Demo, saved in this browser"}
              </p>
            )}
          </div>
          <button
            type="button"
            className="button button-primary add-button"
            onClick={() => setShowAddDialog(true)}
          >
            <Icon name="plus" /> Add role
          </button>
        </header>
        {appError && (
          <div className="app-error" role="alert">
            {appError}
            <button
              type="button"
              onClick={() => setAppError("")}
              aria-label="Dismiss error"
            >
              <Icon name="close" />
            </button>
          </div>
        )}
        {showAgenda && (
          <InsightsPanel
            jobs={jobs}
            counts={counts}
            averageMatch={averageMatch}
            topRole={topRole}
            today={today}
            upcomingFollowUps={upcomingFollowUps}
            onOpenNote={openNote}
          />
        )}
        {!showAgenda && (
          <>
            <section className="roles-section" aria-labelledby="roles-heading">
              <div className="section-heading">
                <div className="section-tools">
                  <label className="search-box">
                    <Icon name="search" size={17} />
                    <span className="visually-hidden">Search roles</span>
                    <input
                      type="search"
                      id="role-search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search roles"
                    />
                  </label>
                  <label className="stage-filter">
                    <span className="visually-hidden">Filter by stage</span>
                    <select
                      value={activeStage}
                      onChange={(event) => setActiveStage(event.target.value)}
                    >
                      {stages.map((stage) => (
                        <option key={stage} value={stage}>
                          {stage === "All roles" ? "All stages" : stage}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="role-sort">
                    <label className="visually-hidden" htmlFor="role-order">
                      Sort roles
                    </label>
                    <select
                      id="role-order"
                      value={roleOrder}
                      onChange={(event) => setRoleOrder(event.target.value)}
                    >
                      <option value="default">Default order</option>
                      <option value="follow-up">Next follow-up</option>
                      <option value="company">Company A–Z</option>
                    </select>
                  </div>
                </div>
              </div>
              {hasFilters && (
                <div className="active-filters">
                  <span className="filter-summary" role="status">
                    Filters active
                    {activeStage !== "All roles" && ` · ${activeStage}`}
                    {searchQuery && ` · “${searchQuery}”`}
                  </span>
                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={() => {
                      clearFilters();
                      document.getElementById("role-search").focus();
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              )}
              <div className="job-list" aria-live="polite">
                {filteredJobs.length > 0 && (
                  <div className="list-columns" aria-hidden="true">
                    <span>Role</span>
                    <span>Stage</span>
                    <span>Follow-up</span>
                    <span>Skills</span>
                    <span />
                  </div>
                )}
                {filteredJobs.length ? (
                  filteredJobs.map((job) => (
                    <JobRow
                      job={job}
                      analysis={jobAnalysis(job)}
                      today={today}
                      key={job.id}
                      onStageChange={changeStage}
                      onToggleNote={openNote}
                      onEdit={setEditingJob}
                      onRemove={deleteJob}
                      onViewMatch={openAnalysis}
                    />
                  ))
                ) : (
                  <div className="empty-state">
                    <span className="empty-mark">
                      <Icon name="search" size={22} />
                    </span>
                    <h2>{hasFilters ? "No matching roles" : "No roles yet"}</h2>
                    <p>
                      {hasFilters
                        ? "Try another search or choose a different stage."
                        : "Add a role to track its stage and follow-up date."}
                    </p>
                  </div>
                )}
              </div>
              <div className="list-footer">
                <span>
                  Showing {filteredJobs.length} of {jobs.length} roles
                </span>
              </div>
            </section>
          </>
        )}
      </main>

      {showAddDialog && (
        <JobDialog
          job={null}
          onClose={() => setShowAddDialog(false)}
          onSave={addJob}
        />
      )}
      {editingJob && (
        <JobDialog
          job={editingJob}
          onClose={() => setEditingJob(null)}
          onSave={updateJobDetails}
        />
      )}
      {showProfileDialog && (
        <ProfileDialog
          skills={profile.skills || initialProfile.skills}
          onClose={() => setShowProfileDialog(false)}
          onSave={saveProfile}
        />
      )}
      {selectedNote && (
        <NoteDialog
          job={selectedNote}
          onClose={() => setSelectedNote(null)}
          onSave={saveNote}
        />
      )}
      {selectedAnalysis && (
        <MatchDialog
          job={selectedAnalysis}
          skills={profile.skills || initialProfile.skills}
          onClose={() => setSelectedAnalysis(null)}
        />
      )}
    </div>
  );
}

function NoteDialog({ job, onClose, onSave }) {
  const [note, setNote] = useState(job.note || "");
  const [followUp, setFollowUp] = useState(
    /^\d{4}-\d{2}-\d{2}$/.test(job.followUp || "") ? job.followUp : "",
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (saving) return;
    setError("");
    setSaving(true);
    try {
      await onSave({ note, followUp });
    } catch {
      setError("Your note could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      className="note-dialog"
      labelledBy="note-title"
      onClose={onClose}
      saving={saving}
    >
      <div className="dialog-heading">
        <div>
          <h2 id="note-title">Note and follow-up</h2>
          <p className="dialog-intro">
            {job.role} · {job.company}
          </p>
        </div>
        <button
          className="icon-button"
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close dialog"
        >
          <Icon name="close" />
        </button>
      </div>
      <label className="note-input-label">
        Your private note
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows="5"
          placeholder="Contacts, interview prep, or next steps"
        />
      </label>
      <label className="note-input-label followup-field">
        Next follow-up
        <input
          type="date"
          value={followUp}
          onChange={(event) => setFollowUp(event.target.value)}
        />
      </label>
      {followUp && (
        <button
          className="text-button clear-follow-up"
          type="button"
          disabled={saving}
          onClick={() => setFollowUp("")}
        >
          Clear follow-up date
        </button>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button className="button button-quiet" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="button button-primary"
          type="button"
          onClick={save}
          disabled={saving}
        >
          Save note <Icon name="arrow" size={16} />
        </button>
      </div>
    </Modal>
  );
}

export default App;
