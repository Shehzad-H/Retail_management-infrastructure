import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import ProductDetails from './ProductDetails';
import { PRODUCTS_URL, request } from './api';
import { matchesProduct, productCategory } from './catalog';
import Checkout from './Checkout';
import ProductImage from './ProductImage';
import ShoppingAssistant from './ShoppingAssistant';
import './App.css';

const featuredCategories = ['laptop', 'monitor', 'phone', 'headphones'];

function Catalog({ count }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // READ products from our shared backend
  useEffect(() => {
    async function loadProducts() {
      try {
        setProducts(await request(PRODUCTS_URL));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const filteredProducts = products.filter(product => matchesProduct(product, search));
  const featuredProducts = search.trim() ? [] : featuredCategories
    .map(category => filteredProducts.find(product => product.quantity > 0 && productCategory(product)?.id === category))
    .filter(Boolean);
  const catalogProducts = [
    ...featuredProducts,
    ...filteredProducts.filter(product => !featuredProducts.includes(product)),
  ];

  return (
    <div className="store">

      <header className="navbar">
        <div className="logo">store.</div>
        <Link className="catalog-cart-link" to="/cart">Cart ({count})</Link>
      </header>

      <main className="store-container">

        <section className="hero">
          <span className="eyebrow">
            INDEPENDENT PORTFOLIO DEMO
          </span>

          <h1>Shop products</h1>

          <p>Browse the sample catalog and try a simulated checkout. No real purchases or charges.</p>

          <input
            className="search-input"
            type="search"
            placeholder="Search by product name or SKU..."
            aria-label="Search products"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </section>

        <section className="catalog">

          <div className="catalog-header">
            <h2>Products</h2>
            <span>{filteredProducts.length} results</span>
          </div>

          {loading && (
            <p className="message">Loading products...</p>
          )}

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          {!loading && !error &&
            filteredProducts.length === 0 && (
              <p className="message">
                {products.length === 0
                  ? 'No products are currently available.'
                  : 'No matching products found.'}
              </p>
            )
          }

          <div className="product-grid">

            {catalogProducts.map(product => (
              <Link
                to={`/products/${product.sku}`}
                className="product-card"
                key={product.id}
              >
                <ProductImage product={product} className="product-image" />

                <div className="product-info">
                  <span className="product-id">
                    SKU: {product.sku}
                  </span>

                  <h3>{product.name}</h3>
                  <p>{product.quantity > 0 ? "In stock" : "Out of stock"}</p>

                  <p className="price">
                    ${Number(product.price).toFixed(2)}
                  </p>
                </div>
              </Link>
            ))}

          </div>
        </section>

      </main>
      <ShoppingAssistant products={products} loading={loading} error={error} />
    </div>
  );
}

// Application routing
function App() {
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem('store.cart')) || {}; }
    catch { return {}; }
  });
  useEffect(() => {
    localStorage.setItem('store.cart', JSON.stringify(cart));
  }, [cart]);

  function addProduct(product) {
    setCart(current => ({
      ...current,
      [product.sku]: Math.min(product.quantity, 999, (current[product.sku] || 0) + 1),
    }));
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Catalog count={Object.values(cart).reduce((sum, quantity) => sum + quantity, 0)} />} />

        <Route
          path="/products/:sku"
          element={<ProductDetails cart={cart} addProduct={addProduct} />}
        />
        <Route path="/cart" element={<Checkout cart={cart} setCart={setCart} />} />
      </Routes>
      <footer className="portfolio-notice">
        <p><strong>Independent portfolio demo.</strong> Product listings, prices, and checkout are simulated.</p>
        <p>Product illustrations represent categories and may differ from individual listings.</p>
      </footer>
    </BrowserRouter>
  );
}

export default App;
