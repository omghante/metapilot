import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

function getDocsDir() {
    const cwd = process.cwd();
    let docsPath = path.resolve(cwd, '..', 'docs');
    if (!fs.existsSync(docsPath)) {
        docsPath = path.resolve(cwd, 'docs');
    }
    return docsPath;
}

export interface DocItem {
    name: string;
    slug: string;
    path: string;
    title: string;
}

export interface DocCategory {
    id: string;
    name: string;
    items: DocItem[];
}

const CATEGORY_NAMES: Record<string, string> = {
    'getting-started': 'Getting Started',
    'engineering': 'Engineering Handbook',
    'architecture': 'Architecture',
    'developer': 'Developer Guide',
    'api': 'API Reference',
    'modules': 'Backend Modules',
    'operations': 'Operations & Runbooks',
    'adr': 'Architecture Decision Records',
    'diagrams': 'System Diagrams',
    'guides': 'User & Operator Guides',
    'tutorials': 'Step-by-Step Tutorials',
    'examples': 'Code Examples & Configs',
    'faq': 'FAQ & Troubleshooting',
    'changelog': 'Release Changelog',
    'glossary': 'Domain Glossary',
};

// Regex to strip emojis from strings
function removeEmojis(text: string): string {
    return text
        .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}]/gu, '')
        .trim();
}

function extractTitle(content: string, fallbackName: string): string {
    const lines = content.split('\n');
    for (const line of lines) {
        if (line.startsWith('# ')) {
            const rawTitle = line.replace('# ', '').trim();
            return removeEmojis(rawTitle);
        }
    }
    return removeEmojis(fallbackName);
}

export async function GET(request: NextRequest) {
    try {
        const docsDir = getDocsDir();
        const { searchParams } = new URL(request.url);
        const requestedFile = searchParams.get('file');

        if (requestedFile) {
            // Sanitize requested path to prevent directory traversal
            const safeRelativePath = path.normalize(requestedFile).replace(/^(\.\.[\/\\])+/, '');
            const fullPath = path.join(docsDir, safeRelativePath);

            if (!fullPath.startsWith(docsDir) || !fs.existsSync(fullPath)) {
                return NextResponse.json({ error: 'Documentation file not found' }, { status: 404 });
            }

            let content = fs.readFileSync(fullPath, 'utf-8');
            content = removeEmojis(content);
            const title = extractTitle(content, path.basename(safeRelativePath));

            return NextResponse.json({
                file: safeRelativePath,
                title,
                content,
            });
        }

        // Return tree structure of all markdown files
        const categoriesMap: Record<string, DocItem[]> = {};

        if (!fs.existsSync(docsDir)) {
            return NextResponse.json({ categories: [] });
        }

        const entries = fs.readdirSync(docsDir, { recursive: true, withFileTypes: true });

        for (const entry of entries) {
            if (entry.isFile() && entry.name.endsWith('.md')) {
                const relativePath = path.relative(docsDir, path.join(entry.parentPath || entry.path, entry.name));
                const parts = relativePath.split(path.sep);

                let catId = 'general';
                if (parts.length > 1) {
                    catId = parts[0];
                }

                if (!categoriesMap[catId]) {
                    categoriesMap[catId] = [];
                }

                let content = '';
                try {
                    content = fs.readFileSync(path.join(docsDir, relativePath), 'utf-8');
                } catch {
                    // ignore read errors for tree list
                }

                const title = extractTitle(content, entry.name.replace('.md', ''));
                const slug = relativePath.replace(/[\/\\]/g, '/');

                categoriesMap[catId].push({
                    name: entry.name,
                    slug,
                    path: relativePath,
                    title,
                });
            }
        }

        // Format response categories
        const categories: DocCategory[] = Object.keys(CATEGORY_NAMES).map((catId) => {
            const items = categoriesMap[catId] || [];
            // Sort items so README.md comes first
            items.sort((a, b) => {
                if (a.name.toLowerCase() === 'readme.md') return -1;
                if (b.name.toLowerCase() === 'readme.md') return 1;
                return a.title.localeCompare(b.title);
            });

            return {
                id: catId,
                name: CATEGORY_NAMES[catId] || catId,
                items,
            };
        }).filter(cat => cat.items.length > 0);

        // Add root README.md if present
        if (categoriesMap['general'] || fs.existsSync(path.join(docsDir, 'README.md'))) {
            const rootItems = categoriesMap['general'] || [];
            if (rootItems.length > 0) {
                categories.unshift({
                    id: 'overview-portal',
                    name: 'Documentation Portal',
                    items: rootItems,
                });
            }
        }

        return NextResponse.json({ categories });
    } catch (err: any) {
        return NextResponse.json({ error: err.message || 'Failed to fetch documentation' }, { status: 500 });
    }
}
