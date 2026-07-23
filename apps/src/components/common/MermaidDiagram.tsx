"use client";

import React, { useEffect, useState, useRef } from 'react';

interface Props {
    chart: string;
}

declare global {
    interface Window {
        mermaid?: any;
    }
}

let mermaidLoadingPromise: Promise<any> | null = null;

function loadMermaidInstance(): Promise<any> {
    if (typeof window === 'undefined') return Promise.reject(new Error('SSR not supported'));
    if (window.mermaid) return Promise.resolve(window.mermaid);
    if (mermaidLoadingPromise) return mermaidLoadingPromise;

    mermaidLoadingPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
        script.async = true;
        script.onload = () => {
            if (window.mermaid) {
                resolve(window.mermaid);
            } else {
                reject(new Error('Mermaid loaded but window.mermaid is unavailable'));
            }
        };
        script.onerror = () => {
            import('mermaid')
                .then((m) => {
                    const mermaidObj = m.default || m;
                    window.mermaid = mermaidObj;
                    resolve(mermaidObj);
                })
                .catch(reject);
        };
        document.head.appendChild(script);
    });

    return mermaidLoadingPromise;
}

export const MermaidDiagram: React.FC<Props> = ({ chart }) => {
    const [svg, setSvg] = useState<string>('');
    const [error, setError] = useState<boolean>(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let isMounted = true;

        if (typeof window === 'undefined') return;

        async function renderDiagram() {
            try {
                const mermaid = await loadMermaidInstance();

                mermaid.initialize({
                    startOnLoad: false,
                    theme: 'default',
                    securityLevel: 'loose',
                    fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
                    themeVariables: {
                        fontSize: '13px',
                        fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
                    },
                    flowchart: {
                        htmlLabels: false,
                        useMaxWidth: true,
                        curve: 'basis',
                        padding: 24,
                        nodeSpacing: 40,
                        rankSpacing: 40,
                    },
                    sequence: {
                        useMaxWidth: true,
                    },
                    gantt: {
                        useMaxWidth: true,
                    },
                });

                const id = `mermaid-chart-${Math.random().toString(36).substring(2, 9)}`;
                const { svg: rawSvg } = await mermaid.render(id, chart.trim());

                // Modify Mermaid's single style attribute cleanly: keep max-width, center with margin auto, allow visible overflow
                const processedSvg = rawSvg.includes('style="')
                    ? rawSvg.replace(/style="([^"]*)"/i, 'style="$1; display: block; margin: 0 auto; overflow: visible;"')
                    : rawSvg.replace(/<svg /i, '<svg style="display: block; margin: 0 auto; overflow: visible;" ');

                if (isMounted) {
                    setSvg(processedSvg);
                    setError(false);
                }
            } catch (err) {
                console.error('Mermaid render error:', err);
                if (isMounted) {
                    setError(true);
                }
            }
        }

        if (chart) {
            renderDiagram();
        }

        return () => {
            isMounted = false;
        };
    }, [chart]);

    if (error) {
        return (
            <div className="my-6 p-4 rounded-xl bg-slate-100 border border-slate-300 text-slate-800 text-xs font-mono overflow-x-auto">
                <div className="font-bold text-slate-700 mb-2">Mermaid Diagram Source Code</div>
                <pre className="whitespace-pre-wrap">{chart}</pre>
            </div>
        );
    }

    if (!svg) {
        return (
            <div className="my-6 p-8 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center gap-2 text-xs text-slate-500">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                Rendering visual diagram...
            </div>
        );
    }

    return (
        <div className="my-8 rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 overflow-x-auto custom-scrollbar flex justify-center items-center min-h-[220px]">
                <div
                    ref={containerRef}
                    className="w-full flex justify-center items-center text-center my-auto [&_svg]:mx-auto [&_svg]:block [&_svg]:overflow-visible"
                    dangerouslySetInnerHTML={{ __html: svg }}
                />
            </div>
        </div>
    );
};

export default MermaidDiagram;
