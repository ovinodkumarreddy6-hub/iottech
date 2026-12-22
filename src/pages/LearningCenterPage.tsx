import { useState } from 'react';
import { BookOpen, Check, Copy, Cpu, Search } from 'lucide-react';
import type { LearningTutorial } from '../types';
import { LEARNING_TUTORIALS } from '../data/catalog';

interface Props {
  onFindPart?: (queryText: string) => void;
}

const TRACKS: Array<'All' | LearningTutorial['track']> = [
  'All',
  'ESP32',
  'Arduino',
  'IoT & Cloud',
  'Robotics',
  'Embedded C',
];

export function LearningCenterPage({ onFindPart }: Props) {
  const [activeTrack, setActiveTrack] = useState<'All' | LearningTutorial['track']>('All');
  const [copiedId, setCopiedId] = useState('');

  const visible =
    activeTrack === 'All'
      ? LEARNING_TUTORIALS
      : LEARNING_TUTORIALS.filter((t) => t.track === activeTrack);

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? '' : prev)), 2000);
  };

  return (
    <div className="space-y-10 pb-16">
      <section className="bg-[#060D1F] text-white border-b border-[#172544]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex items-center gap-2 text-xs font-medium text-[#06B6D4] mb-3">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Electronics Learning Center</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-3 [text-wrap:balance]">
            Practical pinouts, wiring notes, and firmware starters
          </h1>
          <p className="text-sm sm:text-base text-[#94A3B8] max-w-2xl leading-relaxed">
            Step-by-step engineering guides covering ESP32 cloud telemetry, Arduino sensor interfacing, L298N motor control, air quality calibration, and non-blocking Embedded C timers.
          </p>

          <div className="mt-8 flex flex-wrap gap-6 border-b border-[#172544]">
            {TRACKS.map((track) => {
              const active = activeTrack === track;
              return (
                <button
                  key={track}
                  type="button"
                  onClick={() => setActiveTrack(track)}
                  className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#06B6D4] text-white'
                      : 'border-transparent text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {track}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {visible.map((tut) => (
          <article
            key={tut.id}
            className="bg-white border border-[#DCE4F0] rounded-2xl overflow-hidden"
          >
            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 space-y-5">
                <div>
                  <p className="text-xs font-medium text-[#2563EB] mb-2">
                    {tut.track} <span className="text-[#CBD5E1] mx-1">·</span> {tut.difficulty}{' '}
                    <span className="text-[#CBD5E1] mx-1">·</span> {tut.readTime}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#071124] leading-snug mb-2">
                    {tut.title}
                  </h2>
                  <p className="text-sm text-[#475569] leading-relaxed">{tut.summary}</p>
                </div>

                <div className="bg-[#F4F7FB] border border-[#DCE4F0] rounded-xl p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#071124] mb-1.5">
                    <Cpu className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                    <span>Pinout &amp; Wiring Reference</span>
                  </div>
                  <p className="font-mono text-xs text-[#334155] leading-relaxed">{tut.pinout}</p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#071124] mb-2">Required Hardware</p>
                  <ul className="space-y-1.5">
                    {tut.parts.map((part) => (
                      <li key={part} className="flex items-center justify-between gap-3 text-xs text-[#334155] py-1.5 border-b border-[#F1F5F9] last:border-b-0">
                        <span>{part}</span>
                        {onFindPart && (
                          <button
                            type="button"
                            onClick={() => onFindPart(part.split('(')[0].trim())}
                            className="inline-flex items-center gap-1 text-[#2563EB] font-medium hover:underline whitespace-nowrap"
                          >
                            <Search className="w-3 h-3" aria-hidden="true" />
                            Find in catalog
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col">
                <div className="bg-[#060D1F] rounded-xl overflow-hidden flex-1 flex flex-col border border-[#172544]">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[#172544]">
                    <span className="font-mono text-xs text-[#94A3B8]">
                      {tut.track === 'Embedded C' ? 'main_loop.c' : 'sketch.ino'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(tut.id, tut.code)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#CBD5E1] hover:text-white bg-[#13213F] rounded-md transition-colors"
                    >
                      {copiedId === tut.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#06B6D4]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy code</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-5 font-mono text-xs text-[#E2E8F0] leading-relaxed overflow-x-auto flex-1">
                    <code>{tut.code}</code>
                  </pre>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
