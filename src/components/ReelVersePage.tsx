"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

type Reel = {
  id: string;
  title: string;
  url: string;
  platform: "Instagram" | "YouTube Shorts";
  category: string;
  coverImage: string;
  isFeatured: boolean;
};

type ProductCategory = {
  id: string;
  name: string;
  slug: string;
};

function getInstagramEmbedUrl(url: string, autoplay = false) {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(/\/(?:reel|p)\/([^/]+)/);
    if (!match) return "";
    return `https://www.instagram.com/reel/${match[1]}/embed${autoplay ? "?autoplay=1" : ""}`;
  } catch {
    return "";
  }
}

function getYouTubeEmbedUrl(url: string, muted = false) {
  try {
    const parsed = new URL(url);
    let videoId = "";
    if (parsed.hostname.includes("youtu.be")) videoId = parsed.pathname.slice(1);
    if (parsed.hostname.includes("youtube.com")) {
      videoId = parsed.searchParams.get("v") || parsed.pathname.split("/").filter(Boolean).pop() || "";
    }
    if (!videoId) return "";
    const params = new URLSearchParams({
      autoplay: "1",
      mute: muted ? "1" : "0",
      controls: muted ? "0" : "1",
      playsinline: "1",
      rel: "0",
      ...(muted ? { loop: "1", playlist: videoId } : {}),
    });
    return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
  } catch {
    return "";
  }
}

export default function ReelVersePage() {
  const [activeFilter, setActiveFilter] = useState("All Videos");
  const [reels, setReels] = useState<Reel[]>([]);
  const [activeReel, setActiveReel] = useState<Reel | null>(null);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<ProductCategory[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/reels"),
      fetch("/api/categories"),
    ])
      .then(async ([reelsResponse, categoriesResponse]) => {
        const reelsData: Reel[] = await reelsResponse.json().catch(() => []);
        const categoriesData: ProductCategory[] = await categoriesResponse.json().catch(() => []);
        setReels(reelsResponse.ok && Array.isArray(reelsData) ? reelsData : []);
        setCategories(categoriesResponse.ok && Array.isArray(categoriesData) ? categoriesData : []);
      })
      .catch(() => {
        setReels([]);
        setCategories([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const filters = ["All Videos", "Instagram", "YouTube Shorts", ...categories.map((category) => category.name)];

  const visibleReels =
    activeFilter === "All Videos"
      ? reels
      : reels.filter((reel) => reel.category === activeFilter || reel.platform === activeFilter);

  return (
    <main className="overflow-hidden bg-white">
      <section className="page-hero-background relative min-h-44 overflow-hidden sm:min-h-52">
        <div className="relative mx-auto flex min-h-44 max-w-7xl items-center px-6 py-6 sm:min-h-52 sm:py-8">
          <div>
            <p className="mb-3 text-xs font-semibold text-white/80">
              Home <span className="mx-2 text-accent">›</span> ReelVerse
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              <span className="text-accent">Reel</span>Verse
            </h1>
            <p className="mt-3 max-w-lg text-sm font-medium leading-relaxed text-white/90">
              Explore Our Latest Videos &amp; Products
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-14 sm:py-16">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Brand Hub Videos
          </p>
          <h2 className="mt-3 text-3xl font-extrabold text-primary sm:text-4xl">
            Reels <span className="text-accent">Showcase</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-600">
            Discover men&apos;s clothing collections, styling ideas and the latest fashion from Brand Hub.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                activeFilter === filter
                  ? "bg-primary text-white"
                  : "border border-gray-200 bg-white text-gray-600 hover:border-accent hover:text-accent"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => <div key={item} className="h-96 animate-pulse bg-gray-100" />)}
          </div>
        ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleReels.map((reel) => (
            <article
              key={reel.title}
              className="group overflow-hidden border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative h-72 overflow-hidden bg-gray-100">
                {reel.platform === "YouTube Shorts" &&
                getYouTubeEmbedUrl(reel.url, true) ? (
                  <iframe
                    src={getYouTubeEmbedUrl(reel.url, true)}
                    title={`${reel.title} muted preview`}
                    className="pointer-events-none h-full w-full border-0"
                    allow="autoplay; encrypted-media; picture-in-picture"
                  />
                ) : reel.platform === "Instagram" &&
                  getInstagramEmbedUrl(reel.url) ? (
                  <iframe
                    src={getInstagramEmbedUrl(reel.url)}
                    title={`${reel.title} muted preview`}
                    className="pointer-events-none h-full w-full border-0"
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                  />
                ) : (
                  <Image
                    src={reel.coverImage || "/images/2.jpg"}
                    alt={reel.title}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                )}
                <button
                  type="button"
                  aria-label={`Preview ${reel.title}`}
                  onClick={() => setActiveReel(reel)}
                  className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-primary shadow-xl transition hover:bg-accent hover:text-white"
                >
                  <Play size={22} fill="currentColor" />
                </button>
              </div>
              <div className="flex items-center justify-between px-5 py-4">
                <h3 className="font-bold text-primary">{reel.title}</h3>
                <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-accent">
                  {reel.platform}
                </span>
              </div>
            </article>
          ))}
        </div>
        )}

        {!loading && visibleReels.length === 0 && (
          <p className="mt-10 text-center text-sm text-gray-500">
            No videos available in this category yet.
          </p>
        )}
      </section>

      {activeReel && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 p-4"
          onClick={() => setActiveReel(null)}
        >
          <div
            className="relative h-[70vh] w-full max-w-md overflow-hidden bg-black shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveReel(null)}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-900 shadow"
              aria-label="Close video"
            >
              ×
            </button>
            {activeReel.platform === "Instagram" ? (
              <iframe
                src={getInstagramEmbedUrl(activeReel.url, true)}
                title={activeReel.title}
                className="h-full w-full border-0"
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <iframe
                key={activeReel.id}
                src={getYouTubeEmbedUrl(activeReel.url, false)}
                title={activeReel.title}
                className="h-full w-full border-0"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>
        </div>
      )}
    </main>
  );
}
