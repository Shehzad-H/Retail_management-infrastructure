import { useState, useEffect } from 'react';
import './App.css';

const API = 'http://localhost:8080/products';

function App() {
  const [products, setProducts] = useState([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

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

  // READ
  async function loadProducts() {
    try {
      const response = await fetch(API);

      if (!response.ok) {
        throw new Error('Failed to load products');
      }

      setProducts(await response.json());
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  // CREATE and UPDATE
  async function saveProduct(event) {
    event.preventDefault();
    setError('');

    // Normalize input
    const trimmedName = name.trim();
    const numericPrice = Number(price);

    // VALIDATION: Product name
    if (trimmedName.length === 0) {
      setError(
        'Product name cannot be empty or contain only spaces.'
      );
      return;
    }

    // VALIDATION: Product price
    if (
      String(price).trim() === '' ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0
    ) {
      setError(
        'Price must be a valid number greater than $0.'
      );
      return;
    }

    const product = {
      name: trimmedName,
      price: numericPrice
    };

    const isEditing = editingId !== null;

    try {
      const response = await fetch(
        isEditing ? `${API}/${editingId}` : API,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(product)
        }
      );

      if (!response.ok) {
        throw new Error('Failed to save product');
      }

      resetForm();
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  // EDIT
  function editProduct(product) {
    setError('');
    setEditingId(product.id);
    setName(product.name);
    setPrice(product.price);
  }

  // RESET FORM
  function resetForm() {
    setName('');
    setPrice('');
    setEditingId(null);
    setError('');
  }

  // DELETE
  async function deleteProduct(id) {
    if (!window.confirm('Delete this product?')) return;

    setError('');

    try {
      const response = await fetch(`${API}/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to delete product');
      }

      if (editingId === id) resetForm();

      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  // USER INTERFACE
  return (
    <div className="app-container">
      <header className="hero">
        <span className="eyebrow">
          INVENTORY SYSTEM / V1.0
        </span>

        <h1>Store Inventory Management</h1>

        <p>Product management dashboard</p>
      </header>

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      <section className="card form-card">
        <div className="section-header">
          <h2>
            {editingId !== null
              ? 'Edit Product'
              : 'Add Product'}
          </h2>
        </div>

        <form
          onSubmit={saveProduct}
          className="product-form"
        >
          <div className="input-group">
            <label htmlFor="product-name">
              Product Name
            </label>

            <input
              id="product-name"
              placeholder="Enter product name"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="product-price">
              Price ($)
            </label>

            <input
              id="product-price"
              type="number"
              placeholder="Enter price"
              value={price}
              onChange={e => setPrice(e.target.value)}
              min="0.01"
              step="0.01"
              required
            />
          </div>

          <div className="button-group">
            <button
              type="submit"
              className="primary-btn"
            >
              {editingId !== null
                ? 'Save Changes'
                : '+ Add Product'}
            </button>

            {editingId !== null && (
              <button
                type="button"
                className="secondary-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card table-card">
        <div className="section-header">
          <h2>Product Inventory</h2>

          <span className="product-count">
            {filteredProducts.length} of {products.length} products
          </span>
        </div>

        {/* PRODUCT SEARCH */}
        <div className="input-group">
          <label htmlFor="product-search">
            Search Inventory
          </label>

          <input
            id="product-search"
            type="search"
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          {search && (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setSearch('')}
            >
              Clear Search
            </button>
          )}
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>SKU</th>
                <th>Product Name</th>
                <th>Price</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.length > 0 ? (
                filteredProducts.map(product => (
                  <tr key={product.id}>
                    <td>{product.id}</td>
                    <td>{product.sku}</td>
                    <td>{product.name}</td>

                    <td>
                      ${Number(product.price).toFixed(2)}
                    </td>

                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-btn"
                          onClick={() => editProduct(product)}
                        >
                          Edit
                        </button>

                        <button
                          className="delete-btn"
                          onClick={() => deleteProduct(product.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="empty-state">
                    {products.length === 0
                      ? 'No products found. Add your first product.'
                      : 'No products match your search.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer>
        Inventory Management System · React / Spring Boot / PostgreSQL
      </footer>
    </div>
  );
}

export default App;