import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

import { useApp } from '../context/AppContext';

export const CaseStudyPdfViewerPage: React.FC = () => {
  const navigate = useNavigate();
  const { setDesktopDisplayMode } = useApp();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await (containerRef.current ?? document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  return (
    <div
      ref={containerRef}
      className="min-h-[100dvh] h-[100dvh] bg-[#17231D] text-white flex flex-col overflow-hidden"
    >
      {/* Top Toolbar */}
      <header className="shrink-0 bg-[#103E32] border-b border-white/15 px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              setDesktopDisplayMode('showcase');
              navigate('/');
            }}
            className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#91EFBC]" />
            <span>Return to Landing Page</span>
          </button>
          <div className="hidden md:block min-w-0">
            <h1 className="text-sm font-bold text-white truncate">
              PaisaPilot — Two-Page Product Case Study Deck
            </h1>
            <p className="text-[11px] text-[#C7D7CE] truncate">
              Jaya Dangolia · 2022MS11910 · IIT Delhi · PM Assignment Option B
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Zoom Controls */}
          <div className="inline-flex items-center bg-black/25 border border-white/15 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(60, z - 20))}
              disabled={zoom <= 60}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-40 transition-colors"
              aria-label="Zoom out"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              className="px-2 h-8 text-[11px] font-bold tabular-nums text-[#91EFBC] hover:bg-white/10 rounded-lg transition-colors"
              title="Reset zoom to 100%"
            >
              {zoom}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(200, z + 20))}
              disabled={zoom >= 200}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-40 transition-colors"
              aria-label="Zoom in"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {zoom !== 100 && (
              <button
                type="button"
                onClick={() => setZoom(100)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#C7D7CE] hover:bg-white/10 transition-colors"
                aria-label="Reset zoom"
                title="Reset zoom"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            title={isFullscreen ? 'Exit full screen' : 'Full screen'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-[#91EFBC]" />
                <span className="hidden sm:inline">Exit Full Screen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-[#91EFBC]" />
                <span className="hidden sm:inline">Full Screen</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('/case-study')}
            className="hidden lg:inline-flex h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-[#E6EFE3] text-xs font-medium items-center gap-1.5 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Detailed Case Study</span>
          </button>

          <a
            href="/PaisaPilot-Case-Study.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            title="Open PDF in browser tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Open Raw PDF</span>
          </a>

          <a
            href="/PaisaPilot-Case-Study.pdf"
            download="PaisaPilot-Case-Study.pdf"
            className="h-9 px-3.5 rounded-xl bg-[#91EFBC] hover:bg-[#a6f4ca] text-[#082D23] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </a>
        </div>
      </header>

      {/* Mobile quick banner for devices that restrict inline multi-page iframe PDF rendering */}
      <div className="sm:hidden shrink-0 bg-[#082D23] px-3 py-2 border-b border-white/10 flex items-center justify-between gap-2 text-[11px] text-[#E6EFE3]">
        <span>Two-Page Product Strategy Deck</span>
        <a
          href="/PaisaPilot-Case-Study.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#91EFBC] underline underline-offset-2 shrink-0"
        >
          Open Full PDF
        </a>
      </div>

      {/* Scrollable & Zoomable Embedded Final PDF Deck */}
      <div className="flex-1 min-h-0 overflow-auto p-3 sm:p-5 flex justify-center items-start bg-[#1F2723]">
        <div
          className="transition-[width,height] duration-150"
          style={{
            width: `${zoom}%`,
            minWidth: zoom <= 100 ? '100%' : undefined,
            height: `${Math.max(82, Math.round(zoom * 0.85))}dvh`,
          }}
        >
          <iframe
            title="PaisaPilot Two-Page Product Case Study Deck"
            src="/PaisaPilot-Case-Study.pdf#view=FitH&toolbar=1&navpanes=0"
            className="w-full h-full rounded-xl bg-white shadow-2xl border border-white/10"
          />
        </div>
      </div>
    </div>
  );
};
