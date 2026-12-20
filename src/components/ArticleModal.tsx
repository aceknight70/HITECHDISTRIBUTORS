import React, { useEffect } from "react";
import { X, ArrowRight, BookOpen } from "lucide-react";
import { EditorialArticle } from "../data/articles";
import { Product } from "../data/catalog";
import { AdSenseSlot } from "./AdSenseSlot";

interface ArticleModalProps {
  article: EditorialArticle | null;
  relatedArticles: EditorialArticle[];
  recommendedProducts: Product[];
  onClose: () => void;
  onSelectArticle: (article: EditorialArticle) => void;
  onSelectProduct: (product: Product) => void;
  onExploreCategory: (categoryId: string) => void;
}

export const ArticleModal: React.FC<ArticleModalProps> = ({
  article,
  relatedArticles,
  recommendedProducts,
  onClose,
  onSelectArticle,
  onSelectProduct,
  onExploreCategory,
}) => {
  useEffect(() => {
    if (!article) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [article, onClose]);

  if (!article) return null;

  return (
    <div
      className="fixed inset-0 z-[2400] flex items-center justify-center p-3 sm:p-6 bg-[#071B3A]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="article-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white text-[#101828] w-full max-w-4xl max-h-[92vh] rounded-xl border border-[#CBD2DC] shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky top header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-8 py-4 border-b border-[#E2E6EC] bg-white shrink-0">
          <div className="flex items-center gap-2 text-xs font-medium text-[#4B5563] min-w-0">
            <BookOpen className="w-4 h-4 text-[#D71920] shrink-0" />
            <span className="truncate uppercase tracking-[0.1em] text-[#071B3A] font-semibold">
              {article.category}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close article"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#374151] hover:bg-[#F4F6F9] hover:text-[#071B3A] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <article className="flex-1 overflow-y-auto px-5 sm:px-10 py-8">
          <div className="max-w-2xl mx-auto">
            <header className="space-y-4">
              <p className="text-xs font-medium text-[#4B5563] tracking-wide">
                {article.category} · {article.author} · {article.publishedDate} · {article.readTime}
              </p>
              <h1
                id="article-modal-title"
                className="text-2xl sm:text-4xl font-bold text-[#071B3A] leading-[1.15] tracking-tight"
                style={{ fontFamily: "var(--ht-font-display)" }}
              >
                {article.title}
              </h1>
              <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed">
                {article.summary}
              </p>
              <p className="text-xs text-[#6B7280]">{article.authorRole}</p>
            </header>

            {article.image && (
              <div className="mt-7 rounded-xl overflow-hidden bg-[#F4F6F9] aspect-[16/9] border border-[#E2E6EC]">
                <img
                  src={article.image}
                  alt={article.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Table of contents */}
            {article.sections.length > 1 && (
              <nav
                aria-label="Article contents"
                className="mt-8 p-5 rounded-lg bg-[#F4F6F9] border border-[#E2E6EC]"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#071B3A] mb-3">
                  In this guide
                </p>
                <ul className="space-y-2 text-sm">
                  {article.sections.map((sec) => (
                    <li key={sec.id}>
                      <a
                        href={`#sec-${sec.id}`}
                        className="text-[#374151] hover:text-[#D71920] transition-colors"
                      >
                        {sec.heading}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {/* Prose Sections */}
            <div className="mt-8 space-y-8">
              {article.sections.map((sec, idx) => (
                <React.Fragment key={sec.id}>
                  <section id={`sec-${sec.id}`} className="space-y-3.5 scroll-mt-6">
                    <h2
                      className="text-xl sm:text-2xl font-bold text-[#071B3A] tracking-tight"
                      style={{ fontFamily: "var(--ht-font-display)" }}
                    >
                      {sec.heading}
                    </h2>
                    {sec.paragraphs.map((para, pIdx) => (
                      <p key={pIdx} className="text-[16px] leading-[1.72] text-[#374151]">
                        {para}
                      </p>
                    ))}
                    {sec.bullets && sec.bullets.length > 0 && (
                      <ul className="list-disc pl-5 space-y-2 text-[15px] leading-relaxed text-[#374151]">
                        {sec.bullets.map((b, bIdx) => (
                          <li key={bIdx}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </section>
                  {idx === 0 && (
                    <AdSenseSlot placement="article-in-content" className="my-6" />
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Catalogue CTA */}
            <div className="mt-10 p-6 rounded-xl bg-[#F4F6F9] border border-[#E2E6EC]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#D71920]">
                    Explore Matching Equipment
                  </p>
                  <p className="text-base font-bold text-[#071B3A] mt-1">
                    Browse current {article.relatedCatalogueCategory} listings
                  </p>
                  <p className="text-xs text-[#4B5563] mt-1">
                    Confirm availability and final pricing directly with HiTech via WhatsApp.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onExploreCategory(article.relatedCatalogueCategory);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#071B3A] text-white text-sm font-semibold hover:bg-[#0D2A58] transition-colors cursor-pointer shrink-0"
                >
                  <span>Open Category</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {recommendedProducts.length > 0 && (
                <div className="mt-5 pt-5 border-t border-[#E2E6EC] grid sm:grid-cols-2 gap-3">
                  {recommendedProducts.slice(0, 2).map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectProduct(prod);
                      }}
                      className="text-left p-3.5 rounded-lg bg-white border border-[#E2E6EC] hover:border-[#071B3A] transition-colors cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-[#071B3A] line-clamp-1">{prod.n}</p>
                      <p className="text-xs text-[#4B5563] line-clamp-1 mt-0.5">{prod.sp}</p>
                      <p className="text-xs font-semibold text-[#D71920] mt-2 tabular-nums">
                        {prod.price && prod.price.toUpperCase() !== "CALL"
                          ? prod.price
                          : "Ask for price"}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Related Articles */}
            {relatedArticles.length > 0 && (
              <div className="mt-10 pt-8 border-t border-[#E2E6EC]">
                <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#071B3A] mb-4">
                  Related Guides
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {relatedArticles.slice(0, 2).map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectArticle(rel)}
                      className="text-left p-4 rounded-lg border border-[#E2E6EC] hover:border-[#071B3A] transition-colors cursor-pointer"
                    >
                      <p className="text-xs text-[#4B5563]">
                        {rel.category} · {rel.readTime}
                      </p>
                      <p className="text-sm font-bold text-[#071B3A] mt-1 leading-snug">
                        {rel.title}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
};

export default ArticleModal;
