import { useEffect, useState } from 'react';

interface AboutData {
  title: string;
  intro: string;
  history: string;
  mission: string;
  stats: { membersCount: number; foundedYear: number; exhibitionsPerYear: number; };
  team: Array<{ role: string; name: string; }>;
}

export default function About() {
  const [data, setData] = useState<AboutData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'О нас | Ногинское отделение СХР';
    fetch('/data/about.json')
      .then(res => res.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  if (loading || !data) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-muted-foreground border-t-foreground rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex-1">
      <div className="container mx-auto px-4 md:px-8 py-16 md:py-24 max-w-5xl">
        <h1 className="text-4xl md:text-5xl font-serif mb-12 text-center">{data.title}</h1>
        
        <div className="text-xl md:text-2xl font-serif leading-relaxed text-center mb-20 max-w-3xl mx-auto">
          "{data.intro}"
        </div>
        
        <div className="grid md:grid-cols-2 gap-16 mb-24">
          <div>
            <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-6">История</h2>
            <p className="leading-relaxed text-foreground/80">{data.history}</p>
          </div>
          <div>
            <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-6">Миссия</h2>
            <p className="leading-relaxed text-foreground/80">{data.mission}</p>
          </div>
        </div>

        <div className="border-y border-border py-16 mb-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
            <div>
              <div className="text-5xl font-serif mb-2">{data.stats.membersCount}</div>
              <div className="text-sm uppercase tracking-widest text-muted-foreground">Действующих членов</div>
            </div>
            <div>
              <div className="text-5xl font-serif mb-2">{data.stats.foundedYear}</div>
              <div className="text-sm uppercase tracking-widest text-muted-foreground">Год основания</div>
            </div>
            <div>
              <div className="text-5xl font-serif mb-2">{data.stats.exhibitionsPerYear}+</div>
              <div className="text-sm uppercase tracking-widest text-muted-foreground">Выставок ежегодно</div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-serif mb-10 text-center">Руководство отделения</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {data.team.map((member, i) => (
              <div key={i} className="text-center">
                <div className="text-lg font-serif mb-1">{member.name}</div>
                <div className="text-sm text-muted-foreground">{member.role}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}