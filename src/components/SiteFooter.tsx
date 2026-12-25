import type { PageTab } from '../types/spark';
import { useSpark } from '../context/SparkContext';
import { EditableText } from './EditableText';

interface SiteFooterProps {
  onSelectTab: (tab: PageTab) => void;
  onJumpToSection: (sectionId: string) => void;
}

const BLOCKS = [
  { char: 'S', bg: '#f26419' },
  { char: 'P', bg: '#2563eb' },
  { char: 'A', bg: '#db2777' },
  { char: 'R', bg: '#169c4b' },
  { char: 'K', bg: '#7c3aed' },
];

export function SiteFooter({ onSelectTab, onJumpToSection }: SiteFooterProps) {
  const { auth } = useSpark();
  const isStaff = Boolean(
    auth.isDeveloper || auth.user?.role === 'mentor' || auth.user?.role === 'admin',
  );

  return (
    <footer className="border-t-[2.5px] border-[#111524] bg-white py-12 text-[#111524] dark:border-[#344061] dark:bg-[#141928] dark:text-[#f3f5fc]">
      <div className="mx-auto max-w-[1220px] px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <button
              type="button"
              aria-label="Spark Labs Home"
              onClick={() => onSelectTab('home')}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <span className="flex items-center gap-1" aria-hidden="true">
                {BLOCKS.map((b) => (
                  <span
                    key={b.char}
                    style={{ backgroundColor: b.bg }}
                    className="font-display flex h-7 w-6 items-center justify-center rounded-[2px] border-2 border-[#111524] text-xs font-extrabold text-white"
                  >
                    {b.char}
                  </span>
                ))}
              </span>
              <span className="font-display ml-1 text-base font-extrabold text-[#111524] dark:text-[#f3f5fc]">
                LABS
              </span>
            </button>
            <EditableText
              contentKey="footer.tagline"
              as="p"
              multiline
              className="mt-4 max-w-sm text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]"
            />
            <div className="mt-3 font-mono-tabular text-xs font-semibold text-[#5d647a] dark:text-[#9aa3bd]">
              sparklabsvirginia.com
            </div>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-display text-sm font-extrabold text-[#111524] dark:text-[#f3f5fc]">
              Directory
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#3c4359] dark:text-[#c7cde0]">
              <li>
                <button type="button" onClick={() => onJumpToSection('context')} className="hover:text-[#db2777] cursor-pointer">
                  Context
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onJumpToSection('approach')} className="hover:text-[#db2777] cursor-pointer">
                  Model
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onJumpToSection('programs')} className="hover:text-[#db2777] cursor-pointer">
                  Planning &amp; Scheduling
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onJumpToSection('budget')} className="hover:text-[#db2777] cursor-pointer">
                  Budget
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="font-display text-sm font-extrabold text-[#111524] dark:text-[#f3f5fc]">
              Portal &amp; Connect
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#3c4359] dark:text-[#c7cde0]">
              <li>
                <button type="button" onClick={() => onSelectTab('team')} className="hover:text-[#db2777] cursor-pointer">
                  Our Team &amp; Open Roles
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectTab('newsletter')} className="hover:text-[#db2777] cursor-pointer">
                  {isStaff ? 'Newsletter & Docs' : 'Newsletter'}
                </button>
              </li>
              {auth.user && (
                <li>
                  <button type="button" onClick={() => onSelectTab('dashboard')} className="hover:text-[#db2777] cursor-pointer">
                    Dashboard
                  </button>
                </li>
              )}
              <li>
                <a href="mailto:arohang6@gmail.com" className="font-medium text-[#2563eb] hover:underline dark:text-[#60a5fa]">
                  arohang6@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[#dcdde4] pt-6 text-xs text-[#5d647a] sm:flex-row dark:border-[#2a3352] dark:text-[#9aa3bd]">
          <span>SPARK Labs Virginia · Launching January 23, 2027</span>
          <span>sparklabsvirginia.com</span>
        </div>
      </div>
    </footer>
  );
}
