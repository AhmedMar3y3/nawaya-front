import React, { useEffect, useState } from 'react';
import { useUser } from '../context/UserContext';
import EmptyState from '../components/EmptyState';
import ProductCard from '../components/ProductCard';
import { ShoppingCartIcon, TrashIcon, CollectionIcon } from '../components/icons';
import { followRoute } from '../components/Header';
import BackToHomeLink from '../components/BackToHomeLink';

export default function BoutiqueStorefront({ view, onRoute, onCheckout, onRequestLogin }: {
  view: 'products' | 'cart';
  onRoute: (path: string) => void;
  onCheckout: () => void;
  onRequestLogin: () => void;
}) {
  const { products, cart, addToCart, updateCartItem, removeFromCart, currentUser, fetchProducts } = useUser();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setStatus('loading');
    void fetchProducts().then(success => { if (active) setStatus(success ? 'ready' : 'error'); });
    return () => { active = false; };
  }, [fetchProducts, attempt]);

  const catalogue = products.filter(product => !product.isDeleted);
  const items = cart?.items || [];
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + (item.price || item.product.price || 0) * item.quantity, 0);
  const money = (value: number) => <><bdi>{value.toFixed(2)}</bdi> درهم</>;

  return <section className="nawaya-editorial-page nawaya-store">
    <header className="nawaya-page-masthead nawaya-store-masthead">
      <div>
        <div>
        <h1>{view === 'cart' ? 'سلة المشتريات' : 'بوتيك دكتور هوب'}</h1>
        {view === 'products' && <p>منتجات دكتور هوب في مكان واحد.</p>}
        <nav className="nawaya-store-nav" aria-label="البوتيك">
          <a href="/boutique" aria-current={view === 'products' ? 'page' : undefined} onClick={event => followRoute(event, onRoute)}>
            <CollectionIcon className="h-5 w-5" /> المنتجات
          </a>
          <a href="/boutique/cart" aria-current={view === 'cart' ? 'page' : undefined} onClick={event => followRoute(event, onRoute)}>
            <ShoppingCartIcon className="h-5 w-5" /> السلة <bdi>{quantity}</bdi>
          </a>
        </nav>
        </div>
        <div className="nawaya-store-masthead-actions">
          <BackToHomeLink onRoute={onRoute} />
          <span className="nawaya-store-emblem" aria-hidden="true">{view === 'cart' ? <ShoppingCartIcon /> : <CollectionIcon />}</span>
        </div>
      </div>
    </header>
    <div className="nawaya-page-content">
      {view === 'products' && (catalogue.length ? <div className="nawaya-store-grid">
        {catalogue.map(product => <ProductCard key={product.id} product={product}
          isInCart={items.some(item => Number(item.product.id) === Number(product.id))}
          onAddToCart={async () => {
            if (!currentUser) { onRequestLogin(); return false; }
            return addToCart(product.id);
          }} />)}
      </div> : status === 'loading' ? <p role="status" className="nawaya-store-loading">جارٍ تحميل المنتجات…</p> : status === 'error' ?
        <EmptyState kind="error" title="تعذّر تحميل المنتجات" action={{ label: 'إعادة المحاولة', onClick: () => setAttempt(value => value + 1) }} /> :
        <div className="nawaya-store-empty"><EmptyState kind="cart" title="لا توجد منتجات متاحة حاليًا" description="ستظهر المنتجات هنا عند إضافتها إلى البوتيك." /></div>)}
      {view === 'cart' && (items.length ? <div className="nawaya-cart-layout">
        <div className="nawaya-cart-items">
          {items.map(item => <article className="nawaya-cart-item" key={item.id}>
            <img src={item.product.imageUrl || item.product.image} alt="" loading="lazy" />
            <div><h2>{item.product.name || item.product.title}</h2><p>{money((item.price || item.product.price || 0) * item.quantity)}</p></div>
            <div className="nawaya-cart-controls">
              <button type="button" aria-label="زيادة الكمية" title="زيادة الكمية" onClick={() => updateCartItem(item.id, item.quantity + 1)}>+</button>
              <bdi>{item.quantity}</bdi>
              <button type="button" aria-label="تقليل الكمية" title="تقليل الكمية" disabled={item.quantity <= 1} onClick={() => updateCartItem(item.id, item.quantity - 1)}>−</button>
              <button type="button" aria-label="إزالة المنتج" title="إزالة المنتج" onClick={() => removeFromCart(item.id)}><TrashIcon className="h-5 w-5" /></button>
            </div>
          </article>)}
        </div>
        <aside className="nawaya-order-summary">
          <h2>ملخص الطلب</h2>
          <dl>
            <div><dt>المجموع الفرعي</dt><dd>{money(subtotal)}</dd></div>
            <div><dt>ضريبة القيمة المضافة (٥٪)</dt><dd>{money(subtotal * .05)}</dd></div>
            <div><dt>الإجمالي</dt><dd>{money(subtotal * 1.05)}</dd></div>
          </dl>
          <button className="bg-theme-gradient-btn w-full rounded-xl px-5 py-3 font-bold text-white" onClick={onCheckout}>متابعة الدفع</button>
        </aside>
      </div> : <EmptyState kind="cart" title="سلة مشترياتك فارغة" description="المنتجات التي تضيفينها إلى السلة ستظهر هنا."
        action={{ label: 'تصفحي البوتيك', onClick: () => onRoute('/boutique') }} />)}
    </div>
  </section>;
}
