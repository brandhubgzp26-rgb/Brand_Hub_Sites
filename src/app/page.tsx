import EnquiryButton from "@/components/EnquiryButton";
import HomeProductReviews from "@/components/HomeProductReviews";
import InquiryForm from "@/components/InquiryForm";
import RatingSummary from "@/components/RatingSummary";
import TrendingCarousel from "@/components/TrendingCarousel";
import { companyInfo } from "@/data/company";
import { getHomepageProductReviews } from "@/lib/productReviews";
import { getRecentPublishedBlogs, parseBlogImages } from "@/lib/publicBlogs";
import { getPublicBrands, getPublicProjectImages } from "@/lib/publicGalleries";
import {
  getPublicCategories,
  getPublicFeaturedProducts,
  getPublicNewArrivals,
} from "@/lib/publicProducts";
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock,
  Factory,
  Phone,
  Shield,
  Star,
  Tag,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import categoryStyles from "./products/category-cards.module.css";

export const dynamic = "force-dynamic";

const iconMap: Record<string, React.ReactNode> = {
  shield: <Shield size={28} />,
  clock: <Clock size={28} />,
  tag: <Tag size={28} />,
  users: <Users size={28} />,
  truck: <Truck size={28} />,
  calendar: <Calendar size={28} />,
};

export default async function HomePage() {
  const [
    categories,
    newArrivals,
    featuredProducts,
    projectImages,
    recentBlogs,
    brands,
    reviewData,
  ] = await Promise.all([
    getPublicCategories(),
    getPublicNewArrivals(8),
    getPublicFeaturedProducts(8),
    getPublicProjectImages(),
    getRecentPublishedBlogs(3),
    getPublicBrands(),
    getHomepageProductReviews(),
  ]);

  return (
    <main>
      {/* ==================== HERO SECTION ==================== */}
      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#082b66_0%,#0b3d91_68%,#09285a_100%)]">
        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6">
          <div className="grid min-h-[600px] grid-cols-1 items-center gap-8 py-8 md:grid-cols-[52%_48%] md:gap-3 xl:grid-cols-[46%_54%] xl:gap-4 xl:py-9">
            <div className="hero-blend-panel relative mx-auto aspect-[8/5] w-full max-w-[800px] overflow-hidden bg-[#0b3d91] md:col-start-2 md:row-start-1">
              <Image
                src="/images/brand-hub-right-panel.png"
                alt="Brand Hub men's clothing display"
                fill
                priority
                sizes="(min-width: 1280px) 54vw, 100vw"
                className="object-contain object-center"
              />
            </div>

            <div className="flex w-full max-w-[700px] flex-col justify-center text-white md:col-start-1 md:row-start-1 md:pr-2 xl:pr-4">
              <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-4 py-2 text-sm font-semibold backdrop-blur-md">
                <Award size={16} className="text-accent" />
                <span>Men&apos;s Clothing in Ghazipur</span>
              </div>

              <h1 className="max-w-[620px] text-[2.25rem] font-extrabold leading-[1.06] tracking-[-0.035em] sm:text-[2.75rem] md:text-[2rem] xl:text-[3rem]">
                <span className="block">Your Trusted Men&apos;s Clothing</span>
                <span className="block text-accent">Store &amp; Fashion Store</span>
                <span className="block text-accent">in Ghazipur</span>
              </h1>

              <ul className="mt-6 grid gap-x-5 gap-y-2.5 sm:grid-cols-2">
                {[
                  "Premium Quality Men's Clothing from Trusted Brands",
                  "Casual Wear, Formal Wear & Ethnic Wear",
                  "Shirts, T-Shirts, Jeans, Trousers & Men's Accessories",
                  "Latest Fashion Trends at Competitive Prices",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-[13px] font-medium leading-5 text-white/90 sm:text-sm"
                  >
                    <CheckCircle size={18} className="mt-0.5 shrink-0 text-accent" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={`tel:${companyInfo.contact.phoneHref}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-all hover:bg-primary-dark"
                >
                  <Phone size={16} /> Call Now
                </a>
                <a
                  href={`https://wa.me/${companyInfo.contact.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-all hover:bg-[#1eb858]"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  WhatsApp
                </a>
                <Link
                  href="/products"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white px-5 py-3 text-sm font-bold text-primary shadow-lg transition-all hover:bg-gray-100"
                >
                  View Products <ArrowRight size={16} />
                </Link>
              </div>

              <div className="mt-5 flex w-fit flex-wrap items-center gap-4 rounded-lg border border-white/20 bg-white px-4 py-2.5 text-gray-900 shadow-xl sm:gap-6">
                <a
                  href={companyInfo.social.indiamart}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 transition-opacity hover:opacity-70"
                >
                  <div className="flex text-amber-400">
                    {[1, 2, 3, 4].map((s) => (
                      <Star key={s} size={16} className="fill-current" />
                    ))}
                    <Star size={16} className="text-gray-300" />
                  </div>
                  <span className="text-sm font-bold">
                    4.0 on Social Media Experience
                  </span>
                </a>
                <div className="flex items-center gap-1 text-sm font-bold">
                  <Factory size={14} /> Since 2022
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <TrendingCarousel images={projectImages} />

      {/* ==================== ABOUT SECTION ==================== */}
      <section className="bg-white py-14 sm:py-20" id="about">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-1 w-12 bg-accent" />
              <span className="text-sm font-bold uppercase tracking-[0.16em] text-primary">About Company</span>
            </div>
            <h2 className="mt-5 text-3xl font-extrabold leading-tight text-primary sm:text-4xl">
              Style, Comfort and <span className="text-accent">Confidence</span>
            </h2>
            <div className="mt-6 space-y-4 text-sm leading-7 text-gray-600 sm:text-base">
              <p><strong><span className="text-gray-900">Brand</span> <span className="text-accent">Hub</span></strong> was established with a simple vision - to bring quality, comfort and style to every customer.</p>
              <p>We are a trusted destination for men&apos;s clothing, offering stylish shirts, T-shirts, jeans, trousers, ethnic wear, and fashion essentials from trusted brands at competitive prices.</p>
            </div>
            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {["Wide clothing range", "Latest fashion trends", "Competitive prices", "Reliable support"].map((item) => (
                <div key={item} className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <CheckCircle size={18} className="shrink-0 text-accent" />
                  {item}
                </div>
              ))}
            </div>
            <Link href="/about" className="mt-8 inline-flex items-center gap-2 bg-accent px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-accent-dark">
              Learn More About Us <ArrowRight size={18} />
            </Link>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden">
            <Image src="/images/brand-hub-storefront.png" alt="Brand Hub storefront in Ghazipur" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            <div className="absolute bottom-0 right-0 bg-white/95 px-6 py-4 text-right shadow-lg">
              <span className="block text-2xl font-extrabold text-accent">Better Style</span>
              <span className="text-sm font-bold text-primary">Greater Confidence</span>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== PRODUCT CATEGORIES ==================== */}
      <section className="py-20 sm:py-28 bg-white" id="products">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-0.5 bg-primary" />
              <span className="text-primary font-bold text-sm uppercase tracking-[0.2em]">
                Our Collection
              </span>
            </div>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
              Our Product Range
            </h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              Shirts, T-shirts, jeans, trousers, ethnic wear, and men&apos;s accessories
              for casual, formal, and everyday style.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => (
              <div
                key={cat.slug}
                className={`${categoryStyles.snakeCard} group flex flex-col overflow-hidden rounded-none border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:shadow-2xl`}
              >
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <rect
                    className={categoryStyles.snakePath}
                    x="1"
                    y="1"
                    width="98"
                    height="98"
                    rx="4"
                    fill="none"
                    stroke="#111827"
                    strokeWidth="0.5"
                    strokeDasharray="36 349"
                  />
                </svg>
                <Link
                  href={`/products/${cat.slug}`}
                  className="relative block h-60 overflow-hidden bg-gray-50"
                >
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover scale-125"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-6 left-6 right-6">
                    <h3 className="text-white text-xl font-bold">{cat.name}</h3>
                    <span className="text-white/80 text-sm font-medium">
                      {cat.productCount} Available Products
                    </span>
                  </div>
                </Link>

                <div className="p-6 flex flex-col flex-1">
                  <p className="text-gray-600 text-sm leading-relaxed mb-6 line-clamp-2">
                    {cat.description}
                  </p>

                  <div className="mt-auto flex items-center gap-3">
                    <Link
                      href={`/products/${cat.slug}`}
                      className="flex-1 inline-flex items-center justify-center gap-2 bg-gray-900 hover:bg-black text-white px-4 py-3 rounded-xl text-xs font-bold transition-all"
                    >
                      View <ChevronRight size={14} />
                    </Link>
                    <EnquiryButton
                      productName={cat.name}
                      productDescription={cat.description}
                      className="flex-[1.5] inline-flex items-center justify-center gap-2 border-2 border-gray-200 text-gray-900 hover:border-primary hover:text-primary px-4 py-3 rounded-xl text-xs font-bold transition-all"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-16">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-10 py-4 rounded-2xl font-bold transition-all shadow-lg hover:shadow-xl"
            >
              View All Products <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== NEW ARRIVALS ==================== */}
      <section className="py-20 sm:py-28 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-0.5 bg-primary" />
              <span className="text-primary font-bold text-sm uppercase tracking-[0.2em]">
                Latest Additions
              </span>
            </div>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
              New Arrivals
            </h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              Explore our latest additions to the product range, featuring
              innovative designs and enhanced performance.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {newArrivals.map((product) => (
              <div
                key={product.id}
                className="group bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col"
              >
                <Link
                  href={`/products/${product.categorySlug}/${product.id}`}
                  className="relative block h-40 overflow-hidden bg-gray-50 sm:h-56"
                >
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="object-contain"
                  />
                  <div className="absolute top-4 left-4">
                    <span className="bg-accent text-white text-[10px] font-extrabold px-3 py-1 rounded-full tracking-widest uppercase">
                      New
                    </span>
                  </div>
                  <div className="absolute top-4 right-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-700 shadow-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      In Stock
                    </span>
                  </div>
                </Link>

                <div className="p-4 sm:p-5 flex flex-col flex-1">
                  <Link
                    href={`/products/${product.categorySlug}/${product.id}`}
                    className="font-bold text-gray-900 text-sm mb-4 line-clamp-2 group-hover:text-primary transition-colors"
                  >
                    {product.name}
                  </Link>

                  <div className="mt-auto grid grid-cols-1 gap-2">
                    <Link
                      href={`/products/${product.categorySlug}/${product.id}`}
                      className="inline-flex items-center justify-center gap-2 bg-gray-900 hover:bg-black text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all"
                    >
                      View Product
                    </Link>
                    <EnquiryButton
                      productName={product.name}
                      productCategory={product.category}
                      productDescription={product.description}
                      productPrice={product.pricePerMeter}
                      productSpecifications={product.specifications}
                      productApplications={product.applications}
                      label="Ask for Details"
                      className="inline-flex items-center justify-center gap-2 border-2 border-gray-200 text-gray-900 hover:border-primary hover:text-primary px-4 py-2.5 rounded-xl text-xs font-bold transition-all"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== FEATURED PRODUCTS ==================== */}
      <section className="py-20 sm:py-28 bg-white" id="featured">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-0.5 bg-primary" />
              <span className="text-primary font-bold text-sm uppercase tracking-[0.2em]">
                Our Best
              </span>
            </div>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
              Featured Products
            </h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              Explore premium men&apos;s clothing, latest fashion trends, and wardrobe essentials from trusted brands.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {featuredProducts.map((product) => (
              <div
                key={product.id}
                className="group bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col"
              >
                <Link
                  href={`/products/${product.categorySlug}/${product.id}`}
                  className="relative block h-40 overflow-hidden bg-gray-50 sm:h-56"
                >
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="object-contain"
                  />
                  <div className="absolute top-4 left-4">
                    <span className="bg-primary text-white text-[10px] font-extrabold px-3 py-1 rounded-full tracking-widest uppercase">
                      Featured
                    </span>
                  </div>
                  <div className="absolute top-4 right-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-700 shadow-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      In Stock
                    </span>
                  </div>
                </Link>

                <div className="p-4 sm:p-5 flex flex-col flex-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    {product.category}
                  </span>
                  <Link
                    href={`/products/${product.categorySlug}/${product.id}`}
                    className="font-bold text-gray-900 text-sm mb-4 mt-1 line-clamp-2 group-hover:text-primary transition-colors"
                  >
                    {product.name}
                  </Link>

                  <div className="mt-auto grid grid-cols-1 gap-2">
                    <Link
                      href={`/products/${product.categorySlug}/${product.id}`}
                      className="inline-flex items-center justify-center gap-2 bg-gray-900 hover:bg-black text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all"
                    >
                      View Product
                    </Link>
                    <EnquiryButton
                      productName={product.name}
                      productCategory={product.category}
                      productDescription={product.description}
                      productPrice={product.pricePerMeter}
                      productSpecifications={product.specifications}
                      productApplications={product.applications}
                      label="Ask for Details"
                      className="inline-flex items-center justify-center gap-2 border-2 border-gray-200 text-gray-900 hover:border-primary hover:text-primary px-4 py-2.5 rounded-xl text-xs font-bold transition-all"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-16">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-10 py-4 rounded-2xl font-bold transition-all shadow-lg hover:shadow-xl"
            >
              Explore All Products <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== WHY CHOOSE US ==================== */}
      <section className="py-20 sm:py-28 bg-gray-50" id="why-choose-us">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-0.5 bg-primary" />
              <span className="text-primary font-bold text-sm uppercase tracking-[0.2em]">
                Our Advantage
              </span>
            </div>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
              Why Choose Us?
            </h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              Genuine products, trusted brands, helpful styling guidance, and reliable service for every customer.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 lg:gap-5">
            {companyInfo.whyChooseUs.map((item) => (
              <div
                key={item.title}
                className="bg-white p-6 lg:p-5 rounded-3xl shadow-sm hover:shadow-2xl transition-all duration-300 border border-gray-100 text-center group"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-primary/5 rounded-2xl flex items-center justify-center mx-auto mb-6 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                  {iconMap[item.icon] ? (
                    React.cloneElement(
                      iconMap[
                        item.icon as keyof typeof iconMap
                      ] as React.ReactElement<Record<string, unknown>>,
                      { size: 32 },
                    )
                  ) : (
                    <Shield size={32} />
                  )}
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  {item.title}
                </h3>
                <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== STATS SECTION ==================== */}
      <section className="py-12 sm:py-16 bg-linear-to-r from-primary-dark via-primary to-primary-light relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-1/4 w-40 h-40 bg-white rounded-full" />
          <div className="absolute bottom-0 right-1/4 w-60 h-60 bg-white rounded-full" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {companyInfo.statsItems.map((stat) => (
              <div key={stat.label} className="text-center text-white">
                <div className="text-4xl lg:text-5xl font-bold mb-2 text-accent">
                  {stat.value}
                </div>
                <div className="text-blue-200 text-sm lg:text-base">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== WORK PROCESS ==================== */}
      <section className="py-20 sm:py-28 bg-white" id="process">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-0.5 bg-primary" />
              <span className="text-primary font-bold text-sm uppercase tracking-[0.2em]">
                Our Methodology
              </span>
            </div>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
              Our Work Process
            </h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              From understanding your needs to ongoing support, we follow a clear,
              helpful process to make every purchase simple and reliable.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {[
              {
                step: "01",
                title: "Understand Your Requirement",
                desc: "Tell us the style, size, occasion, and quantity you need.",
                icon: <Phone size={32} />,
              },
              {
                step: "02",
                title: "Product Selection",
                desc: "Our team helps you choose the right clothing, fit, color, and style according to your requirements and budget.",
                icon: <Wrench size={32} />,
              },
              {
                step: "03",
                title: "Get the Best Quote",
                desc: "We provide clear product details and competitive pricing with no unnecessary complications.",
                icon: <Tag size={32} />,
              },
              {
                step: "04",
                title: "Delivery & Support",
                desc: "We coordinate the delivery of your products and provide reliable customer support throughout the process.",
                icon: <Truck size={32} />,
              },
              {
                step: "05",
                title: "Customer Satisfaction",
                desc: "Our relationship does not end after delivery. We remain available for assistance and future requirements.",
                icon: <Users size={32} />,
              },
            ].map((item) => (
              <div
                key={item.step}
                className="relative p-8 bg-gray-50 rounded-3xl border border-gray-100 hover:shadow-xl transition-all duration-300 group"
              >
                {/* Step Indicator */}
                <div className="absolute top-6 left-6 text-2xl font-black text-primary/10 group-hover:text-primary/20 transition-colors">
                  {item.step}
                </div>

                <div className="relative z-10">
                  <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mb-6 text-primary shadow-sm group-hover:scale-110 transition-transform duration-300">
                    {item.icon}
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">
                    {item.title}
                  </h3>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

    

      {/* ==================== APPLICATIONS ==================== */}
      <section className="py-20 sm:py-28 bg-white" id="applications">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-0.5 bg-primary" />
              <span className="text-primary font-bold text-sm uppercase tracking-[0.2em]">
                Men&apos;s Wear for Every Occasion
              </span>
            </div>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
              Fields of Application
            </h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              Our wide range of men&apos;s clothing suits casual outings, formal occasions,
              festive celebrations, retail stores, and wholesale buyers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
            {[
              {
                title: "Casual Wear",
                items: [
                  "T-Shirts",
                  "Casual Shirts",
                  "Jeans",
                  "Chinos",
                  "Polo Shirts",
                  "Casual Accessories",
                ],
                color: "border-blue-200",
              },
              {
                title: "Formal Wear",
                items: [
                  "Formal Shirts",
                  "Dress Trousers",
                  "Blazers",
                  "Formal Shoes",
                  "Ties & Belts",
                  "Office Accessories",
                ],
                color: "border-green-200",
              },
              {
                title: "Ethnic Wear",
                items: [
                  "Kurtas",
                  "Kurta Sets",
                  "Nehru Jackets",
                  "Ethnic Bottom Wear",
                  "Festive Accessories",
                ],
                color: "border-orange-200",
              },
              {
                title: "Clothing for Every Occasion",
                items: [
                  "Workwear & Office Wear",
                  "Casual Outings",
                  "Festivals & Celebrations",
                  "Wedding & Party Wear",
                  "Retail & Wholesale Orders",
                  "Everyday Fashion",
                ],
                color: "border-purple-200",
              },
              {
                title: "Everyday Essentials",
                items: [
                  "Innerwear",
                  "Sleepwear",
                  "Socks",
                  "Caps",
                  "Wallets & Belts",
                ],
                color: "border-yellow-200",
              },
            ].map((app) => (
              <div
                key={app.title}
                className={`p-8 bg-white border-t-[6px] ${app.color} rounded-3xl shadow-sm hover:shadow-2xl transition-all duration-300`}
              >
                <h3 className="font-extrabold text-lg text-gray-900 mb-6">
                  {app.title}
                </h3>
                <ul className="space-y-3">
                  {app.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-3 text-sm text-gray-600 font-medium"
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== RATINGS & REVIEWS ==================== */}
      <section className="py-20 sm:py-28 bg-gray-50" id="reviews">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-0.5 bg-primary" />
              <span className="text-primary font-bold text-sm uppercase tracking-[0.2em]">
                 Portal Verified
              </span>
            </div>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
              Ratings & Reviews
            </h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              See verified feedback on products from customers who bought them.
            </p>
          </div>

          <RatingSummary
            reviewCount={reviewData.reviewCount}
            ratingSum={reviewData.ratingSum}
            satisfiedReviewCount={reviewData.satisfiedReviewCount}
          />
          <HomeProductReviews reviews={reviewData.reviews} loadError={reviewData.error} />
        </div>
      </section>

      {/* ==================== TRUSTED CLIENTS ==================== */}
      <section className="py-20 sm:py-28 bg-white" id="clients">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-0.5 bg-primary" />
              <span className="text-primary font-bold text-sm uppercase tracking-[0.2em]">
                Our Brands
              </span>
            </div>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
              Trusted <span className="text-primary">Brands</span>
            </h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              We deal in trusted and well-known brands, offering genuine products
              across men&apos;s clothing, casual wear, formal wear, ethnic wear, and
              fashion accessories.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-8">
            {brands.map((brand) => (
              <div
                key={brand.id}
                className="flex items-center justify-center h-32 bg-white rounded-2xl border border-gray-100 hover:border-primary/20 hover:shadow-xl transition-all duration-300 group"
              >
                <Image
                  src={brand.image}
                  alt={brand.name}
                  width={140}
                  height={60}
                  className="max-h-16 w-auto object-contain"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== BLOG / INSIGHTS ==================== */}
      <section className="py-20 sm:py-28 bg-white" id="blogs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-0.5 bg-primary" />
              <span className="text-primary font-bold text-sm uppercase tracking-[0.2em]">
                Latest News
              </span>
            </div>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
               Insights & Updates
            </h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              Stay informed with the latest clothing updates, styling guides, fashion ideas, and trends in men&apos;s wear.
            </p>
          </div>

          {recentBlogs.length === 0 ? (
            <div className="border border-dashed border-gray-200 bg-gray-50 rounded-3xl px-5 py-16 text-center text-sm text-gray-500">
              No blog posts published yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {recentBlogs.map((post) => {
                const thumbnail =
                  post.coverImage ||
                  parseBlogImages(post.images)[0] ||
                  "/images/projects/WhatsApp Image 2026-04-17 at 12.17.21 PM.jpeg";
                return (
                  <Link
                    key={post.id}
                    href={`/blogs/${post.slug}`}
                    className="group bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col"
                  >
                    <div className="relative h-56 overflow-hidden">
                      <Image
                        src={thumbnail}
                        alt={post.title}
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    </div>

                    <div className="p-6 flex flex-col flex-1">
                      <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3 block">
                        {new Date(
                          post.publishedAt || post.createdAt,
                        ).toLocaleDateString("en-IN", {
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                      <h3 className="font-bold text-gray-900 text-lg mb-3 leading-snug group-hover:text-primary transition-colors">
                        {post.title}
                      </h3>
                      <p className="text-gray-600 text-sm leading-relaxed line-clamp-3 mb-6">
                        {post.excerpt}
                      </p>
                      <div className="mt-auto text-primary text-sm font-bold flex items-center gap-2">
                        Read Article <ArrowRight size={16} />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="text-center mt-16">
            <Link
              href="/blogs"
              className="inline-flex items-center gap-2 bg-gray-900 hover:bg-black text-white px-10 py-4 rounded-2xl font-bold transition-all shadow-lg hover:shadow-xl"
            >
              View All Articles <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== CTA / INQUIRY SECTION ==================== */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src="/images/sendenquiry.png"
            alt=""
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gray-900/80 backdrop-blur-[2px]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="text-white">
              <h2 className="text-4xl lg:text-5xl font-extrabold mb-6 leading-tight">
                Looking for Quality{" "}
                <span className="text-accent">Men&apos;s Clothing?</span>
              </h2>
              <p className="text-blue-100 mb-8 text-lg">
                Looking for quality men&apos;s clothing, stylish outfits, or everyday fashion essentials? <strong><span className="text-gray-900">Brand</span> <span className="text-accent">Hub</span></strong> offers a wide range of men&apos;s wear, featuring the latest styles and quality products at competitive prices. Contact us today for product details, pricing, and assistance in choosing the right outfit.
              </p>
              <div className="space-y-4">
                {[
                  "Wide Range of Men's Clothing & Fashion",
                  "Shirts, T-Shirts, Jeans, Trousers & Ethnic Wear",
                  "Latest Fashion Trends at Competitive Prices",
                  "Quality Products with Reliable Service",
                  "Quick Response to Your Enquiry",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 text-white font-medium"
                  >
                    <div className="p-1 rounded-full bg-accent/20">
                      <CheckCircle size={16} className="text-accent" />
                    </div>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 sm:p-10 rounded-3xl shadow-2xl">
              <h3 className="text-2xl font-bold text-white mb-6">
                Send Your Inquiry
              </h3>
              <InquiryForm compact onDark />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
