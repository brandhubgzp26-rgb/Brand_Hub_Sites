"use client";

import EnquiryButton from "@/components/EnquiryButton";
import { parseProductPrice } from "@/lib/orders";
import type { PublicProduct, PublicProductCategory } from "@/lib/publicProducts";
import { Check, SlidersHorizontal, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

const MAX_PRICE = 50000;

function getBrand(product: PublicProduct) {
  const entry = Object.entries(product.specifications || {}).find(([key, value]) =>
    /^brand(?:\s+name)?$/i.test(key.trim()) && value.trim(),
  );
  return entry?.[1].trim() || "";
}

export default function ProductCatalog({
  products,
  categories,
}: {
  products: PublicProduct[];
  categories: Pick<PublicProductCategory, "slug" | "name">[];
}) {
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);

  const brandOptions = useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((product) => {
      const brand = getBrand(product);
      if (brand) counts.set(brand, (counts.get(brand) || 0) + 1);
    });
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [products]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((product) => counts.set(product.categorySlug, (counts.get(product.categorySlug) || 0) + 1));
    return counts;
  }, [products]);

  const filteredProducts = useMemo(
    () => products.filter((product) => {
      const price = parseProductPrice(product.pricePerMeter || "");
      const matchesPrice = price === null || price <= maxPrice * 100;
      const matchesCategory = selectedCategories.length === 0 || selectedCategories.includes(product.categorySlug);
      const brand = getBrand(product);
      const matchesBrand = selectedBrands.length === 0 || selectedBrands.includes(brand);
      return matchesPrice && matchesCategory && matchesBrand;
    }),
    [maxPrice, products, selectedBrands, selectedCategories],
  );

  const toggleOption = (value: string, selected: string[], update: (next: string[]) => void) => {
    update(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  };

  const resetFilters = () => {
    setMaxPrice(MAX_PRICE);
    setSelectedCategories([]);
    setSelectedBrands([]);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
      <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="flex items-center gap-2 font-bold text-slate-900">
            <SlidersHorizontal size={18} className="text-primary" />
            Filters
          </h2>
          <button type="button" onClick={resetFilters} className="text-xs font-semibold text-primary hover:text-primary-dark">
            Clear all
          </button>
        </div>

        <section className="border-b border-slate-100 pb-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">Price</h3>
            <span className="text-xs font-semibold text-slate-500">₹0 – ₹{maxPrice.toLocaleString("en-IN")}</span>
          </div>
          <input
            type="range"
            min="0"
            max={MAX_PRICE}
            step="500"
            value={maxPrice}
            onChange={(event) => setMaxPrice(Number(event.target.value))}
            aria-label="Maximum price"
            className="h-2 w-full cursor-pointer accent-primary"
          />
          <div className="mt-1 flex justify-between text-[11px] text-slate-400">
            <span>₹0</span>
            <span>₹50,000</span>
          </div>
        </section>

        <section className="border-b border-slate-100 py-5">
          <h3 className="mb-3 text-sm font-bold text-slate-800">Category</h3>
          <div className="max-h-56 space-y-3 overflow-y-auto pr-1">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={selectedCategories.length === 0}
                onChange={() => setSelectedCategories([])}
                className="h-4 w-4 rounded border-slate-300 accent-primary"
              />
              <span className="flex-1">All categories</span>
              <span className="text-xs text-slate-400">{products.length}</span>
            </label>
            {categories.map((category) => (
              <label key={category.slug} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(category.slug)}
                  onChange={() => toggleOption(category.slug, selectedCategories, setSelectedCategories)}
                  className="h-4 w-4 rounded border-slate-300 accent-primary"
                />
                <span className="flex-1">{category.name}</span>
                <span className="text-xs text-slate-400">{categoryCounts.get(category.slug) || 0}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="pt-5">
          <h3 className="mb-3 text-sm font-bold text-slate-800">Brand</h3>
          {brandOptions.length ? (
            <div className="max-h-48 space-y-3 overflow-y-auto pr-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={selectedBrands.length === 0}
                  onChange={() => setSelectedBrands([])}
                  className="h-4 w-4 rounded border-slate-300 accent-primary"
                />
                <span className="flex-1">All brands</span>
                <span className="text-xs text-slate-400">{brandOptions.reduce((total, [, count]) => total + count, 0)}</span>
              </label>
              {brandOptions.map(([brand, count]) => (
                <label key={brand} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(brand)}
                    onChange={() => toggleOption(brand, selectedBrands, setSelectedBrands)}
                    className="h-4 w-4 rounded border-slate-300 accent-primary"
                  />
                  <span className="flex-1">{brand}</span>
                  <span className="text-xs text-slate-400">{count}</span>
                </label>
              ))}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-slate-500">Brand filters will appear when products have a Brand value in Product Details.</p>
          )}
        </section>
      </aside>

      <section aria-labelledby="all-products-heading">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 id="all-products-heading" className="text-2xl font-bold text-slate-900">All Products</h2>
            <p className="mt-1 text-sm text-slate-500">Browse products across all categories.</p>
          </div>
          <p className="shrink-0 text-sm font-medium text-slate-500">{filteredProducts.length} products</p>
        </div>

        {filteredProducts.length ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => (
              <article key={product.id} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
                <Link href={`/products/${product.categorySlug}/${product.id}`} className="relative block h-48 overflow-hidden bg-slate-50 sm:h-52">
                  <Image src={product.image} alt={product.name} fill sizes="(min-width: 1280px) 25vw, (min-width: 640px) 33vw, 100vw" className="object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]" />
                  {product.isNewArrival && <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">New</span>}
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{product.category}</p>
                  <Link href={`/products/${product.categorySlug}/${product.id}`} className="mt-1 line-clamp-2 font-bold text-slate-900 transition-colors group-hover:text-primary">
                    {product.name}
                  </Link>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-500">{product.description}</p>
                  <p className="mt-4 text-sm font-bold text-slate-900">{product.pricePerMeter || "Price on request"}</p>
                  <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                    <Link href={`/products/${product.categorySlug}/${product.id}`} className="rounded-lg bg-slate-900 px-3 py-2.5 text-center text-xs font-bold text-white transition-colors hover:bg-black">
                      View Product
                    </Link>
                    <EnquiryButton
                      productName={product.name}
                      productCategory={product.category}
                      productDescription={product.description}
                      productPrice={product.pricePerMeter}
                      productSpecifications={product.specifications}
                      productApplications={product.applications}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:border-primary hover:text-primary"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
              <X size={20} />
            </span>
            <h3 className="mt-4 font-bold text-slate-800">No products match these filters</h3>
            <p className="mt-1 text-sm text-slate-500">Try changing or clearing your selected filters.</p>
            <button type="button" onClick={resetFilters} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white hover:bg-primary-dark">
              <Check size={16} />
              Clear filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
