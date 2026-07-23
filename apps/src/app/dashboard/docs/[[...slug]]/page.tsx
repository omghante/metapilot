import React from 'react';
import DocsViewer from '@/components/dashboard/DocsViewer';

interface Props {
    params: Promise<{
        slug?: string[];
    }>;
}

export default async function DashboardDocsPage({ params }: Props) {
    const resolvedParams = await params;
    const initialSlug = resolvedParams.slug ? resolvedParams.slug.join('/') : 'README.md';

    return (
        <div className="w-full h-full flex-1 flex flex-col overflow-hidden">
            <DocsViewer initialSlug={initialSlug} />
        </div>
    );
}
