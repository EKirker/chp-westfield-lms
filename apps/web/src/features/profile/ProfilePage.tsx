import type { EnrollmentStatus, ProgramDeclaration } from '@lms/shared';
import { useProfile } from '@/shared/api/hooks';
import { PageBody, PageHeader } from '@/shared/layout/PageLayout';
import { cx } from '@/shared/lib/cx';
import { parseISODate } from '@/shared/lib/format';
import { pathTo } from '@/shared/navigation/pages';
import { Avatar } from '@/shared/ui/Avatar';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { Card, CardTitle } from '@/shared/ui/Card';
import { Chip } from '@/shared/ui/Chip';
import { SettingsIcon } from '@/shared/ui/icons';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StateBox } from '@/shared/ui/StateBox';
import s from './ProfilePage.module.css';

const STATUS_LABEL: Record<EnrollmentStatus, string> = {
  active: 'Active',
  leave: 'On leave',
  graduated: 'Graduated',
  withdrawn: 'Withdrawn',
};
const TYPE_LABEL: Record<ProgramDeclaration['type'], string> = {
  major: 'Major',
  minor: 'Minor',
  concentration: 'Concentration',
};
const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);
const monthYear = (iso: string) => parseISODate(iso).toLocaleDateString([], { month: 'long', year: 'numeric' });
const shortDate = (iso: string) =>
  parseISODate(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

export function ProfilePage() {
  const q = useProfile();
  const p = q.data;

  return (
    <div>
      <PageHeader
        title="Profile"
        actions={
          <ButtonLink to={pathTo('settings')} variant="quiet">
            <SettingsIcon width={18} height={18} />
            Settings
          </ButtonLink>
        }
      />

      <PageBody>
        {q.isError ? (
          <StateBox role="alert">
            <p>Couldn’t load your profile.</p>
            <Button onClick={() => void q.refetch()}>Try again</Button>
          </StateBox>
        ) : !p ? (
          <Card className={s.hero} aria-busy="true" aria-label="Loading profile">
            <Avatar name={undefined} size="xl" />
            <div style={{ flex: 1 }}>
              <Skeleton variant="line" width="40%" height={20} />
              <Skeleton variant="line" width="60%" />
            </div>
          </Card>
        ) : (
          <>
            <Card as="section" className={s.hero} aria-labelledby="profile-name">
              <Avatar name={p.user.fullName} size="xl" />
              <div className={s.heroText}>
                <h2 id="profile-name" className={s.heroName}>
                  {p.user.fullName}
                </h2>
                <p className="muted">
                  Student ID {p.user.universityId} · {p.user.email}
                </p>
                <div className={s.badges}>
                  <span className={cx(s.status, s[p.enrollmentStatus])}>{STATUS_LABEL[p.enrollmentStatus]}</span>
                  <Chip>{cap(p.academicStatus)}</Chip>
                  {p.programs
                    .filter((x) => x.type === 'major')
                    .map((x) => (
                      <Chip key={x.programId}>{x.title} major</Chip>
                    ))}
                </div>
              </div>
            </Card>

            <div className={s.grid}>
              <Card as="section" aria-labelledby="status-h">
                <CardTitle id="status-h">Student status</CardTitle>
                <dl className={s.facts}>
                  <div>
                    <dt>Academic status</dt>
                    <dd>{cap(p.academicStatus)}</dd>
                  </div>
                  <div>
                    <dt>Enrollment status</dt>
                    <dd>{STATUS_LABEL[p.enrollmentStatus]}</dd>
                  </div>
                  <div>
                    <dt>Student since</dt>
                    <dd>{monthYear(p.memberSince)}</dd>
                  </div>
                  {p.currentTerm && (
                    <div>
                      <dt>{p.currentTerm.name}</dt>
                      <dd>
                        {p.currentTerm.courseCount} courses · {p.currentTerm.creditHours} credit hours
                      </dd>
                    </div>
                  )}
                </dl>
              </Card>

              <Card as="section" aria-labelledby="progress-h">
                <CardTitle id="progress-h">Academic progress</CardTitle>
                <div className={s.stats}>
                  <Stat value={p.cumulativeGpa?.toFixed(2) ?? '—'} label="Cumulative GPA" />
                  <Stat value={p.creditsEarned} label="Credits earned" />
                  <Stat value={p.currentTerm?.creditHours ?? 0} label="Credits in progress" />
                </div>
              </Card>

              <Card as="section" className={s.wide} aria-labelledby="programs-h">
                <CardTitle id="programs-h">Programs</CardTitle>
                {p.programs.length === 0 ? (
                  <p className="muted">No major or minor declared yet.</p>
                ) : (
                  <ul className={s.programs}>
                    {p.programs.map((x) => (
                      <li key={x.programId} className={s.program}>
                        <span className={cx(s.programType, x.type === 'major' && s.major)}>{TYPE_LABEL[x.type]}</span>
                        <div className={s.programText}>
                          <span className={s.programTitle}>{x.title}</span>
                          <span className={s.programMeta}>
                            {x.parentTitle && <>Within {x.parentTitle} · </>}
                            {x.requiredCreditHours} credit hours required · Declared {shortDate(x.declaredOn)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card as="section" aria-labelledby="contact-h">
                <CardTitle id="contact-h">Contact</CardTitle>
                <dl className={s.facts}>
                  <div>
                    <dt>University email</dt>
                    <dd>
                      <a href={`mailto:${p.user.email}`}>{p.user.email}</a>
                    </dd>
                  </div>
                  <div>
                    <dt>Student ID</dt>
                    <dd className="tabular">{p.user.universityId}</dd>
                  </div>
                </dl>
              </Card>
            </div>

            <p className={s.footnote}>
              Your student record is maintained by the Registrar. Contact them if anything here is wrong. (This demo
              shows mock data.)
            </p>
          </>
        )}
      </PageBody>
    </div>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className={s.stat}>
      <span className={s.statValue}>{value}</span>
      <span className={s.statLabel}>{label}</span>
    </div>
  );
}
