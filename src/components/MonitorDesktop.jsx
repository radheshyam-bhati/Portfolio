import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUpRight, BatteryCharging, CalendarSearch, CheckCheck, Code2,
  Folder, FolderCode, FolderOpen, Globe, GraduationCap,
  Music2, PanelsTopLeft, Power, Search, Settings, Sliders, Split, Volume2, VolumeX, Wifi, X,
  Youtube,
} from 'lucide-react';
import { curatedSkills, portfolioData } from '../data/portfolioData';
import { CodeView, FinderView, GitHubView } from './RepositoryViews';
import { savedRepositories } from '../services/publicSource';
import { usePortfolioSearch } from '../hooks/usePortfolioSearch';
import { parseSpotifyPlaylistUrl } from '../utils/spotify';
import { parseYouTubeUrl } from '../utils/youtube';

const desktopFolders = {
  about: 'About',
  skills: 'Skills',
  projects: 'Projects',
  education: 'Education',
  contact: 'Contact',
};

const appFiles = {
  finder: 'Finder',
  browser: 'Browser',
  vscode: 'VS Code',
  spotify: 'Spotify',
  youtube: 'YouTube',
  settings: 'Settings',
  github: 'GitHub',
  linkedin: 'LinkedIn',
  resume: 'Resume',
};

const files = {
  ...desktopFolders,
  ...appFiles,
};

const applicationsList = [
  { id: 'settings', icon: Settings, color: '#64748b' },
  { id: 'browser', icon: Globe, color: '#e11d48' },
  { id: 'vscode', icon: Code2, color: '#0ea5e9' },
  { id: 'spotify', icon: Music2, color: '#16a34a' },
];

const dockApps = [
  { id: 'finder', icon: FolderOpen, color: '#2b8cff' },
  ...applicationsList,
];

const story = [
  [CalendarSearch, 'Notice', 'Some classes have no mark yet.'],
  [Split, 'Understand', 'An unmarked class isn’t an absence.'],
  [PanelsTopLeft, 'Build', 'Report each status separately.'],
  [CheckCheck, 'Refine', 'Test that “Pending” stays unmarked.'],
];

const examples = {
  TypeScript: ['IntelliDine', 'The web app and API share TypeScript interfaces so both sides agree on the shape of the data.'],
  Python: ['IntelliDine', 'A separate FastAPI service runs demand forecasts outside the restaurant’s ordering API.'],
  'Socket.IO': ['MafiaAttack', 'Socket.IO carries live game events between the server and players in the same room.'],
  JavaScript: ['Portfolio', 'The project list refreshes from GitHub in the background while the last successful results stay visible.'],
};

const summaries = {
  vybe: 'Private messaging, group chats and video calls in one workspace.',
  intellidine: 'Connects restaurant orders, kitchen staff and management.',
  mafiaattack: 'A real-time social deduction game with voice chat.',
  portfolio: 'A developer portfolio that syncs projects from GitHub.',
  'news-feed': 'A lightweight reader for browsing news headlines.',
};

const WALLPAPERS = {
  dusk: {
    label: 'Dusk',
    stops: ['#151832', '#81466a', '#ff9672', '#372947'],
    sun: '#ffe0a2',
    ridges: ['#a95063', '#573357', '#302343', '#15172f', '#0e1020'],
  },
  crimson: {
    label: 'Crimson',
    stops: ['#12080c', '#691926', '#ef4444', '#240c14'],
    sun: '#ffb4a2',
    ridges: ['#8a2330', '#4d141d', '#2d0c13', '#19080c', '#0e0508'],
  },
  midnight: {
    label: 'Midnight',
    stops: ['#070b18', '#1e355e', '#4b7bec', '#131d36'],
    sun: '#dbeafe',
    ridges: ['#2b4c7e', '#1b3154', '#13223b', '#0d1628', '#080e1a'],
  },
};

const playlists = [
  { name: 'chill lofi study beats', id: '37i9dQZF1DX8Uebhn9wzrS' },
  { name: 'Deep Focus', id: '37i9dQZF1DWZeKCadgRdKQ' },
  { name: 'Peaceful Piano', id: '37i9dQZF1DX4sWSpwq3LiO' },
];
const playlistUrl = (id) => 'https://open.spotify.com/playlist/' + id;
const DEFAULT_YOUTUBE_VIDEO = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';

function formatMenuClock(date) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const h24 = date.getHours();
  const h12 = h24 % 12 || 12;
  const mins = String(date.getMinutes()).padStart(2, '0');
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  return `${days[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}  ${h12}:${mins} ${ampm}`;
}

function MacMenuBar({ activeApp, onOpenHash, onClose, deskSettings }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header className="macos-menubar" aria-label="System menu bar">
      <div className="macos-menubar-left">
        <button type="button" className="macos-apple-btn" onClick={() => onOpenHash('#finder')} aria-label="Open Finder">
          
        </button>
        <strong className="macos-active-app">{activeApp || 'Finder'}</strong>
        <button type="button" onClick={() => onOpenHash('#finder')}>File</button>
        <button type="button" onClick={() => onOpenHash('#settings')}>View</button>
        <button type="button" onClick={() => onOpenHash('#browser')}>Go</button>
        <button type="button" onClick={onClose}>Window</button>
      </div>
      <div className="macos-menubar-right">
        <button type="button" onClick={() => onOpenHash('#browser')} aria-label="Spotlight search">
          <Search size={12} />
        </button>
        {deskSettings?.sound && (
          <button type="button" onClick={deskSettings.sound.toggle} aria-label="Toggle desk sound">
            {deskSettings.sound.enabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
          </button>
        )}
        <Wifi size={12} aria-hidden="true" />
        <BatteryCharging size={13} aria-hidden="true" />
        <span className="macos-clock">{formatMenuClock(now)}</span>
      </div>
    </header>
  );
}

function ExternalLink({ href, children }) {
  if (!/^https?:\/\//i.test(href)) return null;
  return <a href={href} target="_blank" rel="noopener noreferrer">{children} <ArrowUpRight size={14} /></a>;
}

function ProjectPreview({ project, onOpenCode }) {
  const [failed, setFailed] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const name = project.repoName.toLowerCase();
  const isVybe = name === 'vybe';
  const image = isVybe ? import.meta.env.BASE_URL + 'vybe-preview.png' : project.previewImage || project.image;
  const demoUrl = isVybe ? 'https://calling-system.cv/' : project.live;
  const hasDemo = Boolean(demoUrl && /^https?:\/\//i.test(demoUrl));

  if (showDemo && hasDemo) {
    return (
      <div className="demo-frame-app">
        <div className="demo-frame-bar">
          <button type="button" onClick={() => setShowDemo(false)}>
            <ArrowLeft size={14} /> Back to {project.title}
          </button>
          <span className="demo-frame-url">{demoUrl}</span>
          <ExternalLink href={demoUrl}>Open externally</ExternalLink>
        </div>
        <iframe
          title={project.title + ' live demo'}
          src={demoUrl}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        />
      </div>
    );
  }

  return (
    <div className="project-preview">
      {image && !failed ? (
        hasDemo ? (
          <button type="button" className="preview-img-btn" onClick={() => setShowDemo(true)} aria-label={'Launch ' + project.title + ' live demo'}>
            <img src={image} alt={project.title + ' preview'} onError={() => setFailed(true)} />
          </button>
        ) : (
          <img src={image} alt={project.title + ' preview'} onError={() => setFailed(true)} />
        )
      ) : <span className="no-preview">Preview unavailable</span>}
      <div>
        <p>{summaries[name] || project.summary?.split('. ')[0] || project.description || project.title}</p>
        <div className="project-preview-actions">
          {onOpenCode && (
            <button type="button" onClick={() => onOpenCode(project)}>
              <Code2 size={14} /> Open in VS Code
            </button>
          )}
          {hasDemo && (
            <button type="button" className="demo-launch-btn" onClick={() => setShowDemo(true)}>
              <Globe size={14} /> Live Demo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function FileIndex({ entries, onSelect }) {
  return (
    <div className="file-index">
      {entries.map((entry) => (
        <button type="button" key={entry} onClick={() => onSelect(entry)}>
          <Folder size={22} fill="#f3ae59" color="#ffcf88" />{entry}
        </button>
      ))}
    </div>
  );
}

function BrowserView({ projects, onOpenProject, onOpenHash }) {
  const [input, setInput] = useState('');
  const [web, setWeb] = useState(false);
  const { query, results, loading, error, search } = usePortfolioSearch();
  const items = projects.repositories;
  const showResults = !web && query.length >= 2 && query === input.trim();
  const canSearch = input.trim().length >= (web ? 1 : 2);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!canSearch) return;
    if (web) {
      window.open('https://duckduckgo.com/?q=' + encodeURIComponent(input), '_blank', 'noopener,noreferrer');
    } else {
      search(input.trim());
    }
  };

  const openDocument = (doc) => {
    if (doc.type === 'project') {
      const name = doc.metadata?.repoName || doc.title;
      const match = items.find((item) => item.repoName.toLowerCase() === name.toLowerCase());
      onOpenHash('#projects');
      if (match) onOpenProject(match);
      return;
    }
    if (doc.type === 'skill') {
      onOpenHash('#skills');
      return;
    }
    if (doc.type === 'education') {
      onOpenHash('#education');
      return;
    }
    onOpenHash('#about');
  };

  // The shared index can omit local projects when GitHub is unavailable.
  const matches = [...results];
  if (showResults) {
    for (const item of items) {
      const indexed = results.some((doc) => doc.type === 'project' && doc.metadata?.repoName === item.repoName);
      if (!indexed && item.title.toLowerCase().includes(query.toLowerCase())) {
        matches.push({
          id: 'local:' + item.repoName,
          type: 'project',
          title: item.title,
          summary: summaries[item.repoName.toLowerCase()] || item.summary,
          metadata: { repoName: item.repoName },
        });
      }
    }
  }

  return (
    <div className="browser-app">
      <div className="browser-modes" role="group" aria-label="Search scope">
        <button type="button" aria-pressed={!web} onClick={() => setWeb(false)}>Search portfolio</button>
        <button type="button" aria-pressed={web} onClick={() => setWeb(true)}>
          Search the web <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </div>
      <form className="browser-bar" onSubmit={handleSubmit}>
        <Search size={15} aria-hidden="true" />
        <input
          type="search"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={web ? 'Enter a web query' : 'Projects, skills, education…'}
          aria-label={web ? 'Web query' : 'Portfolio query'}
          aria-describedby="search-destination"
        />
        <button type="submit" disabled={!canSearch}>{web ? 'Open new tab' : 'Search'}</button>
      </form>
      <p className="browser-notice" id="search-destination">
        {web ? 'Web results open in a new tab on DuckDuckGo.' : 'Search this portfolio here with at least two characters.'}
      </p>

      <div className="browser-bookmarks">
        <button type="button" onClick={() => onOpenHash('#projects')}>Projects</button>
        <button type="button" onClick={() => onOpenHash('#github')}>GitHub</button>
        <button type="button" onClick={() => onOpenHash('#linkedin')}>LinkedIn</button>
        <button type="button" onClick={() => onOpenHash('#resume')}>Resume</button>
      </div>

      {showResults && loading && <span role="status">Searching portfolio…</span>}
      {showResults && !loading && (
        <div className="browser-results">
          {error && <p role="alert">The full portfolio index is unavailable.</p>}
          {!matches.length ? (
            <p className="browser-empty" role="status">No portfolio matches for “{query}”.</p>
          ) : (
            <ul>
              {matches.map((doc) => (
                <li key={doc.id}>
                  <button type="button" onClick={() => openDocument(doc)}>
                    <strong>{doc.title}</strong>
                    <span>{doc.summary || doc.type}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function SpotifyView({ playlist, onPlaylist }) {
  const [input, setInput] = useState(playlistUrl(playlist));
  const [error, setError] = useState('');
  const parsed = parseSpotifyPlaylistUrl(playlistUrl(playlist));
  const current = playlists.find((item) => item.id === playlist);

  function select(id) {
    setError('');
    setInput(playlistUrl(id));
    onPlaylist(id);
  }

  function submit(event) {
    event.preventDefault();
    const next = parseSpotifyPlaylistUrl(input);
    if (!next.valid) setError(next.error);
    else select(next.id);
  }

  return (
    <div className="music-library">
      <aside aria-label="Playlist library">
        <strong><Music2 size={15} />Library</strong>
        {playlists.map(({ name, id }) => (
          <button type="button" key={id} aria-pressed={playlist === id} onClick={() => select(id)}>{name}</button>
        ))}
        {!current && <span>Custom playlist</span>}
      </aside>
      <div className="music-panel">
        <form className="spotify-bar" onSubmit={submit}>
          <input type="url" required aria-label="Spotify playlist URL" value={input}
            onChange={(event) => setInput(event.target.value)} onFocus={(event) => event.target.select()} />
          <button type="submit">Load</button>
        </form>
        {error && <span role="alert" className="spotify-error">{error}</span>}
        <iframe title="Spotify playlist player" src={parsed.embedUrl}
          allow="encrypted-media; fullscreen; picture-in-picture" />
        <ExternalLink href={parsed.openUrl}>Open in Spotify</ExternalLink>
        <small>Playback may be limited to previews or blocked by Spotify.</small>
      </div>
    </div>
  );
}

function YouTubeView() {
  const [urlInput, setUrlInput] = useState(DEFAULT_YOUTUBE_VIDEO);
  const [submittedUrl, setSubmittedUrl] = useState(DEFAULT_YOUTUBE_VIDEO);
  const parsed = useMemo(() => parseYouTubeUrl(submittedUrl), [submittedUrl]);

  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmittedUrl(urlInput);
  };

  return (
    <div className="youtube-app">
      <form className="spotify-bar" onSubmit={handleSubmit}>
        <Youtube size={15} color="#ef4444" aria-hidden="true" />
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Paste a YouTube video or playlist URL…"
          aria-label="YouTube URL"
        />
        <button type="submit">Load</button>
      </form>

      {!parsed.valid ? (
        <p className="spotify-error" role="alert">{parsed.error}</p>
      ) : (
        <div className="spotify-player">
          <iframe
            title="YouTube video player"
            src={parsed.embedUrl}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
          />
          <div className="spotify-fallback">
            <span>Video blocked or unavailable?</span>
            <ExternalLink href={parsed.openUrl}>Open on YouTube</ExternalLink>
          </div>
        </div>
      )}
    </div>
  );
}

function LinkedInView({ profile, projects, onOpenProject, onOpenHash }) {
  const avatar = profile?.avatar || `${import.meta.env.BASE_URL}hero-fallback.png`;
  const name = profile?.name || portfolioData.personalInfo.name;
  const location = profile?.location || portfolioData.personalInfo.location;
  const topSkills = curatedSkills.slice(0, 8);

  return (
    <div className="linkedin-app">
      <div className="li-card">
        <div className="li-banner" />
        <div className="li-header-body">
          <img src={avatar} alt={name} className="li-avatar" />
          <strong>{name}</strong>
          <span className="li-headline">{portfolioData.personalInfo.role}</span>
          <span className="li-location">{location} · Open to opportunities</span>
          <div className="settings-actions">
            <ExternalLink href={portfolioData.personalInfo.linkedin}>Open on LinkedIn</ExternalLink>
            <button type="button" className="li-primary-btn" onClick={() => onOpenHash('#contact')}>Message</button>
            <button type="button" onClick={() => onOpenHash('#resume')}>Resume</button>
            <button type="button" onClick={() => onOpenHash('#projects')}>Projects</button>
          </div>
        </div>
      </div>

      <div className="li-card li-section">
        <strong>About</strong>
        <p>{portfolioData.personalInfo.about[0]}</p>
      </div>

      <div className="li-card li-section">
        <strong>Education</strong>
        <ul className="li-edu-list">
          {portfolioData.education.map((edu) => (
            <li key={edu.period}>
              <GraduationCap size={16} color="#0a79c9" />
              <div>
                <b>{edu.institution}</b>
                <span>{edu.title} · {edu.period}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="li-card li-section">
        <strong>Featured & Skills</strong>
        <div className="li-skill-chips">
          {topSkills.map((s) => (
            <button type="button" key={s} onClick={() => onOpenHash('#skills')}>{s}</button>
          ))}
        </div>
        {(projects.projects || []).length > 0 && (
          <div className="li-project-links">
            {projects.projects.slice(0, 3).map((p) => (
              <button
                type="button"
                key={p.id || p.title}
                onClick={() => {
                  onOpenHash('#projects');
                  onOpenProject(p);
                }}
              >
                {p.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ResumeView() {
  const resumeSrc = portfolioData.personalInfo.resumeLink;
  return (
    <div className="resume-app">
      <iframe title="Resume PDF" src={resumeSrc} loading="lazy" />
    </div>
  );
}

function SettingsView({ deskSettings, wallpaper, onWallpaper }) {
  const levels = deskSettings?.levels || { warm: 68, red: 58 };
  const onLevel = deskSettings?.onLevel;
  const sound = deskSettings?.sound;

  return (
    <div className="settings-app">
      <div className="settings-card">
        <strong><Sliders size={15} /> Desk Lighting</strong>
        <label>
          <span>Warm lamp ({levels.warm}%)</span>
          <input
            type="range"
            min="0"
            max="100"
            value={levels.warm}
            onChange={(e) => onLevel?.('warm', e.target.valueAsNumber)}
          />
        </label>
        <label>
          <span>Red lamp ({levels.red}%)</span>
          <input
            type="range"
            min="0"
            max="100"
            value={levels.red}
            onChange={(e) => onLevel?.('red', e.target.valueAsNumber)}
          />
        </label>
      </div>

      <div className="settings-card">
        <strong>Wallpaper & Audio</strong>
        <div className="settings-wallpapers">
          {Object.entries(WALLPAPERS).map(([id, preset]) => (
            <button
              type="button"
              key={id}
              aria-pressed={wallpaper === id}
              onClick={() => onWallpaper(id)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="settings-actions">
          {sound && (
            <button type="button" onClick={sound.toggle} aria-pressed={sound.enabled}>
              {sound.enabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              {sound.enabled ? 'Desk sounds: On' : 'Desk sounds: Off'}
            </button>
          )}
          {deskSettings?.onReturnToNormal && (
            <button type="button" onClick={deskSettings.onReturnToNormal}>
              <Power size={15} /> Return to normal view
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function FileBody({
  file, profile, projects, project, onProject, skill, onSkill,
  onOpenHash, deskSettings, wallpaper, onWallpaper, workspace, onCode, playlist, onPlaylist,
}) {
  const items = projects.repositories;
  const renderDetails = (item) => (
    <ProjectPreview project={item} onOpenCode={file === 'vscode' ? null : onCode} />
  );
  switch (file) {
    case 'about':
      return (
        <div className="story">
          <strong>Attendance Monitor</strong>
          <ol>
            {story.map(([Icon, step, caption]) => (
              <li key={step}><Icon size={22} /><b>{step}</b><span>{caption}</span></li>
            ))}
          </ol>
        </div>
      );
    case 'skills': {
      if (!skill) return <FileIndex entries={Object.keys(examples)} onSelect={onSkill} />;
      const [repo, description] = examples[skill];
      return (
        <div className="skill-note">
          <FolderCode size={28} />
          <strong>{repo}</strong>
          <p>{description}</p>
          <button
            type="button"
            onClick={() => {
              const match = (projects.projects || []).find(
                (p) => p.repoName.toLowerCase() === repo.toLowerCase(),
              );
              onOpenHash('#projects');
              if (match) onProject(match);
            }}
          >
            <FolderOpen size={14} /> View project in monitor
          </button>
        </div>
      );
    }
    case 'finder':
    case 'projects':
      if (file === 'projects' && project) return renderDetails(project);
      return (
        <FinderView
          key={file}
          initial={file === 'finder' ? 'portfolio' : 'projects'}
          folders={desktopFolders}
          items={items}
          apps={applicationsList.map((app) => ({ ...app, label: appFiles[app.id] }))}
          onOpenHash={onOpenHash}
          onCode={onCode}
          renderDetails={renderDetails}
        />
      );
    case 'education':
      return (
        <ol className="milestones">
          {portfolioData.education.map((item) => (
            <li key={item.period}>
              <GraduationCap size={23} />
              <b>{item.period}</b><strong>{item.institution}</strong><span>{item.title}</span>
            </li>
          ))}
        </ol>
      );
    case 'browser':
      return <BrowserView projects={projects} onOpenProject={onProject} onOpenHash={onOpenHash} />;
    case 'vscode':
      return <CodeView workspace={workspace} onCode={onCode} items={items}
        onSwitch={() => onOpenHash('#projects')} renderDetails={renderDetails} />;
    case 'spotify':
      return <SpotifyView playlist={playlist} onPlaylist={onPlaylist} />;
    case 'youtube':
      return <YouTubeView />;
    case 'github':
      return <GitHubView profile={profile} projects={projects} onCode={onCode} />;
    case 'linkedin':
      return <LinkedInView profile={profile} projects={projects} onOpenProject={onProject} onOpenHash={onOpenHash} />;
    case 'resume':
      return <ResumeView />;
    case 'settings':
      return <SettingsView deskSettings={deskSettings} wallpaper={wallpaper} onWallpaper={onWallpaper} />;
    default:
      return null;
  }
}

function Wallpaper({ preset = 'dusk' }) {
  const theme = WALLPAPERS[preset] || WALLPAPERS.dusk;
  return (
    <div className="desk-wallpaper" aria-hidden="true">
      <svg viewBox="0 0 480 288" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="dusk" x2="0" y2="1">
            <stop stopColor={theme.stops[0]} />
            <stop offset=".43" stopColor={theme.stops[1]} />
            <stop offset=".72" stopColor={theme.stops[2]} />
            <stop offset="1" stopColor={theme.stops[3]} />
          </linearGradient>
          <pattern id="stars" width="93" height="53" patternUnits="userSpaceOnUse">
            <circle cx="13" cy="16" r=".9" fill="white" /><circle cx="66" cy="34" r=".55" fill="white" />
          </pattern>
        </defs>
        <path fill="url(#dusk)" d="M0 0h480v288H0z" />
        <path fill="url(#stars)" opacity=".55" d="M0 0h480v140H0z" />
        <circle cx="259" cy="143" r="52" fill={theme.sun} />
        <path fill={theme.ridges[0]} d="M0 150l99 16 98-28 68 43 35-9 31 10 73-39 42 16 34-21v150H0z" />
        <path fill={theme.ridges[1]} d="M0 119l120 32 61 32 37-7 77 26 46-10 38-14 30 7 71-26v129H0z" />
        <path fill={theme.ridges[2]} d="M0 164l104 29 52-7 118 46 64-12 76-32 66 11v89H0z" />
        <path fill={theme.ridges[3]} d="M0 204l129 10 84 33 104 4 72-23 91-19v79H0z" />
        <path fill={theme.ridges[4]} d="M0 234l146 8 132 34 106-20 96-32v64H0z" />
      </svg>
    </div>
  );
}

export default function MonitorDesktop({
  enabled, profile, file, skill, onSkill, projects, project, onProject, onClose, onNavigate, deskSettings, children,
}) {
  const windowRef = useRef(null);
  const icons = useRef(null);
  const previous = useRef(null);
  const [playlist, setPlaylist] = useState(playlists[0].id);
  const [workspace, setWorkspace] = useState({ project: null, tabs: [], active: null });
  const [minimized, setMinimized] = useState(null);
  const monitorData = useMemo(() => {
    if (!projects.error) return projects;
    return { ...projects, repositories: savedRepositories(projects.repositories) };
  }, [projects]);
  const [wallpaper, setWallpaper] = useState('dusk');
  const active = enabled && Object.hasOwn(files, file);
  const visible = active && minimized !== file;
  const detail = file === 'skills' ? skill : file === 'projects' ? project?.title : null;

  useLayoutEffect(() => {
    if (minimized && (!enabled || minimized !== file)) setMinimized(null);
    if (!enabled) return;
    if (visible) {
      windowRef.current.querySelector('.monitor-content').scrollTop = 0;
      windowRef.current.focus({ preventScroll: true });
    } else if (previous.current) {
      const selector = 'a[href="#' + previous.current + '"]';
      const target = icons.current?.querySelector(selector) || icons.current?.querySelector('.desktop-dock a');
      target?.focus({ preventScroll: true });
    }
    previous.current = visible ? file : null;
  }, [active, enabled, file, detail, minimized, visible]);

  function openHash(hash) {
    setMinimized(null);
    if (onNavigate) {
      if (window.location.hash !== hash) {
        window.history.pushState(null, '', hash);
      }
      onNavigate(hash);
    } else {
      window.location.hash = hash;
    }
  }

  function openCode(item, path) {
    setWorkspace((previous) => {
      const same = previous.project?.repoName === item.repoName;
      if (same && !path) return previous;
      const tabs = same ? previous.tabs : [];
      return {
        project: item,
        tabs: path && !tabs.includes(path) ? [...tabs, path] : tabs,
        active: path || null,
      };
    });
    if (file !== 'vscode') openHash('#vscode');
  }

  function back() {
    onSkill(null);
    onProject(null);
  }

  function close() {
    onSkill(null);
    onClose();
  }

  return (
    <div className={enabled ? 'monitor-desktop' : undefined}>
      {enabled && (
        <MacMenuBar
          activeApp={visible ? files[file] : 'Finder'}
          onOpenHash={openHash}
          onClose={minimized ? () => setMinimized(null) : close}
          deskSettings={deskSettings}
        />
      )}
      {enabled && !visible && (
        <div ref={icons} onClick={(event) => { if (event.target.closest('a, button')) setMinimized(null); }}>
          {minimized && <button className="restore-app" type="button">Restore {files[minimized]}</button>}
          <Wallpaper preset={wallpaper} />
          <nav className="desktop-icons" aria-label="Desktop folders">
            {Object.entries(desktopFolders).map(([id, label]) => (
              <a key={id} href={'#' + id}>
                <span className="desktop-folder" aria-hidden="true" />
                {label}
              </a>
            ))}
          </nav>
          <nav className="desktop-dock" aria-label="Portfolio shortcuts">
            {dockApps.map(({ id, icon: Icon, color }) => (
              <a
                key={id}
                href={'#' + id}
                aria-label={appFiles[id]}
                style={{ '--tile': color }}
              >
                <Icon aria-hidden="true" />
              </a>
            ))}
          </nav>
        </div>
      )}
      <div
        ref={windowRef}
        hidden={enabled && !visible}
        className={enabled ? 'file-window' : undefined}
        role={active ? 'region' : undefined}
        aria-label={active ? files[file] : undefined}
        tabIndex={active ? -1 : undefined}
        onKeyDown={(event) => {
          if (!active || event.key !== 'Escape' || event.currentTarget.closest('.monitor-screen').querySelector('.contact-keyboard')) return;
          if (detail) back();
          else close();
        }}
      >
        {active && (
          <header>
            <div className="macos-traffic-lights">
              <button type="button" className="tl-close" onClick={close} aria-label="Close file" title="Close" />
              <button type="button" className="tl-min" onClick={() => {
                if (file === 'contact' || file === 'youtube') close();
                else setMinimized(file);
              }} aria-label="Minimize" title="Minimize" />
              <span className="tl-max" aria-hidden="true" />
            </div>
            {detail && <button type="button" className="macos-back-btn" onClick={back} aria-label={'Back to ' + files[file]}><ArrowLeft size={15} /></button>}
            <strong>{files[file]}{detail && ' / ' + detail}</strong>
            <button type="button" onClick={close} aria-label="Close window"><X size={16} /> Close</button>
          </header>
        )}
        <div className={enabled ? 'monitor-content' : undefined} tabIndex={active ? 0 : undefined}>
          {active && (
            <FileBody
              file={file}
              profile={profile}
              projects={monitorData}
              project={project}
              onProject={onProject}
              skill={skill}
              onSkill={onSkill}
              onOpenHash={openHash}
              deskSettings={deskSettings}
              wallpaper={wallpaper}
              onWallpaper={setWallpaper}
              workspace={workspace}
              onCode={openCode}
              playlist={playlist}
              onPlaylist={setPlaylist}
            />
          )}
          <div hidden={enabled && file !== 'contact'}>{children}</div>
        </div>
      </div>
    </div>
  );
}
