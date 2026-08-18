import { useEffect, useState, useMemo } from 'react';
import { Link } from 'wouter';

interface Artist {
  id: string;
  slug: string;
  name: string;
  specialty: string;
  artworks: Artwork[];
}
interface Artwork {
  id: string;
  title: string;
  imageUrl: string;
  year: number | null;
  technique: string;
}

export default function Home() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Ногинское отделение Союза Художников России';
    fetch('/data/artists.json')
      .then(res => res.json())
      .then(data => {
        setArtists(data);
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  // Get up to 6 random artworks across all artists for the hero
  const featuredArtworks = useMemo(() => {
    if (!artists.length) return [];
    const all = artists.flatMap(a => a.artworks.map(art => ({ ...art, artist: a })));
    // predictable random based on length for stability or just shuffle
    // Let's just shuffle once per mount
    return all.sort(() => 0.5 - Math.random()).slice(0, 6);
  }, [artists]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-muted-foreground border-t-foreground rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Hero section */}
      <section className="relative min-h-[85vh] flex items-center justify-center py-20 overflow-hidden">
        {/* Abstract background from artworks */}
        <div className="absolute inset-0 z-0 opacity-20">
          <div className="grid grid-cols-2 md:grid-cols-3 h-full w-full gap-1">
            {featuredArtworks.map((art, i) => (
              <div key={i} className="w-full h-full bg-foreground relative">
                <img 
                  src={art.imageUrl} 
                  alt="" 
                  className="w-full h-full object-cover grayscale opacity-50"
                  // Use invisible img trick if self-hosted image is broken
                  onError={(e) => (e.currentTarget.style.opacity = '0')}
                />
              </div>
            ))}
          </div>
          <div className="absolute inset-0 bg-background/80 backdrop-blur-[2px]"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10 text-center max-w-4xl">
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-serif mb-6 leading-tight">
            Искусство, <br/>
            сохраняющее время
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-12 max-w-2xl mx-auto font-light leading-relaxed">
            Ногинское отделение Союза Художников России объединяет мастеров живописи, графики и скульптуры. Традиции и современность в работах признанных авторов.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              href="/artists" 
              className="px-8 py-4 bg-foreground text-background hover:bg-foreground/90 transition-colors uppercase tracking-widest text-sm"
            >
              Наши художники
            </Link>
            <Link 
              href="/about" 
              className="px-8 py-4 border border-border hover:border-foreground transition-colors uppercase tracking-widest text-sm"
            >
              История отделения
            </Link>
          </div>
        </div>
      </section>

      {/* Featured works row */}
      <section className="py-20 bg-card">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex items-end justify-between mb-12">
            <h2 className="text-3xl font-serif">Избранные работы</h2>
            <Link href="/artists" className="text-sm uppercase tracking-widest hover:text-muted-foreground transition-colors">
              В галерею →
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredArtworks.slice(0, 3).map((art, i) => (
              <Link key={i} href={`/artists/${art.artist.slug}`} className="group block">
                <div className="aspect-[4/5] bg-foreground relative overflow-hidden mb-4">
                  <img 
                    src={art.imageUrl} 
                    alt={art.title} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    onError={(e) => (e.currentTarget.style.opacity = '0')}
                  />
                </div>
                <h3 className="font-serif text-xl mb-1">{art.title}</h3>
                <p className="text-muted-foreground text-sm">{art.artist.name} • {art.year || ''}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}