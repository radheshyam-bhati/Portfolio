import { useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, ChevronDown, ChevronRight, Code2, FileCode2, Folder, FolderOpen,
  GitBranch, PanelLeft, Youtube,
} from 'lucide-react';
import { GITHUB_USERNAME } from '../config/github';
import { entriesAt, permalink, snapshot } from '../services/publicSource';
import SourceViewer from './SourceViewer';
import './repositoryViews.css';

function RepositoryLink({ project, path }) {
  return <a href={permalink(project, path)} target="_blank" rel="noopener noreferrer">Open on GitHub ↗</a>;
}

function PathButtons({ project, path, onPath }) {
  const parts = path ? path.split('/') : [];
  return (
    <>
      <button type="button" onClick={() => onPath('')}>{project.repoName}</button>
      {parts.map((name, i) => (
        <span key={i}> / <button type="button" onClick={() => onPath(parts.slice(0, i + 1).join('/'))}>{name}</button></span>
      ))}
    </>
  );
}

function SourceStatus({ project }) {
  const entry = snapshot(project);
  return entry
    ? <span>Selected files · {entry.commit.slice(0, 7)}</span>
    : <span>Source unavailable in this workspace.</span>;
}

function FileList({ items, onSelect, onOpen, selected }) {
  return (
    <div className="repo-list" aria-label="Files and folders">
      {items.map((item, index) => (
        <button
          key={item.path}
          type="button"
          aria-pressed={selected?.path === item.path}
          onClick={(event) => {
            onSelect(item);
            if (event.detail === 0) onOpen(item);
          }}
          onDoubleClick={() => onOpen(item)}
          onKeyDown={(event) => {
            if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
            event.preventDefault();
            const next = index + (event.key === 'ArrowDown' ? 1 : -1);
            if (!items[next]) return;
            event.currentTarget.parentElement.children[next].focus();
            onSelect(items[next]);
          }}
        >
          {item.folder ? <Folder color="#9cdcff" fill="#42a9ed" size={17} /> : <FileCode2 size={16} />}
          {item.name}
        </button>
      ))}
    </div>
  );
}

export function FinderView({ initial, items, folders, apps, onOpenHash, onCode, renderDetails }) {
  const [history, setHistory] = useState([{ section: initial }]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const { section, project, path = '' } = history[index];
  const current = project || selected?.project;
  const main = useRef(null);
  const locations = { portfolio: 'Portfolio', projects: 'Projects', applications: 'Applications' };

  function travel(next) {
    if (next < 0 || next >= history.length) return;
    setSelected(null);
    setIndex(next);
  }

  function visit(section, project, path = '') {
    setSelected(null);
    setHistory([...history.slice(0, index + 1), { section, project, path }]);
    setIndex(index + 1);
  }

  useLayoutEffect(() => {
    main.current.scrollTop = 0;
    const crumbs = main.current.previousElementSibling.querySelector('.repo-crumbs');
    crumbs.scrollLeft = crumbs.scrollWidth;
    if (index) main.current.querySelector('button')?.focus({ preventScroll: true });
  }, [index]);

  const entries = project ? entriesAt(project, path) : items.map((item) => ({
    name: item.repoName, path: item.repoName, folder: true, project: item,
  }));

  function open(item) {
    if (item.project) visit('projects', item.project);
    else if (item.folder) visit('projects', project, item.path);
    else onCode(project, item.path);
  }

  return (
    <div className="finder-layout" onKeyDown={(event) => {
      if (!event.altKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      travel(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }}>
      <aside className="finder-sidebar" aria-label="Finder sidebar">
        <div className="finder-sidebar-group">
          <span className="finder-sidebar-label">Locations</span>
          {Object.entries(locations).map(([id, label]) => (
            <button type="button" key={id} aria-current={section === id ? 'page' : undefined} onClick={() => visit(id)}>
              <FolderOpen size={14} />{label}
            </button>
          ))}
        </div>
        <div className="finder-sidebar-group">
          <span className="finder-sidebar-label">Favorites</span>
          <button type="button" onClick={() => onOpenHash('#youtube')}><Youtube size={15} color="#ff6363" />YouTube</button>
        </div>
      </aside>
      <div className="finder-main">
        <nav className="finder-path" aria-label="Finder navigation">
          <button type="button" aria-label="Back" disabled={!index} onClick={() => travel(index - 1)}><ArrowLeft size={15} /></button>
          <button type="button" aria-label="Forward" disabled={index === history.length - 1} onClick={() => travel(index + 1)}><ArrowRight size={15} /></button>
          <div className="repo-crumbs">
            <button type="button" onClick={() => visit(section)}>{locations[section]}</button>
            {project && <> / <PathButtons project={project} path={path} onPath={(next) => visit(section, project, next)} /></>}
          </div>
        </nav>
        <div ref={main} className="finder-scroll">
          {section === 'portfolio' && (
            <div className="file-index">
              {Object.entries(folders).map(([id, label]) => (
                <button type="button" key={id} onClick={() => id === 'projects' ? visit(id) : onOpenHash('#' + id)}>
                  <Folder size={18} fill="#4fbaff" color="#92e0ff" />{label}
                </button>
              ))}
              <button type="button" onClick={() => visit('applications')}><Folder size={18} fill="#eda555" />Applications</button>
            </div>
          )}
          {section === 'applications' && (
            <div className="file-index">
              {apps.map(({ id, label, icon: Icon, color }) => (
                <button type="button" key={id} onClick={() => onOpenHash('#' + id)}><Icon size={18} color={color} />{label}</button>
              ))}
            </div>
          )}
          {section === 'projects' && (
            <>
              {project && <SourceStatus project={project} />}
              <FileList items={entries} selected={selected} onSelect={setSelected} onOpen={open} />
              {project && <details open={!snapshot(project)}><summary>Project details</summary>{renderDetails(project)}</details>}
            </>
          )}
        </div>
        {section === 'projects' && (
          <div className="finder-actions">
            {selected && <button type="button" onClick={() => open(selected)}>Open</button>}
            {current
              ? <button type="button" onClick={() => onCode(current, selected && !selected.folder ? selected.path : undefined)}><Code2 size={14} />Open in VS Code</button>
              : <span>Double-click or press Enter to open</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function Explorer({ project, path = '', active, onFile }) {
  return entriesAt(project, path).map((item) => item.folder ? (
    <details key={item.path} open={active?.startsWith(item.path + '/') || !path}>
      <summary><ChevronRight size={13} /><Folder size={14} />{item.name}</summary>
      <Explorer project={project} path={item.path} active={active} onFile={onFile} />
    </details>
  ) : (
    <button type="button" key={item.path} aria-current={active === item.path || undefined} title={item.path} onClick={() => onFile(item.path)}>
      <FileCode2 size={14} />{item.name}
    </button>
  ));
}

export function CodeView({ workspace, onCode, onSwitch, items, renderDetails }) {
  const [collapsed, setCollapsed] = useState(false);
  const { project, active, tabs } = workspace;
  const selectedTab = useRef(null);
  useLayoutEffect(() => {
    selectedTab.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [active]);

  if (!project) return (
    <div className="repo-picker">
      <strong>Open a project workspace</strong>
      {items.map((item) => <button type="button" key={item.repoName} onClick={() => onCode(item)}><Folder size={16} />{item.repoName}</button>)}
    </div>
  );
  const entry = snapshot(project);
  return (
    <div className="vscode-app" data-collapsed={collapsed}>
      <div className="workspace-tools">
        <button type="button" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle Explorer" aria-expanded={!collapsed}><PanelLeft size={16} /></button>
        <strong>{project.repoName}</strong>
        <span>Read only</span>
        <button type="button" onClick={onSwitch}><FolderOpen size={14} />Switch project</button>
      </div>
      {!collapsed && (
        <aside className="vscode-sidebar" aria-label="Explorer">
          <b>Explorer</b>
          <Explorer project={project} active={active} onFile={(path) => onCode(project, path)} />
        </aside>
      )}
      <div className="vscode-editor">
        {active ? (
          <>
            <nav className="code-tabs" aria-label="Open files">
              {tabs.map((path) => (
                <button type="button" ref={active === path ? selectedTab : null} key={path} title={path}
                  aria-current={active === path || undefined} onClick={() => onCode(project, path)}>
                  {path.split('/').pop()}
                </button>
              ))}
            </nav>
            <a className="code-path" href={permalink(project, active)} target="_blank" rel="noopener noreferrer">{active.split('/').join(' › ')} ↗</a>
            <SourceViewer key={active} project={project} path={active} />
          </>
        ) : (
          <div className="workspace-info">
            <SourceStatus project={project} />
            {entry ? <p>Choose a file in Explorer.</p> : renderDetails(project)}
            <RepositoryLink project={project} />
          </div>
        )}
      </div>
    </div>
  );
}

export function GitHubView({ profile, projects, onCode }) {
  const [repo, setRepo] = useState(null);
  const [path, setPath] = useState('');
  const entry = snapshot(repo);
  const file = entry && Object.hasOwn(entry.files, path);
  const view = useRef(null);
  useLayoutEffect(() => {
    view.current.scrollTop = 0;
    const crumbs = view.current.querySelector('.repo-crumbs');
    if (crumbs) crumbs.scrollLeft = crumbs.scrollWidth;
  }, [repo, path]);

  if (!repo) return (
    <div ref={view} className="github-app">
      <div className="gh-profile-header">
        <img src={profile.avatar} alt="" className="gh-avatar" />
        <div className="gh-profile-meta">
          <strong>{profile.name || GITHUB_USERNAME}</strong>
          <span className="gh-handle">@{GITHUB_USERNAME}</span>
          {profile.bio && <p>{profile.bio}</p>}
          {profile.profileUrl ? (
            <div className="gh-stats">
              {typeof profile.followers === 'number' && <span>{profile.followers} followers</span>}
              {typeof profile.following === 'number' && <span>{profile.following} following</span>}
            </div>
          ) : <small>Saved profile · live data unavailable</small>}
          <a href={'https://github.com/' + GITHUB_USERNAME} target="_blank" rel="noopener noreferrer">Open on GitHub ↗</a>
        </div>
      </div>
      <strong>Public repositories</strong>
      {projects.loading && <span role="status">Loading repositories…</span>}
      {projects.error && <span role="status">Live list unavailable. Showing saved repositories.</span>}
      <div className="gh-repo-grid">
        {projects.repositories.map((item) => (
          <button type="button" className="gh-repo-card" key={item.repoName} onClick={() => setRepo(item)}>
            <strong>{item.repoName}</strong>
            {item.language && <span className="gh-lang">{item.language}</span>}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div ref={view} className="github-app">
      <nav className="repo-crumbs" aria-label="Repository path">
        <button type="button" onClick={() => { setRepo(null); setPath(''); }}>{GITHUB_USERNAME}</button>
        {' / '}<PathButtons project={repo} path={path} onPath={setPath} />
      </nav>
      <div className="gh-actions">
        <span><GitBranch size={13} /> {repo.defaultBranch || entry?.branch || 'Unknown branch'}</span>
        <RepositoryLink project={repo} path={path} />
        {entry && <button type="button" onClick={() => onCode(repo, file ? path : undefined)}>Open in VS Code</button>}
      </div>
      <SourceStatus project={repo} />
      {file ? <SourceViewer key={path} project={repo} path={path} /> : (
        <>
          <div className="repo-list">
            {entriesAt(repo, path).map((item) => (
              <button type="button" key={item.path} onClick={() => setPath(item.path)}>
                {item.folder ? <Folder size={16} fill="#58a6ff" /> : <FileCode2 size={16} />}{item.name}
              </button>
            ))}
          </div>
          {!path && entry?.files['README.md'] && (
            <details className="repo-readme" open>
              <summary><ChevronDown size={14} /> README.md</summary>
              <SourceViewer project={repo} path="README.md" />
            </details>
          )}
        </>
      )}
    </div>
  );
}
