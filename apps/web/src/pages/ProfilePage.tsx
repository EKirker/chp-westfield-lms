import { Link } from 'react-router-dom';
import { useProfile } from '../api/hooks';
import type { EnrollmentStatus, ProgramDeclaration } from '../api/types';
import { initials, parseISODate } from '../lib/format';
import { PageHeader } from '../components/PageHeader';
import { SettingsIcon } from '../components/Icons';

const STATUS_LABEL: Record<EnrollmentStatus, string> = {
  active: 'Active', leave: 'On leave', graduated: 'Graduated', withdrawn: 'Withdrawn',
};
const TYPE_LABEL: Record<ProgramDeclaration['type'], string> = {
  major: 'Major', minor: 'Minor', concentration: 'Concentration',
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const monthYear = (iso: string) => parseISODate(iso).toLocaleDateString([], { month: 'long', year: 'numeric' });
const shortDate = (iso: string) => parseISODate(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

export function ProfilePage() {
  const q = useProfile();
  const p = q.data;

  return (
    <div className="page">
      <PageHeader
        title="Profile"
        actions={<Link to="/settings" className="btn btn--quiet"><SettingsIcon width={18} height={18} />Settings</Link>}
      />

      <div className="page-body">
        {q.isError ? (
          <div className="state-box" role="alert">
            <p>Couldn’t load your profile.</p>
            <button type="button" className="btn" onClick={() => void q.refetch()}>Try again</button>
          </div>
        ) : !p ? (
          <div className="card profile-hero" aria-busy="true" aria-label="Loading profile">
            <div className="avatar avatar--xl skeleton" />
            <div style={{ flex: 1 }}>
              <div className="skeleton skeleton--line" style={{ width: '40%', height: 20 }} />
              <div className="skeleton skeleton--line" style={{ width: '60%' }} />
            </div>
          </div>
        ) : (
          <>
            <section className="card profile-hero" aria-labelledby="profile-name">
              <div className="avatar avatar--xl" aria-hidden="true">{initials(p.user.fullName)}</div>
              <div className="profile-hero__text">
                <h2 id="profile-name" className="profile-hero__name">{p.user.fullName}</h2>
                <p className="muted">Student ID {p.user.universityId} · {p.user.email}</p>
                <div className="badges">
                  <span className={`status status--${p.enrollmentStatus}`}>{STATUS_LABEL[p.enrollmentStatus]}</span>
                  <span className="chip">{cap(p.academicStatus)}</span>
                  {p.programs.filter((x) => x.type === 'major').map((x) => (
                    <span key={x.programId} className="chip">{x.title} major</span>
                  ))}
                </div>
              </div>
            </section>

            <div className="profile-grid">
              <section className="card" aria-labelledby="status-h">
                <h2 id="status-h" className="card__title">Student status</h2>
                <dl className="facts">
                  <div><dt>Academic status</dt><dd>{cap(p.academicStatus)}</dd></div>
                  <div><dt>Enrollment status</dt><dd>{STATUS_LABEL[p.enrollmentStatus]}</dd></div>
                  <div><dt>Student since</dt><dd>{monthYear(p.memberSince)}</dd></div>
                  {p.currentTerm && (
                    <div>
                      <dt>{p.currentTerm.name}</dt>
                      <dd>{p.currentTerm.courseCount} courses · {p.currentTerm.creditHours} credit hours</dd>
                    </div>
                  )}
                </dl>
              </section>

              <section className="card" aria-labelledby="progress-h">
                <h2 id="progress-h" className="card__title">Academic progress</h2>
                <div className="stats">
                  <div className="stat">
                    <span className="stat__value">{p.cumulativeGpa?.toFixed(2) ?? '—'}</span>
                    <span className="stat__label">Cumulative GPA</span>
                  </div>
                  <div className="stat">
                    <span className="stat__value">{p.creditsEarned}</span>
                    <span className="stat__label">Credits earned</span>
                  </div>
                  <div className="stat">
                    <span className="stat__value">{p.currentTerm?.creditHours ?? 0}</span>
                    <span className="stat__label">Credits in progress</span>
                  </div>
                </div>
              </section>

              <section className="card card--wide" aria-labelledby="programs-h">
                <h2 id="programs-h" className="card__title">Programs</h2>
                {p.programs.length === 0 ? (
                  <p className="muted">No major or minor declared yet.</p>
                ) : (
                  <ul className="programs">
                    {p.programs.map((x) => (
                      <li key={x.programId} className="program">
                        <span className={`program__type program__type--${x.type}`}>{TYPE_LABEL[x.type]}</span>
                        <div className="program__text">
                          <span className="program__title">{x.title}</span>
                          <span className="program__meta">
                            {x.parentTitle && <>Within {x.parentTitle} · </>}
                            {x.requiredCreditHours} credit hours required · Declared {shortDate(x.declaredOn)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="card" aria-labelledby="contact-h">
                <h2 id="contact-h" className="card__title">Contact</h2>
                <dl className="facts">
                  <div><dt>University email</dt><dd><a href={`mailto:${p.user.email}`}>{p.user.email}</a></dd></div>
                  <div><dt>Student ID</dt><dd className="tabular">{p.user.universityId}</dd></div>
                </dl>
              </section>
            </div>

            <p className="footnote">
              Your student record is maintained by the Registrar. Contact them if anything here is wrong.
              (This demo shows mock data.)
            </p>
          </>
        )}
      </div>
    </div>
  );
}
