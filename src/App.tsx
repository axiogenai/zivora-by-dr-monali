import { useEffect, useState } from 'react';
import {
  Droplets,
  Leaf,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { LiquidHero } from './components/LiquidHero';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { AdminDashboard } from './components/AdminDashboard';
import { FINAL_REVEAL, PRODUCTS, ProductSlide } from './data/products';
import { formatInr } from './lib/razorpay';

const FEATURE_ICONS = [Droplets, ShieldCheck, Leaf];

function isAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/admin' ||
    window.location.pathname === '/admin/' ||
    window.location.hash === '#admin'
  );
}

export function App() {
  const [showAdmin, setShowAdmin] = useState<boolean>(isAdminRoute);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    const syncRoute = () => setShowAdmin(isAdminRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const openAdmin = () => {
    window.history.pushState({}, '', '/admin');
    setShowAdmin(true);
    window.scrollTo(0, 0);
  };

  const backToStore = () => {
    window.history.pushState({}, '', '/');
    setShowAdmin(false);
    window.scrollTo(0, 0);
  };

  if (showAdmin) {
    return <AdminDashboard onBackToStore={backToStore} />;
  }

  const addToCart = (product: ProductSlide, openDrawer = true) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    if (openDrawer) setIsDrawerOpen(true);
  };

  const updateQty = (productId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => setCartItems([]);

  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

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
                actives and cold-pressed botanical oils. Secure checkout powered by
                Razorpay.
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
                      <div className="flex items-baseline justify-between gap-2">
                        <h3
                          className="font-display text-2xl uppercase leading-tight md:text-[1.7rem]"
                          style={{ color: product.textColor }}
                        >
                          {product.name}
                        </h3>
                        <span
                          className="shrink-0 font-body text-base font-bold tabular-nums"
                          style={{ color: product.textColor }}
                        >
                          {formatInr(product.pricePaise)}
                        </span>
                      </div>
                      <p
                        className="mt-1 font-body text-sm opacity-80"
                        style={{ color: product.textColor }}
                      >
                        {product.subtitle}
                      </p>
                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/10 pt-4">
                        <span
                          className="font-script text-xl font-bold"
                          style={{ color: product.textColor }}
                        >
                          {product.annotation}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(product, true)}
                          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-body text-xs font-semibold text-white transition-opacity hover:opacity-85"
                          style={{ backgroundColor: product.textColor }}
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          Buy Now
                        </button>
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
          className="border-t border-[#E6DDD0] bg-[#F5EFE6] px-5 py-14 md:px-[5vw]"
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
            <div className="flex items-center gap-4 font-body text-xs font-medium text-[#7C6F62]">
              <button
                type="button"
                onClick={openAdmin}
                className="underline decoration-[#C8BCA9] underline-offset-4 transition-colors hover:text-[#2D2620]"
              >
                Admin Orders
              </button>
              <span>© {new Date().getFullYear()} Dr Monalis. All rights reserved.</span>
            </div>
          </div>
        </footer>
      </main>

      {/* Floating Bag button when cart has items */}
      {totalCount > 0 && !isDrawerOpen && (
        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          aria-label={`Open bag with ${totalCount} items`}
          className="fixed bottom-20 right-5 z-[60] inline-flex items-center gap-2 rounded-full border border-[#FAF6F0]/20 bg-[#2D2620] px-4 py-2.5 font-body text-xs font-semibold text-[#FAF6F0] transition-transform hover:-translate-y-0.5 md:bottom-8 md:right-8 md:px-5 md:py-3 md:text-sm"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>Bag ({totalCount})</span>
        </button>
      )}

      <CartDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        items={cartItems}
        onUpdateQty={updateQty}
        onRemove={removeFromCart}
        onClearCart={clearCart}
      />
    </div>
  );
}

export default App;
