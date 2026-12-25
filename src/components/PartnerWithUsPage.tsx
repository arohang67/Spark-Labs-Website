import React, { useState } from 'react';
import { Building2, CheckCircle2, Handshake, HeartHandshake, Mail } from 'lucide-react';
import { LIBRARY_BRANCHES } from '../data/defaultContent';
import { validateEnrollmentInput } from '../lib/rules';
import { useSpark } from '../context/SparkContext';

export function PartnerWithUsPage() {
  const { visitorId, refreshUnreadNotifications } = useSpark();
  const [orgName, setOrgName] = useState('');
  const [contact, setContact] = useState('');
  const [focus, setFocus] = useState('Study Supplies Sponsor');
  const [branch, setBranch] = useState<string>('South Riding');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const err = validateEnrollmentInput({
      roleType: 'sponsor',
      fullName: orgName,
      contact,
    });
    if (err) {
      setFeedback({ ok: false, msg: err });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roleType: 'sponsor',
          fullName: orgName,
          contact,
          gradeBand: focus,
          branch,
          notes,
          visitorId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Could not submit inquiry.' });
      } else {
        setFeedback({
          ok: true,
          msg: `Partnership inquiry logged (${data.id || 'confirmed'})! Arohan and our student board will reach out shortly.`,
        });
        setOrgName('');
        setContact('');
        setNotes('');
        void refreshUnreadNotifications();
      }
    } catch {
      setFeedback({ ok: false, msg: 'Network error sending inquiry. Please retry.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-[#0c0f1a] py-14 text-white sm:py-20">
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-widest text-[#f26419] uppercase">
            <Handshake className="h-4 w-4" />
            <span>Support SPARK Labs</span>
          </div>
          <h1 className="font-display mt-2 text-[clamp(2.2rem,4vw,3.3rem)] leading-[1.06] font-extrabold text-white">
            Partner With Us.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#b5bdd4]">
            Team up with Freedom High School students, PTSA liaisons, and Loudoun &amp; Fairfax public libraries to keep K–8 mentoring, study binders, and pantry drives 100% free for local working families.
          </p>
        </div>

        {/* Partnership Paths */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: <Building2 className="h-5 w-5 text-[#f26419]" />,
              title: 'Study Supplies Sponsor',
              desc: 'Fund binders, Virginia SOL math & reading packets, calculators, and workshop supplies with public receipt logging.',
            },
            {
              icon: <HeartHandshake className="h-5 w-5 text-[#db2777]" />,
              title: 'PTSA & Pantry Partner',
              desc: 'Co-host quarterly Freedom HS PTSA fundraisers and food pantry deliveries for Dulles South and Loudoun Hunger Relief.',
            },
            {
              icon: <Handshake className="h-5 w-5 text-[#38bdf8]" />,
              title: 'School & Club Collaborator',
              desc: 'Connect your school club, local library, or Title I family liaison to bring free mentoring to more K–8 students.',
            },
          ].map((item) => (
            <div key={item.title} className="spark-card-dark p-5">
              {item.icon}
              <h2 className="font-display mt-3 text-lg font-extrabold text-white">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#b5bdd4]">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Form Styled like Sign Up for Jan 23 */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form onSubmit={handleSubmit} className="spark-card-dark p-6 sm:p-8 lg:col-span-8">
            <h2 className="font-display text-2xl font-extrabold text-white">
              Start a Partnership Conversation
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="partner-name" className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
                  Organization or Full Name *
                </label>
                <input
                  id="partner-name"
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Business, PTSA, school, or your name"
                  className="w-full rounded border-2 border-[#334155] bg-[#0c0f1a] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#db2777] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="partner-contact" className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
                  Email or Phone *
                </label>
                <input
                  id="partner-contact"
                  type="text"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="partner@organization.org"
                  className="w-full rounded border-2 border-[#334155] bg-[#0c0f1a] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#db2777] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="partner-focus" className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
                  Partnership Focus
                </label>
                <select
                  id="partner-focus"
                  value={focus}
                  onChange={(e) => setFocus(e.target.value)}
                  className="w-full rounded border-2 border-[#334155] bg-[#0c0f1a] px-3.5 py-2.5 text-sm text-white focus:border-[#db2777] focus:outline-none"
                >
                  <option value="Study Supplies Sponsor">Study Supplies Sponsor</option>
                  <option value="PTSA Pantry Partner">PTSA Pantry Partner</option>
                  <option value="School / Library Liaison">School / Library Liaison</option>
                  <option value="Points Shop Gift Card Sponsor">Points Shop Gift Card Sponsor</option>
                  <option value="Community Donation">Community Donation</option>
                </select>
              </div>
              <div>
                <label htmlFor="partner-branch" className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
                  Primary Region / Branch
                </label>
                <select
                  id="partner-branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full rounded border-2 border-[#334155] bg-[#0c0f1a] px-3.5 py-2.5 text-sm text-white focus:border-[#db2777] focus:outline-none"
                >
                  {LIBRARY_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                  <option value="All Loudoun & Fairfax">All Loudoun &amp; Fairfax</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="partner-notes" className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
                How would you like to collaborate?
              </label>
              <textarea
                id="partner-notes"
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share sponsorship ideas, supplies, volunteer groups, or event dates..."
                className="w-full rounded border-2 border-[#334155] bg-[#0c0f1a] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#db2777] focus:outline-none"
              />
            </div>

            {feedback && (
              <div
                role="status"
                className={`mt-4 flex items-center gap-2 rounded border-2 px-4 py-2.5 text-sm font-semibold ${
                  feedback.ok
                    ? 'border-[#169c4b] bg-[#169c4b]/20 text-[#e8fdf5]'
                    : 'border-[#f26419] bg-[#f26419]/20 text-white'
                }`}
              >
                {feedback.ok && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ade80]" />}
                <span>{feedback.msg}</span>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="lego-btn lego-btn-orange px-6 py-2.5 text-sm disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Partnership Inquiry'}
              </button>
              <span className="text-xs text-[#b5bdd4]">100% Receipt-Logged Public Transparency</span>
            </div>
          </form>

          <aside className="spark-card-dark flex flex-col justify-between p-6 lg:col-span-4">
            <div>
              <Mail className="h-6 w-6 text-[#f26419]" />
              <h3 className="font-display mt-3 text-xl font-bold text-white">Direct Board Contact</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#b5bdd4]">
                Prefer to reach out directly? Email Arohan Gogoi (President &amp; PTSA Lead) to coordinate sponsorships, pantry drives, or club events:
              </p>
              <a
                href="mailto:arohang6@gmail.com"
                className="mt-4 inline-block font-mono-tabular text-sm font-bold text-[#f26419] underline underline-offset-4 hover:text-white"
              >
                arohang6@gmail.com
              </a>
            </div>

            <div className="mt-8 border-t border-[#2a3352] pt-5 text-xs text-[#b5bdd4]">
              <div className="font-bold text-white">Public Ledger Promise</div>
              <p className="mt-1 leading-relaxed">
                Every contribution and Freedom HS PTSA disbursement is recorded openly with itemized receipts so partners see exact student impact.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
