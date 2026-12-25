import React, { useState } from 'react';
import { Mail, UserPlus, CheckCircle2 } from 'lucide-react';
import { OPEN_BOARD_POSITIONS, TEAM_OFFICERS } from '../data/defaultContent';
import { EditableText } from './EditableText';
import { LegoBrickDecor, MeshedGearsDecor, ToyTopDecor } from './PlayfulOrnaments';
import { useSpark } from '../context/SparkContext';

const ACCENT_MAP = {
  orange: '#f26419',
  blue: '#2563eb',
  green: '#169c4b',
  pink: '#db2777',
  purple: '#7c3aed',
};

export function TeamPage() {
  const { visitorId } = useSpark();
  const [selectedRole, setSelectedRole] = useState(OPEN_BOARD_POSITIONS[0].title);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [grade, setGrade] = useState('Grade 10');
  const [statement, setStatement] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (name.trim().length < 2 || !email.includes('@')) {
      setStatusMsg({ ok: false, text: 'Enter your full name and a valid email address.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roleType: 'board-role',
          fullName: name,
          contact: email,
          gradeBand: grade,
          branch: 'Freedom High School',
          notes: `Position: ${selectedRole} — ${statement}`,
          visitorId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ ok: false, text: data.error || 'Application failed.' });
      } else {
        setStatusMsg({
          ok: true,
          text: `Application received for ${selectedRole}. Our officers will contact you shortly.`,
        });
        setName('');
        setEmail('');
        setStatement('');
      }
    } catch {
      setStatusMsg({ ok: false, text: 'Network error submitting application.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative bg-[#faf7f0] py-14 sm:py-20 dark:bg-[#0d111c]">
      <LegoBrickDecor
        color="#2563eb"
        className="hidden lg:block absolute top-14 right-8 h-9 w-16 rotate-6 opacity-90"
      />
      <MeshedGearsDecor className="hidden lg:block absolute bottom-20 left-6 h-20 w-28 opacity-85" />
      <ToyTopDecor className="hidden xl:block absolute top-72 left-6 h-12 w-12 -rotate-12 opacity-90" />

      <div className="mx-auto max-w-[1220px] px-4 sm:px-6">
        <div className="max-w-3xl">
          <div className="text-xs font-bold tracking-wide text-[#db2777]">
            Our Team · Freedom High School (South Riding, VA)
          </div>
          <EditableText
            contentKey="team.title"
            as="h1"
            className="font-display mt-2 text-[clamp(2.1rem,4vw,3.3rem)] leading-[1.06] font-extrabold text-[#111524] dark:text-[#f3f5fc]"
          />
          <EditableText
            contentKey="team.subtitle"
            as="p"
            multiline
            className="mt-4 text-base leading-relaxed text-[#3c4359] dark:text-[#c7cde0]"
          />
        </div>

        {/* Executive Board Cards (Arohan = PTSA, Ibrahim = MSA & STEM Club, Aadarsh = Treasurer) */}
        <section aria-label="Executive Board" className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {TEAM_OFFICERS.map((officer) => {
            const color = ACCENT_MAP[officer.accent];
            return (
              <article
                key={officer.id}
                className="spark-card spark-card-hover flex flex-col overflow-hidden bg-white dark:bg-[#171d2f]"
              >
                <div className="h-2.5 w-full" style={{ backgroundColor: color }} />
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center gap-4">
                    <div
                      style={{ backgroundColor: color }}
                      className="font-display flex h-14 w-14 shrink-0 items-center justify-center rounded border-[2.5px] border-[#111524] text-xl font-extrabold text-white shadow-[3px_3px_0px_#111524]"
                    >
                      {officer.initials}
                    </div>
                    <div>
                      <div className="text-xs font-bold tracking-wide" style={{ color }}>
                        {officer.role}
                      </div>
                      <h2 className="font-display text-2xl font-extrabold text-[#111524] dark:text-[#f3f5fc]">
                        {officer.name}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-3 text-xs font-semibold text-[#5d647a] dark:text-[#9aa3bd]">
                    {officer.subtitle}
                  </div>

                  <EditableText
                    contentKey={officer.bioKey}
                    as="p"
                    multiline
                    className="mt-4 flex-1 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]"
                  />

                  <div className="mt-5 border-t border-[#dcdde4] pt-4 dark:border-[#2a3352]">
                    <a
                      href={`mailto:${officer.email}`}
                      className="inline-flex items-center gap-2 text-xs font-bold text-[#111524] hover:text-[#db2777] dark:text-[#f3f5fc]"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>{officer.email}</span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Open Board Positions */}
        <section className="mt-16 border-t-[2.5px] border-[#111524] pt-14 dark:border-[#344061]">
          <div className="max-w-2xl">
            <div className="text-xs font-bold tracking-wide text-[#db2777]">Now Recruiting</div>
            <h2 className="font-display mt-1 text-3xl font-extrabold text-[#111524] dark:text-[#f3f5fc]">
              Open Student Leadership Positions
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#3c4359] sm:text-base dark:text-[#c7cde0]">
              We’re still looking for high school students across Loudoun and Fairfax to fill our remaining board seats.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
              {OPEN_BOARD_POSITIONS.map((pos) => {
                const color = ACCENT_MAP[pos.accent];
                const isSelected = selectedRole === pos.title;
                return (
                  <article
                    key={pos.id}
                    className={`spark-card-sm spark-card-hover flex flex-col justify-between bg-white p-5 dark:bg-[#171d2f] ${
                      isSelected ? 'ring-2 ring-[#db2777]' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold" style={{ color }}>
                          Open Seat
                        </span>
                        <span className="text-xs font-medium text-[#5d647a] dark:text-[#9aa3bd]">
                          {pos.commitment}
                        </span>
                      </div>
                      <h3 className="font-display mt-2 text-lg font-bold text-[#111524] dark:text-[#f3f5fc]">
                        {pos.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                        {pos.description}
                      </p>
                    </div>
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => setSelectedRole(pos.title)}
                        className={`rounded border-2 border-[#111524] dark:border-[#344061] px-3 py-1.5 text-xs font-bold cursor-pointer ${
                          isSelected
                            ? 'bg-[#111524] text-white dark:bg-[#db2777]'
                            : 'bg-[#faf7f0] text-[#111524] hover:bg-white dark:bg-[#101524] dark:text-[#e2e8f0]'
                        }`}
                      >
                        {isSelected ? 'Selected to Apply' : 'Select This Role'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <form
              onSubmit={handleApply}
              className="spark-card bg-white p-6 dark:bg-[#171d2f] lg:col-span-5"
            >
              <div className="flex items-center gap-2 text-[#111524] dark:text-[#f3f5fc]">
                <UserPlus className="h-5 w-5 text-[#db2777]" />
                <h3 className="font-display text-xl font-bold">Apply for a Board Role</h3>
              </div>
              <p className="mt-1 text-xs text-[#5d647a] dark:text-[#9aa3bd]">
                No GPA cutoff — reliability and care for younger learners matter most.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="team-role" className="mb-1 block text-xs font-bold text-[#111524] dark:text-[#f3f5fc]">
                    Position
                  </label>
                  <select
                    id="team-role"
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm font-medium text-[#111524] dark:border-[#344061] dark:bg-[#0d111c] dark:text-white"
                  >
                    {OPEN_BOARD_POSITIONS.map((p) => (
                      <option key={p.id} value={p.title}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="team-name" className="mb-1 block text-xs font-bold text-[#111524] dark:text-[#f3f5fc]">
                    Full Name
                  </label>
                  <input
                    id="team-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm text-[#111524] dark:border-[#344061] dark:bg-[#0d111c] dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="team-email" className="mb-1 block text-xs font-bold text-[#111524] dark:text-[#f3f5fc]">
                      Email
                    </label>
                    <input
                      id="team-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@email.com"
                      className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm text-[#111524] dark:border-[#344061] dark:bg-[#0d111c] dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="team-grade" className="mb-1 block text-xs font-bold text-[#111524] dark:text-[#f3f5fc]">
                      Grade
                    </label>
                    <select
                      id="team-grade"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm text-[#111524] dark:border-[#344061] dark:bg-[#0d111c] dark:text-white"
                    >
                      <option>Grade 9</option>
                      <option>Grade 10</option>
                      <option>Grade 11</option>
                      <option>Grade 12</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="team-why" className="mb-1 block text-xs font-bold text-[#111524] dark:text-[#f3f5fc]">
                    Why do you want to help lead SPARK Labs?
                  </label>
                  <textarea
                    id="team-why"
                    rows={3}
                    value={statement}
                    onChange={(e) => setStatement(e.target.value)}
                    placeholder="Share tutoring, MSA, STEM Club, logistics, or PTSA experience..."
                    className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm text-[#111524] dark:border-[#344061] dark:bg-[#0d111c] dark:text-white"
                  />
                </div>
              </div>

              {statusMsg && (
                <div
                  role="status"
                  className={`mt-4 flex items-start gap-2 rounded border-2 px-3.5 py-2.5 text-xs font-semibold ${
                    statusMsg.ok
                      ? 'border-[#169c4b] bg-[#e8fdf5] text-[#111524] dark:bg-[#112a24] dark:text-[#d1fae5]'
                      : 'border-[#f26419] bg-[#fff3eb] text-[#111524] dark:bg-[#2d1a10] dark:text-[#fde68a]'
                  }`}
                >
                  {statusMsg.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#169c4b]" />}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="lego-btn lego-btn-blue mt-5 w-full py-2.5 text-sm disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Board Application'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
