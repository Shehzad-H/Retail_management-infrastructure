import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { PRODUCTS_URL, request } from "./api";
import ProductImage from "./ProductImage";
import "./App.css";

export default function ProductDetails({ cart, addProduct }) {
  const { sku } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    request(`${PRODUCTS_URL}/sku/${encodeURIComponent(sku)}`, { signal: controller.signal })
      .then(data => setProduct({ sku, data }))
      .catch(err => {
        if (err.name !== 'AbortError') setError({ sku, message: err.message });
      });
    return () => controller.abort();
  }, [sku]);

  const currentProduct = product?.sku === sku ? product.data : null;
  const currentError = error?.sku === sku ? error.message : null;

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

        {currentError && <p role="alert" className="error-message">{currentError}</p>}

        {!currentProduct && !currentError && (
          <p className="message">Loading product...</p>
        )}

        {currentProduct && (
          <section className="details-grid">

            <ProductImage product={currentProduct} className="details-image" />

            <div className="details-info">

              <h1>{currentProduct.name}</h1>

              <p className="details-sku">
                SKU: {currentProduct.sku}
              </p>

              <h2 className="details-price">
                ${Number(currentProduct.price).toFixed(2)}
              </h2>

              {currentProduct.description && <p>{currentProduct.description}</p>}

              <hr className="details-divider" />

              <p className="product-availability">
                {currentProduct.quantity > 0
                  ? `In stock · ${currentProduct.quantity} available`
                  : 'Out of stock'}
              </p>
              <div className="product-cart-actions">
                <button className="commerce-button commerce-primary" type="button"
                  disabled={(cart[sku] || 0) >= Math.min(currentProduct.quantity, 999)}
                  onClick={() => addProduct(currentProduct)}>
                  Add to cart
                </button>
                <Link className="commerce-button commerce-secondary" to="/cart">View cart</Link>
              </div>
              <p className="cart-feedback" role="status">
                {cart[sku] > 0 && `${cart[sku]} ${cart[sku] === 1 ? 'item' : 'items'} in your cart`}
              </p>

            </div>

          </section>
        )}

      </main>


    </div>
  );
}
