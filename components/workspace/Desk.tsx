'use client';

import { useState } from 'react';
import { useWorkspace } from '@/components/layout/context';
import { Empty, Searchbox } from '@/components/shared/UI';
import {
  BookOpen,
  FolderOpen,
  Kanban,
  Lightbulb,
  List,
  NotebookPen,
  Plus,
} from 'lucide-react';
import { human } from '@/lib/ui';
import { useLocale } from '@/components/shared/Language';

const boardColumns = [
  { key: 'Inbox', statuses: ['Inbox'] },
  { key: 'Exploring', statuses: ['Exploring'] },
  { key: 'Validating', statuses: ['Validating'] },
  { key: 'Experimenting', statuses: ['Experimenting', 'Writing', 'Completed'] },
] as const;

export default function Desk() {
  const { t, number: formatNumber } = useLocale();
  const { data: d, edit, paper } = useWorkspace();
  const [tab, setTab] = useState<'notes' | 'ideas' | 'collections'>('notes');
  const [q, setQ] = useState('');
  const [noteKind, setNoteKind] = useState('');
  const [ideaView, setIdeaView] = useState<'board' | 'list'>('board');

  const qLower = q.toLowerCase();
  const filteredNotes = d.notes.filter(
    (n) =>
      (!noteKind || n.kind === noteKind) &&
      (n.title + ' ' + n.body).toLowerCase().includes(qLower),
  );
  const filteredIdeas = d.ideas.filter((x) =>
    (x.title + ' ' + x.body + ' ' + x.status).toLowerCase().includes(qLower),
  );
  const filteredCollections = d.collections.filter((c) =>
    (c.name + ' ' + (c.description || '')).toLowerCase().includes(qLower),
  );

  const singular =
    tab === 'ideas' ? 'idea' : tab === 'notes' ? 'note' : 'collection';

  return (
    <>
      <div className="metrics desk-metrics">
        {(
          [
            { key: 'notes', Icon: NotebookPen, label: 'Research notes', color: 'mint' },
            { key: 'ideas', Icon: Lightbulb, label: 'Research ideas', color: 'gold' },
            { key: 'collections', Icon: FolderOpen, label: 'Paper collections', color: 'blue' },
          ] as const
        ).map(({ key, Icon, label, color }) => (
          <button
            key={key}
            onClick={() => {
              setTab(key);
              setQ('');
            }}
            aria-pressed={tab === key}
          >
            <span className={'metric-icon ' + color}>
              <Icon size={20} />
            </span>
            <div>
              <small>{t(label)}</small>
              <strong>{formatNumber(d[key].length)}</strong>
            </div>
          </button>
        ))}
      </div>

      <section className="panel">
        <header className="panel-head">
          <div>
            <h2>
              {tab === 'notes'
                ? t('Research notes')
                : tab === 'ideas'
                  ? t('Research ideas')
                  : t('Paper collections')}
            </h2>
            <p>{t('Only visible to you')}</p>
          </div>
          <div className="actions">
            {tab === 'ideas' && (
              <div className="segments">
                <button
                  aria-pressed={ideaView === 'board'}
                  onClick={() => setIdeaView('board')}
                >
                  <Kanban size={12} style={{ display: 'inline', marginRight: 4 }} />
                  {t('Pipeline')}
                </button>
                <button
                  aria-pressed={ideaView === 'list'}
                  onClick={() => setIdeaView('list')}
                >
                  <List size={12} style={{ display: 'inline', marginRight: 4 }} />
                  {t('List')}
                </button>
              </div>
            )}
            <button className="btn primary" onClick={() => edit(tab)}>
              <Plus size={15} />
              {t(`Add ${singular}`)}
            </button>
          </div>
        </header>

        <div className="tools">
          <Searchbox
            value={q}
            onChange={setQ}
            placeholder={t(`Search ${tab}`)}
          />
          {tab === 'notes' && (
            <select
              aria-label={t('Note type')}
              value={noteKind}
              onChange={(e) => setNoteKind(e.target.value)}
            >
              <option value="">{t('All note types')}</option>
              {[
                'READING_NOTE',
                'LITERATURE_REVIEW',
                'RESEARCH_QUESTION',
                'EXPERIMENT_PLAN',
                'GAP_REVIEW',
              ].map((k) => (
                <option key={k} value={k}>
                  {t(human(k))}
                </option>
              ))}
            </select>
          )}
        </div>

        {tab === 'notes' &&
          (filteredNotes.length ? (
            <div className="desk-list">
              {filteredNotes.map((n) => {
                const linkedPaper = n.paperId
                  ? d.papers.find((p) => p.id === n.paperId)
                  : null;
                return (
                  <div className="desk-card" key={n.id}>
                    <div className="tag-row">
                      <span className="status ok">{t(human(n.kind))}</span>
                      {linkedPaper && (
                        <button
                          type="button"
                          className="tag"
                          onClick={() => paper(linkedPaper.id)}
                        >
                          <BookOpen size={11} />{' '}
                          {linkedPaper.shortTitle || linkedPaper.title}
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      className="paper-title"
                      style={{ marginTop: 8, display: 'block', fontSize: 15 }}
                      onClick={() => edit('notes', n.id)}
                    >
                      {n.title}
                    </button>
                    <p style={{ marginTop: 6 }}>{n.body}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty title={t(q ? 'No matching records' : 'No notes yet')}>
              {t(
                'Add a reading note, literature review, research question or experiment plan.',
              )}
            </Empty>
          ))}

        {tab === 'ideas' &&
          (filteredIdeas.length ? (
            ideaView === 'board' ? (
              <div className="kanban-board">
                {boardColumns.map((col) => {
                  const colItems = filteredIdeas.filter((item) =>
                    (col.statuses as readonly string[]).includes(item.status),
                  );
                  return (
                    <div className="kanban-col" key={col.key}>
                      <div className="kanban-head">
                        <span>{t(col.key)}</span>
                        <span className="tag">{colItems.length}</span>
                      </div>
                      {colItems.map((item) => (
                        <button
                          key={item.id}
                          className="kanban-card"
                          onClick={() => edit('ideas', item.id)}
                        >
                          <strong>{item.title}</strong>
                          <p>{item.body}</p>
                          <div className="tag-row" style={{ gap: 4 }}>
                            {item.paperIds.length > 0 && (
                              <span className="spec-pill">
                                {t('{count} papers', {
                                  count: formatNumber(item.paperIds.length),
                                })}
                              </span>
                            )}
                            {item.datasetIds.length > 0 && (
                              <span className="spec-pill">
                                {item.datasetIds.length} {t('Datasets')}
                              </span>
                            )}
                            {item.status !== col.key && (
                              <span className="status ok">{t(item.status)}</span>
                            )}
                          </div>
                        </button>
                      ))}
                      {!colItems.length && (
                        <small style={{ padding: '12px 4px', opacity: 0.65 }}>
                          {t('No ideas in this stage')}
                        </small>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="desk-list">
                {filteredIdeas.map((x) => (
                  <button key={x.id} onClick={() => edit('ideas', x.id)}>
                    <span className="status ok">{t(x.status)}</span>
                    <h3>{x.title}</h3>
                    <p>{x.body}</p>
                  </button>
                ))}
              </div>
            )
          ) : (
            <Empty title={t(q ? 'No matching records' : 'No ideas yet')}>
              {t('Record an idea and link the evidence you want to investigate.')}
            </Empty>
          ))}

        {tab === 'collections' &&
          (filteredCollections.length ? (
            <div className="desk-list">
              {filteredCollections.map((c) => {
                const colPapers = c.paperIds
                  .map((id) => d.papers.find((p) => p.id === id))
                  .filter(Boolean);
                return (
                  <div className="desk-card" key={c.id}>
                    <span className="status">
                      {t('{count} papers', {
                        count: formatNumber(c.paperIds.length),
                      })}
                    </span>
                    <button
                      type="button"
                      className="paper-title"
                      style={{ marginTop: 8, display: 'block', fontSize: 15 }}
                      onClick={() => edit('collections', c.id)}
                    >
                      {c.name}
                    </button>
                    {c.description && <p style={{ marginTop: 5 }}>{c.description}</p>}
                    {colPapers.length > 0 && (
                      <div className="tag-row" style={{ marginTop: 10 }}>
                        {colPapers.slice(0, 7).map((p) => (
                          <button
                            key={p!.id}
                            type="button"
                            className="tag"
                            onClick={() => paper(p!.id)}
                          >
                            {p!.shortTitle || p!.title}
                          </button>
                        ))}
                        {colPapers.length > 7 && (
                          <span className="tag">+{colPapers.length - 7}</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty title={t(q ? 'No matching records' : 'No collections yet')}>
              {t('Group papers for a review or a research project.')}
            </Empty>
          ))}
      </section>
    </>
  );
}
