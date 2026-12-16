import { GITHUB_RAW_BASE, GITHUB_USERNAME } from '../config/github';
import sources from '../data/publicSources.json';

const maxBytes = 50_000;
const cache = new Map();

export function savedRepositories(projects) {
  const known = new Map(projects.map((item) => [item.repoName, item]));
  for (const [repoName, { id, branch }] of Object.entries(sources)) {
    if (known.has(repoName)) continue;
    known.set(repoName, {
      id, repoName, title: repoName, defaultBranch: branch,
      github: `https://github.com/${GITHUB_USERNAME}/${repoName}`,
    });
  }
  return [...known.values()];
}

// Only reviewed public paths at these exact revisions can be requested.
// A new repository with a recycled name must not inherit a workspace.
export function snapshot(project) {
  if (!project || project.private || !Object.hasOwn(sources, project.repoName)) return null;
  const { repoName, github, id } = project;
  const entry = sources[repoName];
  if (github !== `https://github.com/${GITHUB_USERNAME}/${repoName}`) return null;
  if (id !== entry.id && id !== repoName) return null;
  return entry;
}

export function entriesAt(project, directory = '') {
  const prefix = directory ? directory + '/' : '';
  const entries = new Map();
  for (const path of Object.keys(snapshot(project)?.files ?? {})) {
    if (!path.startsWith(prefix)) continue;
    const [name, child] = path.slice(prefix.length).split('/');
    entries.set(name, { name, path: prefix + name, folder: Boolean(child) });
  }
  return [...entries.values()].sort((a, b) => Number(b.folder) - Number(a.folder) || a.name.localeCompare(b.name));
}

export function permalink(project, path = '') {
  const entry = snapshot(project);
  if (!entry) return project.github;
  const kind = Object.hasOwn(entry.files, path) ? 'blob' : 'tree';
  const suffix = path ? '/' + path.split('/').map(encodeURIComponent).join('/') : '';
  return `${project.github}/${kind}/${entry.commit}${suffix}`;
}

async function readBlob(response, expected) {
  if (!response.ok || !response.body) {
    if ([403, 429].includes(response.status)) throw new Error('GitHub is limiting requests. Try again later.');
    throw new Error('This public file is unavailable.');
  }
  const reader = response.body.getReader();
  const bytes = new Uint8Array(maxBytes);
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (size + value.length > maxBytes || value.includes(0)) {
      await reader.cancel();
      throw new Error('Only small text files can be displayed.');
    }
    bytes.set(value, size);
    size += value.length;
  }

  // Git hashes the byte length and a NUL separator along with the file.
  const header = new TextEncoder().encode(`blob ${size}\0`);
  const blob = new Uint8Array(header.length + size);
  blob.set(header);
  blob.set(bytes.subarray(0, size), header.length);
  const digest = await crypto.subtle.digest('SHA-1', blob);
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  if (hash !== expected) throw new Error('This file no longer matches the reviewed revision.');
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size));
}

export async function readSource(project, path, signal) {
  const entry = snapshot(project);
  if (!entry || !Object.hasOwn(entry.files, path)) throw new Error('Source unavailable for this file.');
  const hash = entry.files[path];
  if (cache.has(hash)) return cache.get(hash);
  const url = [GITHUB_RAW_BASE, GITHUB_USERNAME, project.repoName, entry.commit, ...path.split('/').map(encodeURIComponent)].join('/');
  const response = await fetch(url, {
    credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  });
  const text = await readBlob(response, hash);
  cache.set(hash, text);
  return text;
}
