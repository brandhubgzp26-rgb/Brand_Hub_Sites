import ProductCatalog from "@/components/ProductCatalog";
import { getPublicCategories, getPublicProducts } from "@/lib/publicProducts";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Products - Brand Hub",
  description: "Browse men's clothing at Brand Hub, including shirts, T-shirts, jeans, trousers, casual, formal, and ethnic wear.",
};

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([
    getPublicProducts(),
    getPublicCategories(),
  ]);

  return (
    <main className="bg-white">
      {/* Header */}
      <section className="page-hero-background relative min-h-44 overflow-hidden sm:min-h-52">
        <div className="relative mx-auto flex min-h-44 max-w-7xl items-center px-6 py-6 sm:min-h-52 sm:py-8">
          <div>
            <p className="mb-3 text-xs font-semibold text-white/80">Home <span className="mx-2 text-accent">›</span> Products</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Our <span className="text-accent">Products</span></h1>
            <p className="mt-3 mb-6 max-w-2xl text-sm font-medium leading-relaxed text-white/90 sm:mb-7">Explore men&apos;s shirts, T-shirts, jeans, trousers, casual wear, formal wear, ethnic wear, and fashion accessories.</p>
            <div className="flex flex-wrap gap-3">
            <Link href="/catalogue" className="inline-flex items-center gap-2 bg-accent px-6 py-3 text-sm font-bold text-white transition hover:bg-accent-dark">
              View Catalogue <ArrowRight size={18} />
            </Link>
            <Link href="/catalogue" className="inline-flex items-center border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20">
              Download PDF
            </Link>
          </div>
          </div>
        </div>
      </section>

      {/* All Products */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4">
          {products.length ? <ProductCatalog products={products} categories={categories.map(({ slug, name }) => ({ slug, name }))} /> : <p className="text-gray-500">No products are available right now.</p>}
        </div>
      </section>
    </main>
  );
}
