import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import "./App.css";

export default function ProductDetails() {
  const { sku } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setProduct(null);
    setError(null);

    fetch(`http://localhost:8080/products/sku/${sku}`)
      .then(response => {
        if (!response.ok) {
          throw new Error("Product not found");
        }
        return response.json();
      })
      .then(data => setProduct(data))
      .catch(error => setError(error.message));
  }, [sku]);

  return (
    <div className="store">

      <header className="navbar">
        <Link to="/" className="logo">store.</Link>
        <span className="nav-text">Product details</span>
      </header>

      <main className="details-container">

        <Link to="/" className="back-link">
          ← Back to products
        </Link>

        {error && <p className="error-message">{error}</p>}

        {!product && !error && (
          <p className="message">Loading product...</p>
        )}

        {product && (
          <section className="details-grid">

            <div className="details-image">
              <span>Image coming soon</span>
            </div>

            <div className="details-info">

              <span className="details-label">
                PRODUCT COLLECTION
              </span>

              <h1>{product.name}</h1>

              <p className="details-sku">
                SKU: {product.sku}
              </p>

              <h2 className="details-price">
                ${Number(product.price).toFixed(2)}
              </h2>

              <hr className="details-divider" />

              <p className="details-description">
                Explore our collection and discover
                your next favorite product.
              </p>

              <div className="details-notice">
                Online purchasing coming soon.
              </div>

            </div>

          </section>
        )}

      </main>

      <footer>Store · Product Catalog</footer>

    </div>
  );
}