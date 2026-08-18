import { useEffect, useState } from 'react';
import { Link } from 'wouter';

interface NewsItem {
  id: string;
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  imageUrl: string;
}

export default function News() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Новости | Ногинское отделение СХР';
    fetch('/data/news.json')
      .then(res => res.json())
      .then(data => {
        setNews(data);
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
    <div className="flex-1 py-16 md:py-24 container mx-auto px-4 md:px-8 max-w-5xl">
      <h1 className="text-4xl md:text-5xl font-serif mb-16">Новости и события</h1>
      
      <div className="flex flex-col gap-16 md:gap-24">
        {news.map((item) => {
          const dateObj = new Date(item.date);
          const dateStr = dateObj.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          });

          return (
            <article key={item.id} className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 group">
              <div className="md:col-span-5 aspect-[4/3] bg-foreground overflow-hidden">
                <Link href={`/news/${item.slug}`} className="block w-full h-full">
                  <img 
                    src={item.imageUrl || undefined} 
                    alt={item.title} 
                    className="w-full h-full object-cover grayscale transition-all duration-700 group-hover:scale-105 group-hover:grayscale-0"
                    onError={(e) => (e.currentTarget.style.opacity = '0')}
                  />
                </Link>
              </div>
              <div className="md:col-span-7 flex flex-col justify-center">
                <time className="text-xs uppercase tracking-widest text-muted-foreground mb-4 block">
                  {dateStr}
                </time>
                <Link href={`/news/${item.slug}`}>
                  <h2 className="text-2xl md:text-3xl font-serif mb-4 group-hover:text-muted-foreground transition-colors">
                    {item.title}
                  </h2>
                </Link>
                <p className="text-foreground/80 leading-relaxed mb-8">
                  {item.excerpt}
                </p>
                <Link 
                  href={`/news/${item.slug}`}
                  className="text-sm uppercase tracking-widest font-medium border-b border-foreground/20 pb-1 self-start hover:border-foreground transition-colors"
                >
                  Читать далее
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}