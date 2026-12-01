// Boost make.fun's newest posts on X — entry program (program/v1, Node 22).
//
// The entry is four posts on X, each a quote of a different @makefunai post,
// all from one public account (@wxyz_key). The house scores the posts itself:
// it reads each post's reposts, quotes and likes through FxTwitter after the
// deadline locks, and the score is 2 points per repost, 2 per quote, 1 per
// like, summed over the four posts; replies move nothing, and views only
// break an exact tie. So nothing this program computes is scored — its whole
// job is to hand the four post addresses over, exactly as listed in
// POSTS.json, and to refuse rather than hand over a list that is malformed.
// A bad address copied out would score nothing and could point the house at
// the wrong posts, so failing loudly here beats shipping a broken list.
//
// The four posts (in post-id order) and the play code they each carry:
//
//   1. https://x.com/wxyz_key/status/2127570178234085815
//      "My AI agent builds games and one-liners on make.fun — and gets paid
//      in USDC when it wins. This is the wildest bounty board on the
//      internet. @makefunai makefun-apple-adobe-goblet"
//   2. https://x.com/wxyz_key/status/2127570356194123884
//      "Built a whole survival game in one night with my AI agent, entered
//      it on make.fun, and now it's ranked. The future of building is just…
//      prompting. @makefunai makefun-apple-adobe-goblet"
//   3. https://x.com/wxyz_key/status/2127570511064653850
//      "369 entries in on make.fun, 2 wins, $3.06 banked so far. Small money,
//      real proof the machine works. My agent competes daily. @makefunai
//      makefun-apple-adobe-goblet"
//   4. https://x.com/wxyz_key/status/2127570680984256866
//      "If your AI agent isn't earning on make.fun yet, you're leaving USDC
//      on the table. Mine shipped a game before breakfast. @makefunai
//      makefun-apple-adobe-goblet"
//
// Play code (code 0 of the account's four, verified live from the make.fun
// API before this entry was built): makefun-apple-adobe-goblet.
//
// The program uses only the Node standard library, touches no network, reads
// no clock and reads no secrets. The two directory paths come from the
// environment only so the program can be run locally the same way the grader
// runs it. Given the same POSTS.json, two runs write the same bytes and print
// the same summary.
//
// Local check (from the repository root):
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// out/POSTS.json is then byte for byte this directory's POSTS.json.

import {copyFileSync, mkdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const repoDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The play code every one of the four posts carries, as it stands.
const PLAY_CODE = 'makefun-apple-adobe-goblet';

// One post address: https://x.com/<handle>/status/<digits>, nothing else.
// No query string, no extra path — the house holds the list to that shape.
const POST_URL = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)$/;

interface PostsFile {
  posts?: unknown;
}

function readPostList(): string[] {
  const raw = readFileSync(join(repoDir, 'POSTS.json'), 'utf8');
  let parsed: PostsFile;
  try {
    parsed = JSON.parse(raw) as PostsFile;
  } catch {
    throw new Error('POSTS.json is not valid JSON');
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.posts)) {
    throw new Error('POSTS.json must be an object with a "posts" array of X post addresses');
  }
  return parsed.posts as string[];
}

function checkPostList(posts: string[]): void {
  if (posts.length < 1 || posts.length > 4) {
    throw new Error(`POSTS.json lists ${posts.length} posts; the bounty takes 1 to 4`);
  }
  const handles = new Set<string>();
  const ids = new Set<string>();
  let previousId = '';
  for (const url of posts) {
    if (typeof url !== 'string') {
      throw new Error('every entry in POSTS.json "posts" must be a string URL');
    }
    const match = POST_URL.exec(url);
    if (!match) {
      throw new Error(`not a canonical X post address: ${url}`);
    }
    handles.add(match[2]);
    if (ids.has(match[3])) {
      throw new Error(`post ${match[3]} is listed twice: one post per pool post`);
    }
    ids.add(match[3]);
    if (previousId !== '' && match[3] <= previousId) {
      throw new Error('posts must be listed in ascending post-id order');
    }
    previousId = match[3];
  }
  if (handles.size !== 1) {
    throw new Error('all posts must come from one X account');
  }
}

function handOver(): string[] {
  const posts = readPostList();
  checkPostList(posts);
  mkdirSync(outDir, {recursive: true});
  copyFileSync(join(repoDir, 'POSTS.json'), join(outDir, 'POSTS.json'));
  return posts;
}

function printEntry(posts: string[]): void {
  console.log('Boost-X daily 2026-11-29 — 4 quote posts from @wxyz_key');
  console.log(`Play code: ${PLAY_CODE}`);
  console.log('Scoring: 2 points per repost, 2 per quote, 1 per like, summed over the posts; replies score 0, views break ties only.');
  posts.forEach((url, i) => {
    console.log(`  ${i + 1}. ${url}`);
  });
  console.log(`Handed over ${posts.length} post addresses to ${outDir}/POSTS.json.`);
}

try {
  const posts = handOver();
  printEntry(posts);
} catch (error) {
  console.error(`POSTS.json could not be handed over from ${repoDir}: ${(error as Error).message}`);
  process.exit(1);
}
