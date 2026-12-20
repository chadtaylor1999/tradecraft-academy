import React, { useMemo, useState } from 'react';
import { BookA, Search, X } from 'lucide-react';
import { GLOSSARY_TERMS, type GlossaryCategory } from '../data/glossary';

interface GlossaryDrawerProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORIES: Array<'All' | GlossaryCategory> = [
  'All',
  'Basics',
  'Buying & Safety',
  'Chart Clues',
  'Market Times & News',
  'Scorecard',
];

export const GlossaryDrawer: React.FC<GlossaryDrawerProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | GlossaryCategory>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((entry) => {
      if (category !== 'All' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        (entry.acronym ?? '').toLowerCase().includes(q) ||
        entry.simpleMeaning.toLowerCase().includes(q) ||
        entry.analogy.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  if (!open) return null;

  return (
    <div className="drawer-backdrop no-print" onClick={onClose} role="presentation">
      <aside
        className="drawer-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Plain-English Trading Dictionary"
      >
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div className="brand-icon" style={{ width: 32, height: 32 }}>
              <BookA size={17} />
            </div>
            <div>
              <strong style={{ fontSize: 16, color: '#f8fafc', display: 'block' }}>
                Trading Dictionary (A–Z)
              </strong>
              <span className="muted-xs">Every scary trader word translated into everyday English</span>
            </div>
          </div>
          <button type="button" className="btn-close-xs" onClick={onClose} aria-label="Close dictionary">
            <X size={20} />
          </button>
        </div>

        <div className="drawer-controls">
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }}
            />
            <input
              type="text"
              className="search-input"
              style={{ width: '100%', paddingLeft: 32 }}
              placeholder="Search any word or letters (FVG, MNQ, CPI, Short, Stop...)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
          </div>
          <div className="toolbar-group" style={{ marginTop: 8 }}>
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

        <div className="drawer-body">
          {filtered.length === 0 ? (
            <p className="muted-xs" style={{ padding: 12 }}>
              No word matched &ldquo;{query}&rdquo;. Try searching something shorter like &ldquo;stop&rdquo;, &ldquo;gap&rdquo;, or &ldquo;trend&rdquo;.
            </p>
          ) : (
            filtered.map((item) => (
              <div key={item.term} className="glossary-card">
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: 13.5, color: '#f8fafc' }}>{item.term}</strong>
                  {item.acronym && <span className="badge badge-sky">{item.acronym}</span>}
                </div>
                <p style={{ margin: '5px 0 6px', fontSize: 12.5, color: '#e2e8f0' }}>
                  {item.simpleMeaning}
                </p>
                <div className="glossary-analogy">
                  <strong>Think of it like:</strong> {item.analogy}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
