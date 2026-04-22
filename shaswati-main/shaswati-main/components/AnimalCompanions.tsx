import React from 'react';
import { Task, WeeklyStats } from '../types';

interface AnimalCompanionsProps {
  stats: WeeklyStats;
  tasks: Task[];
}

type MascotKind = 'fox' | 'owl' | 'turtle';

const MascotFigure: React.FC<{ kind: MascotKind }> = ({ kind }) => {
  if (kind === 'fox') {
    return (
      <svg viewBox="0 0 160 160" className="mascot-figure" aria-hidden="true">
        <defs>
          <linearGradient id="foxBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffb56b" />
            <stop offset="100%" stopColor="#ff6b3d" />
          </linearGradient>
        </defs>
        <ellipse cx="80" cy="136" rx="38" ry="10" fill="rgba(23,37,84,0.12)" />
        <path d="M40 88c0-24 18-44 40-44s40 20 40 44c0 24-18 38-40 38S40 112 40 88Z" fill="url(#foxBody)" />
        <path d="M48 60 26 34l6 38Z" fill="#ff8d52" />
        <path d="M112 60l22-26-6 38Z" fill="#ff8d52" />
        <path d="M80 74c18 0 34 8 34 24 0 12-14 24-34 24S46 110 46 98c0-16 16-24 34-24Z" fill="#fff6eb" />
        <circle cx="64" cy="86" r="5" fill="#1f2937" />
        <circle cx="96" cy="86" r="5" fill="#1f2937" />
        <path d="M80 92l7 8h-14Z" fill="#1f2937" />
        <path d="M72 104c5 6 11 8 16 0" fill="none" stroke="#7c2d12" strokeWidth="4" strokeLinecap="round" />
        <path d="M116 112c18 2 28 12 28 24 0 8-6 14-16 14-18 0-26-14-28-26Z" fill="#fff1dd" />
      </svg>
    );
  }

  if (kind === 'owl') {
    return (
      <svg viewBox="0 0 160 160" className="mascot-figure" aria-hidden="true">
        <ellipse cx="80" cy="136" rx="36" ry="10" fill="rgba(15,23,42,0.14)" />
        <path d="M44 92c0-30 16-50 36-50 8 0 16 4 22 10 6-6 14-10 22-10 20 0 36 20 36 50 0 24-18 38-40 38H84C62 130 44 116 44 92Z" fill="#24416b" />
        <path d="M68 50 56 28l18 10Z" fill="#24416b" />
        <path d="M92 38l18-10-12 22Z" fill="#24416b" />
        <circle cx="68" cy="82" r="18" fill="#f8fafc" />
        <circle cx="102" cy="82" r="18" fill="#f8fafc" />
        <circle cx="68" cy="82" r="8" fill="#f59e0b" />
        <circle cx="102" cy="82" r="8" fill="#f59e0b" />
        <circle cx="68" cy="82" r="3" fill="#111827" />
        <circle cx="102" cy="82" r="3" fill="#111827" />
        <path d="M80 88l10 10H70Z" fill="#f59e0b" />
        <path d="M56 116c8-8 14-10 24-10s16 2 24 10" fill="none" stroke="#9fb6d0" strokeWidth="5" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 160 160" className="mascot-figure" aria-hidden="true">
      <ellipse cx="80" cy="138" rx="40" ry="10" fill="rgba(17,94,89,0.12)" />
      <ellipse cx="78" cy="92" rx="42" ry="34" fill="#5ab27c" />
      <ellipse cx="78" cy="92" rx="26" ry="20" fill="#98e3a8" />
      <circle cx="120" cy="88" r="18" fill="#78c993" />
      <circle cx="126" cy="84" r="3.5" fill="#123c33" />
      <path d="M130 92c4 4 8 4 12 0" fill="none" stroke="#123c33" strokeWidth="3" strokeLinecap="round" />
      <circle cx="46" cy="84" r="10" fill="#5ab27c" />
      <circle cx="44" cy="112" r="10" fill="#5ab27c" />
      <circle cx="96" cy="118" r="10" fill="#5ab27c" />
      <circle cx="116" cy="116" r="10" fill="#5ab27c" />
      <path d="M58 88h40M66 74h24M66 102h24" stroke="#3f7f58" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
};

export const AnimalCompanions: React.FC<AnimalCompanionsProps> = ({ stats, tasks }) => {
  const pendingCount = tasks.filter((task) => task.status === 'pending').length;
  const completedRate = stats.tasksPlanned > 0
    ? Math.round((stats.tasksCompleted / stats.tasksPlanned) * 100)
    : 0;

  const cards: Array<{
    kind: MascotKind;
    title: string;
    vibe: string;
    value: string;
    className: string;
  }> = [
    {
      kind: 'fox',
      title: 'Sprint Fox',
      vibe: 'Quick momentum',
      value: `${pendingCount} tasks to chase`,
      className: 'mascot-card--fox float-delay-1',
    },
    {
      kind: 'owl',
      title: 'Focus Owl',
      vibe: 'Sharp attention',
      value: `${stats.performance}% performance`,
      className: 'mascot-card--owl float-delay-2',
    },
    {
      kind: 'turtle',
      title: 'Calm Turtle',
      vibe: 'Steady rhythm',
      value: `${stats.hoursToday.toFixed(1)} hours today`,
      className: 'mascot-card--turtle float-delay-3',
    },
  ];

  return (
    <section className="dashboard-hero animate-fade-in-up">
      <div className="dashboard-hero-copy">
        <span className="hero-chip">Focus Safari</span>
        <h2 className="dashboard-hero-title">A softer dashboard with tiny moving companions.</h2>
        <p className="dashboard-hero-text">
          Your study flow now lives inside a brighter scene with animated animal guides, layered cards,
          and a more playful sense of progress.
        </p>

        <div className="hero-pill-row">
          <div className="hero-pill">
            <span>Completion</span>
            <strong>{completedRate}%</strong>
          </div>
          <div className="hero-pill">
            <span>Focus Hours</span>
            <strong>{stats.hoursToday.toFixed(1)}h</strong>
          </div>
          <div className="hero-pill">
            <span>Live Mood</span>
            <strong>{pendingCount <= 2 ? 'Calm' : 'Active'}</strong>
          </div>
        </div>
      </div>

      <div className="mascot-stage">
        {cards.map((card) => (
          <article key={card.kind} className={`mascot-card ${card.className}`}>
            <div className="mascot-card-glow"></div>
            <div className="mascot-badge">{card.vibe}</div>
            <MascotFigure kind={card.kind} />
            <div className="mascot-card-copy">
              <h3>{card.title}</h3>
              <p>{card.value}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
