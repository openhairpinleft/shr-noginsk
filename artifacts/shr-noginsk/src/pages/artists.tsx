import { useEffect, useState } from 'react';
import { Link } from 'wouter';

interface Artist {
  id: string;
  slug: string;
  name: string;
  specialty: string;
  photoUrl: string;
}

export default function Artists() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Художники | Ногинское отделение СХР';
    fetch('/data/artists.json')
      .then(res => res.json())
      .then(data => {
        setArtists(data);
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-muted-foreground border-t-foreground rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 py-16 md:py-24 container mx-auto px-4 md:px-8">
      <div className="mb-16 md:mb-24 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-serif mb-4">Художники</h1>
          <p className="text-muted-foreground max-w-xl">
            Действующие члены Ногинского отделения Союза Художников России. 
            Живописцы, графики, скульпторы и мастера декоративно-прикладного искусства.
          </p>
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 gap-y-12">
        {artists.map((artist) => (
          <Link key={artist.id} href={`/artists/${artist.slug}`} className="group block">
            <div className="aspect-[3/4] bg-foreground mb-6 overflow-hidden">
              <img 
                src={artist.photoUrl || undefined} 
                alt={artist.name} 
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 grayscale group-hover:grayscale-0"
                onError={(e) => (e.currentTarget.style.opacity = '0')}
              />
            </div>
            <h2 className="text-xl font-serif mb-1 group-hover:text-muted-foreground transition-colors">{artist.name}</h2>
            <div className="text-sm uppercase tracking-widest text-muted-foreground">{artist.specialty}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}