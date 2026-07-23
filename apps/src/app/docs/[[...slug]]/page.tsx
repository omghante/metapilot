import React from 'react';
import DocsViewer from '@/components/dashboard/DocsViewer';
import LandingNavbar from '@/components/layout/LandingNavbar';

interface Props {
    params: Promise<{
        slug?: string[];
    }>;
}

export default async function PublicDocsPage({ params }: Props) {
    const resolvedParams = await params;
    const initialSlug = resolvedParams.slug ? resolvedParams.slug.join('/') : 'README.md';

    return (
        <div className="h-screen bg-white flex flex-col w-full overflow-hidden">
            <LandingNavbar />
            <main className="flex-1 w-full overflow-hidden flex flex-col min-h-0">
                <DocsViewer initialSlug={initialSlug} />
            </main>
        </div>
    );
}
