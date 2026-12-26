import { ArrowUpRight, Droplets, Leaf, ShieldCheck } from 'lucide-react';
import { LiquidHero } from './components/LiquidHero';
import { FINAL_REVEAL, PRODUCTS } from './data/products';

const FEATURE_ICONS = [Droplets, ShieldCheck, Leaf];

export function App() {
  return (
    <div className="min-h-screen w-full bg-[#FAF6F0] text-[#2D2620]">
      <main>
        <LiquidHero />

        {/* Clean editorial collection section after sticky hero releases */}
        <section
          id="collection"
          className="relative z-10 border-t border-[#E6DDD0] bg-[#FAF6F0] px-5 py-16 md:px-[5vw] md:py-28"
        >
          <div className="mx-auto max-w-[1320px]">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="font-script text-2xl font-bold text-[#9C7A54]">
                  Three Essentials
                </p>
                <h2 className="font-display mt-1 text-4xl uppercase leading-[0.95] text-[#2D2620] md:text-6xl">
                  The Daily Lineup
                </h2>
              </div>
              <p className="max-w-md font-body text-sm leading-relaxed text-[#62564A] md:text-[15px]">
                Thoughtfully formulated in small batches using proven dermatological
                actives and cold-pressed botanical oils.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:mt-16 md:grid-cols-3 md:gap-8">
              {PRODUCTS.map((product, idx) => {
                const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
                return (
                  <article
                    key={product.id}
                    className="group flex flex-col justify-between border border-[#E2D8C8] p-6 transition-colors duration-200 hover:border-[#2D2620]/40 md:p-8"
                    style={{ backgroundColor: product.bgColor }}
                  >
                    <div className="flex items-start justify-between">
                      <span
                        className="font-body text-xs font-bold uppercase tracking-[0.14em]"
                        style={{ color: product.textColor }}
                      >
                        {product.indexLabel} · {product.volume}
                      </span>
                      <Icon
                        className="h-5 w-5"
                        style={{ color: product.textColor }}
                      />
                    </div>

                    <div className="my-6 flex h-56 items-center justify-center sm:h-64 md:my-8 md:h-72">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:-translate-y-1.5"
                      />
                    </div>

                    <div>
                      <h3
                        className="font-display text-2xl uppercase leading-tight md:text-[1.75rem]"
                        style={{ color: product.textColor }}
                      >
                        {product.name}
                      </h3>
                      <p
                        className="mt-1 font-body text-sm opacity-80"
                        style={{ color: product.textColor }}
                      >
                        {product.subtitle}
                      </p>
                      <div className="mt-5 flex items-center justify-between border-t border-black/10 pt-4">
                        <span
                          className="font-script text-xl font-bold"
                          style={{ color: product.textColor }}
                        >
                          {product.annotation}
                        </span>
                        <a
                          href="#top"
                          className="inline-flex items-center gap-1 rounded-full px-4 py-2 font-body text-xs font-semibold text-white transition-opacity hover:opacity-85"
                          style={{ backgroundColor: product.textColor }}
                        >
                          View <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Minimal brand story & footer anchor */}
        <footer
          id="story"
          className="border-t border-[#E6DDD0] bg-[#F5EFE6] px-[5vw] py-14"
        >
          <div
            id="stockists"
            className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-6 md:flex-row md:items-center"
          >
            <div>
              <p
                className="font-display text-2xl uppercase"
                style={{ color: FINAL_REVEAL.textColor }}
              >
                Dr Monalis
              </p>
              <p className="mt-1 font-body text-sm text-[#6A5D50]">
                Botanical skincare & scalp therapy crafted with calm restraint.
              </p>
            </div>
            <p className="font-body text-xs font-medium text-[#7C6F62]">
              © {new Date().getFullYear()} Dr Monalis. All rights reserved.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default App;
