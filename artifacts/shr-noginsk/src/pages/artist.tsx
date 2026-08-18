import { useEffect, useState, useCallback } from 'react';
import { useRoute } from 'wouter';
import { assignTileSizes } from '../lib/tile-layout';

interface Artwork {
  id: string;
  title: string;
  imageUrl: string;
  year: number | null;
  technique: string;
  dimensions: string;
}

interface Artist {
  id: string;
  slug: string;
  name: string;
  specialty: string;
  bioShort: string;
  bioFull: string;
  photoUrl: string;
  artworks: Artwork[];
}

function Lightbox({
  artworks,
  index,
  onClose,
  onPrev,
  onNext,
}: {
  artworks: Artwork[];
  index: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const artwork = artworks[index];

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onPrev();
      else if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, onPrev, onNext]);

  // Prevent body scroll and blur page content while lightbox is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    document.body.classList.add('has-lightbox');
    return () => {
      document.body.style.overflow = '';
      document.body.classList.remove('has-lightbox');
    };
  }, []);

  return (
    <div
      className="lightbox-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={artwork.title}
    >
      <div
        className="lightbox-panel"
        onClick={e => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          className="lightbox-close"
          onClick={onClose}
          aria-label="Закрыть"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="24" height="24">
            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/>
          </svg>
        </button>

        {/* Image */}
        <div className="lightbox-image-wrap">
          <img
            src={artwork.imageUrl || undefined}
            alt={artwork.title}
            className="lightbox-image"
            onError={e => (e.currentTarget.style.opacity = '0')}
          />
        </div>

        {/* Meta */}
        <div className="lightbox-meta">
          <h2 className="font-serif text-xl md:text-2xl leading-tight mb-1">{artwork.title}</h2>
          <div className="text-xs uppercase tracking-widest text-muted-foreground space-x-2">
            {artwork.year && <span>{artwork.year}</span>}
            {artwork.year && artwork.technique && <span>·</span>}
            {artwork.technique && <span>{artwork.technique}</span>}
            {artwork.dimensions && <span>· {artwork.dimensions}</span>}
          </div>
          <div className="lightbox-counter">
            {index + 1} / {artworks.length}
          </div>
        </div>

        {/* Navigation */}
        {artworks.length > 1 && (
          <>
            <button
              className="lightbox-nav lightbox-nav-prev"
              onClick={e => { e.stopPropagation(); onPrev(); }}
              aria-label="Предыдущая работа"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="20" height="20">
                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <button
              className="lightbox-nav lightbox-nav-next"
              onClick={e => { e.stopPropagation(); onNext(); }}
              aria-label="Следующая работа"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="20" height="20">
                <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function ArtistPage() {
  const [, params] = useRoute('/artists/:slug');
  const slug = params?.slug ?? '';
  const [artist, setArtist] = useState<Artist | null>(null);
  const [loading, setLoading] = useState(true);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    fetch('/data/artists.json')
      .then(res => res.json())
      .then((data: Artist[]) => {
        const found = data.find(a => a.slug === slug);
        if (found) {
          setArtist(found);
          document.title = `${found.name} | Художники СХР`;
        }
        setLoading(false);
      })
      .catch(console.error);
  }, [slug]);

  const openLightbox = useCallback((index: number) => setLightboxIndex(index), []);
  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const prevArtwork = useCallback(() => {
    setLightboxIndex(i => (i !== null && artist ? (i - 1 + artist.artworks.length) % artist.artworks.length : i));
  }, [artist]);
  const nextArtwork = useCallback(() => {
    setLightboxIndex(i => (i !== null && artist ? (i + 1) % artist.artworks.length : i));
  }, [artist]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-muted-foreground border-t-foreground rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <h1 className="text-2xl font-serif">Художник не найден</h1>
      </div>
    );
  }

  const tileSizes = assignTileSizes(artist.artworks, artist.slug);

  return (
    <div className="flex-1 flex flex-col md:flex-row min-h-0 relative">
      {/* Left Sidebar */}
      <aside className="
        md:w-[min(16.67vw,280px)] md:shrink-0 md:border-r md:border-border 
        md:h-[calc(100vh-4rem)] md:sticky md:top-16 md:overflow-y-auto 
        bg-background z-10 flex flex-col
        border-b md:border-b-0
      ">
        <div className="flex flex-row md:flex-col p-4 md:p-0 gap-4 md:gap-0">
          <div className="w-24 h-24 md:w-full md:h-auto md:aspect-square shrink-0 bg-foreground">
            <img 
              src={artist.photoUrl || undefined} 
              alt={artist.name}
              className="w-full h-full object-cover grayscale"
              onError={(e) => (e.currentTarget.style.opacity = '0')}
            />
          </div>
          
          <div className="flex-1 flex flex-col md:p-6 justify-center md:justify-start">
            <h1 className="text-2xl md:text-3xl font-serif mb-1 leading-tight">{artist.name}</h1>
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-4 md:mb-8">
              {artist.specialty}
            </div>

            <div className="hidden md:block">
              <div 
                className="text-sm leading-relaxed text-foreground/80 overflow-hidden transition-[max-height] duration-500 ease-in-out"
                style={{ maxHeight: bioExpanded ? '1000px' : '6rem' }}
              >
                {bioExpanded ? artist.bioFull : artist.bioShort}
              </div>
              <button 
                onClick={() => setBioExpanded(!bioExpanded)}
                className="text-xs uppercase tracking-widest font-medium mt-4 hover:text-muted-foreground transition-colors border-b border-foreground/20 pb-0.5"
              >
                {bioExpanded ? 'Свернуть' : 'Развернуть'}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile bio toggle */}
        <div className="md:hidden px-4 pb-4">
          <div 
            className="text-sm leading-relaxed text-foreground/80 overflow-hidden transition-[max-height] duration-500 ease-in-out"
            style={{ maxHeight: bioExpanded ? '1000px' : '4.5rem' }}
          >
            {bioExpanded ? artist.bioFull : artist.bioShort}
          </div>
          <button 
            onClick={() => setBioExpanded(!bioExpanded)}
            className="text-xs uppercase tracking-widest font-medium mt-2 hover:text-muted-foreground transition-colors"
          >
            {bioExpanded ? 'Свернуть' : 'Развернуть'}
          </button>
        </div>
      </aside>

      {/* Right Content Zone */}
      <main className="flex-1 bg-background min-h-[50vh]">
        <div className="artwork-grid">
          {artist.artworks.map((artwork, i) => {
            const [colSpan, rowSpan] = tileSizes[i] || [1, 1];
            return (
              <div
                key={artwork.id}
                className="artwork-tile group"
                style={{ 
                  gridColumn: `span ${colSpan}`, 
                  gridRow: `span ${rowSpan}` 
                }}
                data-testid={`tile-artwork-${artwork.id}`}
                onClick={() => openLightbox(i)}
                role="button"
                tabIndex={0}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') openLightbox(i); }}
                aria-label={`Открыть: ${artwork.title}`}
              >
                <img 
                  src={artwork.imageUrl || undefined} 
                  alt={artwork.title} 
                  loading="lazy"
                  onError={(e) => (e.currentTarget.style.opacity = '0')}
                />
                <div className="artwork-overlay flex flex-col justify-end">
                  <h3 className="font-serif text-lg leading-tight mb-1">{artwork.title}</h3>
                  <div className="text-xs font-light opacity-80 uppercase tracking-wider">
                    {artwork.year && `${artwork.year} • `}{artwork.technique}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <Lightbox
          artworks={artist.artworks}
          index={lightboxIndex}
          onClose={closeLightbox}
          onPrev={prevArtwork}
          onNext={nextArtwork}
        />
      )}
    </div>
  );
}
