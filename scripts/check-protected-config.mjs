#!/usr/bin/env node

/**
 * Blocks commits/pushes that touch sensitive config unless explicitly allowed.
 * Windows (cmd): set ALLOW_PROTECTED_CONFIG=1&&git commit ...
 * PowerShell: $env:ALLOW_PROTECTED_CONFIG='1'; git commit ...
 * Git Bash: ALLOW_PROTECTED_CONFIG=1 git commit ...
 */
import { execFileSync } from 'child_process';
import fs from 'fs';

const ZERO = '0'.repeat(40);
const ALLOW = process.env.ALLOW_PROTECTED_CONFIG === '1';

// Aligned with CONFIG_FILES in shell/CI: one string, space-separated basenames.
const CONFIG_FILES = 'postcss.config.mjs postcss.config.js tailwind.config.js eslint.config.mjs next.config.mjs next.config.ts babel.config.js jest.config.js'
    .split(/\s+/)
    .filter(Boolean);
const PROTECTED_BASENAMES = new Set(CONFIG_FILES);

function basename(p) {
    const s = p.replace(/\\/g, '/');
    return s.includes('/') ? s.slice(s.lastIndexOf('/') + 1) : s;
}

function isEnvPath(p) {
    const b = basename(p);
    if (!b.startsWith('.env')) return false;
    if (b === '.env.example' || b === '.env.sample') return false;
    return true;
}

function isProtected(file) {
    const b = basename(file);
    if (PROTECTED_BASENAMES.has(b)) return true;
    if (isEnvPath(file)) return true;
    return false;
}

/** Content that would be committed for .gitignore (index), else working-tree file. */
function getGitignoreContentForCommit() {
    try {
        return execFileSync('git', ['show', ':.gitignore'], { encoding: 'utf8' });
    } catch {
        try {
            return fs.readFileSync('.gitignore', 'utf8');
        } catch {
            return '';
        }
    }
}

/** Non-comment lines must not mention `.bat` (ignore / un-ignore / paths). */
function gitignoreContainsBat(content) {
    if (!content) return false;
    for (const line of content.split(/\r?\n/)) {
        const t = line.trim();
        if (t.startsWith('#')) continue;
        if (/\.bat\b/i.test(t)) return true;
    }
    return false;
}

function git(args) {
    return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function diffNameOnly(range) {
    try {
        return git(['diff', '--name-only', range])
            .split('\n')
            .filter(Boolean);
    } catch {
        return [];
    }
}

function filesForPushRange(remoteSha, localSha) {
    if (localSha === ZERO) return [];
    if (remoteSha === ZERO) {
        const refs = [
            'refs/remotes/origin/main',
            'refs/remotes/origin/master',
            'main',
            'master'
        ];
        for (const ref of refs) {
            try {
                const mb = git(['merge-base', localSha, ref]);
                if (mb) return diffNameOnly(`${mb}..${localSha}`);
            } catch {
                /* ref missing */
            }
        }
        try {
            return git(['show', '--name-only', '--pretty=format:', localSha])
                .split('\n')
                .filter(Boolean);
        } catch {
            return [];
        }
    }
    return diffNameOnly(`${remoteSha}..${localSha}`);
}

function getStagedFiles() {
    return git(['diff', '--cached', '--name-only', '--diff-filter=ACM'])
        .split('\n')
        .filter(Boolean);
}

function getPushFilesFromStdin() {
    const input = fs.readFileSync(0, 'utf8').trim();
    const names = new Set();
    for (const line of input.split('\n')) {
        const t = line.trim();
        if (!t) continue;
        const parts = t.split(/\s+/);
        if (parts.length < 4) continue;
        const [, localSha, , remoteSha] = parts;
        for (const f of filesForPushRange(remoteSha, localSha)) names.add(f);
    }
    return [...names];
}

function getPushFilesFromUpstream() {
    try {
        git(['rev-parse', '--abbrev-ref', '@{u}']);
        return diffNameOnly('@{u}..HEAD');
    } catch {
        return null;
    }
}

const mode = process.argv[2] || 'commit';

let files;
if (mode === 'commit') {
    files = getStagedFiles();
} else if (mode === 'push') {
    files = getPushFilesFromStdin();
    if (files.length === 0) {
        const up = getPushFilesFromUpstream();
        if (up) files = up;
    }
} else {
    console.error('Usage: node scripts/check-protected-config.mjs [commit|push]');
    process.exit(2);
}

const hits = files.filter(isProtected);
const gitignoreBat =
    mode === 'commit' && gitignoreContainsBat(getGitignoreContentForCommit());

if (hits.length === 0 && !gitignoreBat) process.exit(0);

if (gitignoreBat) {
    console.error(
        '\n.gitignore must not list or reference .bat files on non-comment lines.\n' +
        'Remove those lines (e.g. *.bat, !script.bat), or use ALLOW_PROTECTED_CONFIG=1 to bypass.\n'
    );
}

if (hits.length > 0) {
    console.error('\nProtected configuration paths in this operation:');
    for (const h of hits) console.error(`  - ${h}`);
    console.error(
        '\nReview these changes (build, styling, secrets, or framework behavior).\n' +
        'To proceed anyway, set ALLOW_PROTECTED_CONFIG=1 for this command.\n'
    );
}

if (ALLOW) {
    console.error('ALLOW_PROTECTED_CONFIG=1 — continuing.\n');
    process.exit(0);
}

process.exit(1);