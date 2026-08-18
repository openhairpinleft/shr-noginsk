import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[70vh]">
      <div className="text-center">
        <h1 className="text-4xl md:text-6xl font-serif mb-6">404</h1>
        <p className="text-lg text-muted-foreground mb-12">
          Страница не найдена или была удалена.
        </p>
        <Link 
          href="/" 
          className="text-sm uppercase tracking-widest font-medium border-b border-foreground pb-1 hover:text-muted-foreground transition-colors"
        >
          На главную
        </Link>
      </div>
    </div>
  );
}