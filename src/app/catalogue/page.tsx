import { BookOpen, Download, ExternalLink } from "lucide-react";

export const metadata = {
  title: "Catalogue - Brand Hub",
  description: "View and download the Brand Hub product catalogue and technical brochures.",
};

export default function CataloguePage() {
  const catalogues = [
    {
      title: "Brand Hub Clothing Catalogue",
      description: "View the complete men's clothing range and product collection.",
      file: "/catalogue-0001.pdf",
      downloadName: "Brand-Hub-Catalogue-0001.pdf",
    },
    {
      title: "Brand Hub Product Catalogue",
      description: "Browse the latest clothing styles, products and catalogue details.",
      file: "/catalogue-0002.pdf",
      downloadName: "Brand-Hub-Catalogue-0002.pdf",
    },
  ];

  return (
    <main className="bg-white">
      <section className="page-hero-background relative min-h-44 overflow-hidden sm:min-h-52">
        <div className="relative mx-auto flex min-h-44 max-w-7xl items-center px-6 py-6 sm:min-h-52 sm:py-8">
          <div>
            <p className="mb-3 text-xs font-semibold text-white/80">Home <span className="mx-2 text-accent">›</span> Catalogue</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Product <span className="text-accent">Catalogue</span></h1>
            <p className="mt-3 max-w-md text-sm font-medium leading-relaxed text-white/90">
              Browse our collection of men&apos;s clothing, including casual, formal, ethnic wear, and fashion accessories.
            </p>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-10 text-center">
            <div className="mx-auto flex items-center justify-center gap-2 text-accent">
              <BookOpen size={20} />
              <span className="text-xs font-bold uppercase tracking-widest">Company Resources</span>
            </div>
            <h2 className="mt-3 text-3xl font-extrabold text-gray-900">Our Catalogues</h2>
            <p className="mx-auto mt-3 max-w-2xl text-gray-600">Open a catalogue online or download it for offline reference.</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {catalogues.map((catalogue) => (
              <article key={catalogue.file} className="border border-gray-200 bg-white p-6 shadow-sm transition hover:border-accent hover:shadow-lg">
                <div className="flex h-14 w-14 items-center justify-center bg-accent/10 text-accent">
                  <BookOpen size={28} />
                </div>
                <h3 className="mt-6 text-xl font-bold text-primary">{catalogue.title}</h3>
                <p className="mt-3 min-h-14 text-sm leading-6 text-gray-600">{catalogue.description}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a href={catalogue.file} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-accent px-4 py-2.5 text-sm font-bold text-white transition hover:bg-accent-dark">
                    <ExternalLink size={16} /> Open Catalogue
                  </a>
                  <a href={catalogue.file} download={catalogue.downloadName} className="inline-flex items-center gap-2 border border-gray-300 px-4 py-2.5 text-sm font-bold text-gray-700 transition hover:border-primary hover:text-primary">
                    <Download size={16} /> Download
                  </a>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-12 h-[70vh] overflow-hidden border border-gray-200 bg-white shadow-sm">
            <iframe
              src="/catalogue-0001.pdf#view=FitH"
              title="Brand Hub Clothing Catalogue"
              className="h-full w-full"
            />
          </div>
          <p className="mt-3 text-center text-sm text-gray-500">Brand Hub Clothing Catalogue preview. Use Open Catalogue to view or download a PDF.</p>
        </div>
      </section>
    </main>
  );
}
