import { useEffect, useState } from 'react';
import { Link, useRoute } from 'wouter';

interface NewsItem {
  id: string;
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  body: string;
  imageUrl: string;
}

export default function NewsArticle() {
  const [, params] = useRoute('/news/:slug');
  const slug = params?.slug ?? '';
  const [article, setArticle] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/data/news.json')
      .then(res => res.json())
      .then((data: NewsItem[]) => {
        const found = data.find(n => n.slug === slug);
        if (found) {
          setArticle(found);
          document.title = `${found.title} | Новости СХР`;
        }
        setLoading(false);
      })
      .catch(console.error);
  }, [slug]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-muted-foreground border-t-foreground rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4">
        <h1 className="text-2xl font-serif">Новость не найдена</h1>
        <Link href="/news" className="text-sm uppercase tracking-widest border-b border-foreground pb-0.5">
          Вернуться к новостям
        </Link>
      </div>
    );
  }

  const dateObj = new Date(article.date);
  const dateStr = dateObj.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <article className="flex-1 py-16 md:py-24">
      <div className="container mx-auto px-4 md:px-8 max-w-3xl mb-12">
        <Link href="/news" className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors mb-12 block">
          ← Все новости
        </Link>
        <time className="text-sm uppercase tracking-widest text-muted-foreground mb-4 block">
          {dateStr}
        </time>
        <h1 className="text-3xl md:text-5xl font-serif leading-tight mb-8">
          {article.title}
        </h1>
        <p className="text-xl text-foreground/70 font-serif leading-relaxed italic">
          {article.excerpt}
        </p>
      </div>

      <div className="w-full h-[50vh] md:h-[70vh] bg-foreground mb-16 relative">
        <img 
          src={article.imageUrl || undefined} 
          alt={article.title}
          className="w-full h-full object-cover grayscale"
          onError={(e) => (e.currentTarget.style.opacity = '0')}
        />
      </div>

      <div className="container mx-auto px-4 md:px-8 max-w-3xl">
        <div className="prose prose-lg prose-neutral prose-p:leading-relaxed prose-p:text-foreground/90 max-w-none">
          {article.body.split('\n\n').map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </div>
    </article>
  );
}