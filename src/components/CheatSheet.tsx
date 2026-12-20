import React, { useMemo, useState } from 'react';
import { Printer, Search, ShieldAlert, Sparkles } from 'lucide-react';
import {
  CHEAT_SHEET_CARDS,
  KILLZONE_TABLE,
  PLAYBOOK_COMPARISON,
  SCAM_RED_FLAGS,
} from '../data/cheatSheetData';
import { INSTRUMENTS } from '../data/instruments';
import { PatternDiagram } from './PatternDiagrams';

const CATEGORIES = [
  'All',
  'Step 1: Basics',
  'Chart Clues (ICT)',
  '30-Min Routine',
  '3-Step Plan (A.C.T.)',
  'Safety & Risk',
] as const;

export const CheatSheet: React.FC = () => {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEAT_SHEET_CARDS.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.rules.some((r) => r.toLowerCase().includes(q)) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const futuresSpecs = INSTRUMENTS.filter((i) => i.assetClass === 'futures');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Picture Cheat Sheet (Plain English)</h1>
          <p>
            Easy drawings explaining every popular trading clue — print this out and keep it right next to the computer!
          </p>
        </div>
        <button type="button" className="btn btn-primary no-print" onClick={() => window.print()}>
          <Printer size={15} />
          Print / Save PDF
        </button>
      </div>

      <div className="filter-row no-print">
        <div style={{ position: 'relative' }}>
          <Search
            size={14}
            style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }}
          />
          <input
            type="text"
            className="search-input"
            style={{ paddingLeft: 30 }}
            placeholder="Search gap, fakeout, blue line, safety stop..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="toolbar-group">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip-toggle ${category === cat ? 'on' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="cards-grid-2">
        {filtered.map((card) => (
          <article key={card.id} className="card cs-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span
                className={`badge ${
                  card.category === 'Chart Clues (ICT)'
                    ? 'badge-sky'
                    : card.category === '30-Min Routine'
                      ? 'badge-gold'
                      : card.category === 'Safety & Risk'
                        ? 'badge-bear'
                        : 'badge-bull'
                }`}
              >
                {card.category}
              </span>
            </div>
            <div>
              <h3>{card.title}</h3>
              <div className="muted-xs" style={{ color: '#cbd5e1' }}>
                {card.tagline}
              </div>
            </div>
            <PatternDiagram id={card.diagram} height={152} />
            <p style={{ margin: 0, fontSize: 13 }}>{card.summary}</p>
            <ul className="cs-rules">
              {card.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <div className="cs-callout alert-danger">
              <strong>Watch Out For:</strong> {card.commonMistake}
            </div>
            <div className="cs-callout alert-ok">
              <strong>Easy Tip:</strong> {card.proTip}
            </div>
          </article>
        ))}
      </div>

      <h2 className="section-title">
        <Sparkles size={18} className="text-sky" />
        The 3 Game Plans Side-by-Side
      </h2>
      <div className="cards-grid-3">
        {PLAYBOOK_COMPARISON.map((pb) => (
          <div key={pb.name} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 15.5, color: '#f8fafc' }}>{pb.name}</h3>
            <div className="muted-xs">
              <strong style={{ color: '#cbd5e1' }}>Best for:</strong> {pb.bestFor}
            </div>
            <div className="muted-xs">
              <strong style={{ color: '#38bdf8' }}>Best Hours:</strong> {pb.windows}
            </div>
            <div className="muted-xs">
              <strong style={{ color: '#cbd5e1' }}>Chart Style:</strong> {pb.chart}
            </div>
            <div className="muted-xs">
              <strong style={{ color: '#cbd5e1' }}>Tools Used:</strong> {pb.indicators}
            </div>
            <ol className="cs-rules" style={{ marginTop: 4 }}>
              {pb.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        ))}
      </div>

      <h2 className="section-title">Best Times of Day to Watch (New York / Eastern Time)</h2>
      <div className="card data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Time Window</th>
              <th>Hours (Eastern Time)</th>
              <th>Energy Level</th>
              <th>What Usually Happens</th>
            </tr>
          </thead>
          <tbody>
            {KILLZONE_TABLE.map((row) => (
              <tr key={row.session}>
                <td className="strong">{row.session}</td>
                <td className="mono text-sky">{row.hoursEt}</td>
                <td>
                  <span
                    className={`badge ${
                      row.activity.includes('BEST')
                        ? 'badge-bull'
                        : row.activity.includes('TRAP') || row.activity.includes('Spike')
                          ? 'badge-gold'
                          : 'badge-muted'
                    }`}
                  >
                    {row.activity}
                  </span>
                </td>
                <td>{row.playbook}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="section-title">How Much Does 1 Point Cost? (Small Starter vs. Huge)</h2>
      <div className="card data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>What It Tracks</th>
              <th>$ Per 1 Point</th>
              <th>Tiny Step (Tick)</th>
              <th>$ Per Tiny Step</th>
              <th>If Price Drops 20 Pts</th>
              <th>Safe for Learning?</th>
            </tr>
          </thead>
          <tbody>
            {futuresSpecs.map((inst) => (
              <tr key={inst.id}>
                <td className="mono strong">{inst.id}</td>
                <td>{inst.shortName}</td>
                <td className="mono">${inst.pointValue.toFixed(2)}</td>
                <td className="mono">{inst.tickSize}</td>
                <td className="mono">${inst.tickValue.toFixed(2)}</td>
                <td className={`mono strong ${inst.pointValue >= 20 ? 'text-bear' : 'text-bull'}`}>
                  -${(20 * inst.pointValue).toFixed(0)}
                </td>
                <td>
                  {inst.warning ? (
                    <span className="badge badge-bear">Too Big (Practice Only)</span>
                  ) : (
                    <span className="badge badge-bull">Yes — Small Starter</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="scam-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <ShieldAlert size={18} className="text-bear" />
          <strong style={{ color: '#fecaca', fontSize: 15 }}>Stay Safe From Online Scammers!</strong>
        </div>
        <ul className="cs-rules" style={{ color: '#fecaca' }}>
          {SCAM_RED_FLAGS.map((flag) => (
            <li key={flag}>{flag}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
