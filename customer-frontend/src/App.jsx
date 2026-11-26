import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import ProductDetails from './ProductDetails';
import './App.css';

const API = 'http://localhost:8080/products';

function Catalog() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // READ products from our shared backend
  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch(API);

        if (!response.ok) {
          throw new Error('Unable to retrieve products');
        }

        const data = await response.json();
        setProducts(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  // TOKEN-BASED SEARCH
  const searchTokens = search
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const filteredProducts = products.filter(product => {
    const searchableText = [
      product.name,
      product.sku
    ]
      .join(' ')
      .toLowerCase();

    return searchTokens.every(token =>
      searchableText.includes(token)
    );
  });

  return (
    <div className="store">

      <header className="navbar">
        <div className="logo">store.</div>
        <span className="nav-text">Explore products</span>
      </header>

      <main className="store-container">

        <section className="hero">
          <span className="eyebrow">
            DISCOVER OUR COLLECTION
          </span>

          <h1>Find your next favorite.</h1>

          <p>Explore our latest products and prices.</p>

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
            <h2>Explore products</h2>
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

            {filteredProducts.map(product => (
              <Link
                to={`/products/${product.sku}`}
                className="product-card"
                key={product.id}
              >
                <div className="product-image">
                  {product.name.charAt(0).toUpperCase()}
                </div>

                <div className="product-info">
                  <span className="product-id">
                    SKU: {product.sku}
                  </span>

                  <h3>{product.name}</h3>

                  <p className="price">
                    ${Number(product.price).toFixed(2)}
                  </p>
                </div>
              </Link>
            ))}

          </div>
        </section>

        <footer>
          Store · Product Catalog
        </footer>

      </main>
    </div>
  );
}

// Application routing
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Catalog />} />

        <Route
          path="/products/:sku"
          element={<ProductDetails />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;