import { useEffect, useState } from 'react';

interface ContactsData {
  address: string;
  phone: string;
  email: string;
  schedule: string;
  mapEmbedUrl: string;
  socialLinks: { vk: string; telegram: string; };
  galleryAddress: string;
  gallerySchedule: string;
}

export default function Contacts() {
  const [data, setData] = useState<ContactsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Контакты | Ногинское отделение СХР';
    fetch('/data/contacts.json')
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
      <div className="container mx-auto px-4 md:px-8 py-16 md:py-24 max-w-6xl">
        <h1 className="text-4xl md:text-5xl font-serif mb-16">Контакты</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 md:gap-24 mb-24">
          <div className="flex flex-col gap-12">
            <div>
              <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-4">Отделение</h2>
              <div className="text-lg leading-relaxed text-foreground/90">
                <p className="mb-2">{data.address}</p>
                <p className="mb-4">{data.schedule.split('\n').map((line, i) => <span key={i} className="block">{line}</span>)}</p>
                <p className="mb-1"><a href={`tel:${data.phone.replace(/[^+\d]/g, '')}`} className="hover:text-muted-foreground transition-colors">{data.phone}</a></p>
                <p><a href={`mailto:${data.email}`} className="hover:text-muted-foreground transition-colors">{data.email}</a></p>
              </div>
            </div>

            <div>
              <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-4">Выставочный центр</h2>
              <div className="text-lg leading-relaxed text-foreground/90">
                <p className="mb-2">{data.galleryAddress}</p>
                <p>{data.gallerySchedule.split('\n').map((line, i) => <span key={i} className="block">{line}</span>)}</p>
              </div>
            </div>

            <div>
              <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-4">Социальные сети</h2>
              <div className="flex gap-6">
                <a href={data.socialLinks.vk} target="_blank" rel="noreferrer" className="text-sm uppercase tracking-widest font-medium border-b border-foreground/20 pb-0.5 hover:border-foreground transition-colors">
                  ВКонтакте
                </a>
                <a href={data.socialLinks.telegram} target="_blank" rel="noreferrer" className="text-sm uppercase tracking-widest font-medium border-b border-foreground/20 pb-0.5 hover:border-foreground transition-colors">
                  Telegram
                </a>
              </div>
            </div>
          </div>
          
          <div className="h-[400px] lg:h-auto min-h-[400px] bg-foreground grayscale flex items-center justify-center">
            {data.mapEmbedUrl ? (
              <iframe
                src={data.mapEmbedUrl}
                width="100%"
                height="100%"
                frameBorder="0"
                title="Карта"
                className="w-full h-full"
              ></iframe>
            ) : (
              <span className="text-background/40 text-sm tracking-widest uppercase">Карта</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}