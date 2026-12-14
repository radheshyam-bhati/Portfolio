import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const USERNAME = 'radheshyam-bhati';
const OUTPUT_PATH = resolve(process.cwd(), 'public/pinned-repos.json');

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.error('Missing GITHUB_TOKEN environment variable.');
  process.exit(1);
}

const query = `
  query ($login: String!) {
    user(login: $login) {
      pinnedItems(first: 6, types: REPOSITORY) {
        nodes {
          ... on Repository {
            name
            isPrivate
          }
        }
      }
    }
  }
`;

const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': 'portfolio-pin-sync',
  },
  body: JSON.stringify({ query, variables: { login: USERNAME } }),
});

if (!response.ok) {
  console.error(`GitHub GraphQL error: ${response.status} ${response.statusText}`);
  process.exit(1);
}

const payload = await response.json();
if (payload.errors?.length) {
  console.error('GraphQL errors:', JSON.stringify(payload.errors));
  process.exit(1);
}

const nodes = payload?.data?.user?.pinnedItems?.nodes ?? [];
const publicPinned = nodes
  .filter((repo) => repo && !repo.isPrivate && typeof repo.name === 'string')
  .map((repo) => repo.name);

writeFileSync(OUTPUT_PATH, JSON.stringify(publicPinned, null, 2) + '\n', 'utf8');
console.log(`Synced ${publicPinned.length} public pinned repos:`, publicPinned);
