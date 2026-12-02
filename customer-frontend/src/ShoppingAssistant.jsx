import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { matchesProduct, productCategories, productCategory } from './catalog';
import './ShoppingAssistant.css';

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default function ShoppingAssistant({ products, loading, error }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('');
  const [budget, setBudget] = useState('');
  const [query, setQuery] = useState('');
  const launcher = useRef(null);
  const categoryField = useRef(null);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  const available = products
    .filter(product => product.quantity > 0 && (!category || productCategory(product)?.id === category))
    .filter(product => matchesProduct(product, query))
    .sort((first, second) => first.price - second.price);
  const maxPrice = budget === '' ? Infinity : Number(budget);
  const matches = available.filter(product => product.price <= maxPrice);

  return (
    <aside className="shopping-assistant" aria-label="Shopping help" onKeyDown={event => {
      if (open && event.key === 'Escape') close();
    }}>
      {open && (
        <section className="shopping-panel" id="shopping-panel" aria-labelledby="shopping-title">
          <header>
            <h2 id="shopping-title">Find a product</h2>
            <button type="button" onClick={close} aria-label="Close shopping help">×</button>
          </header>
          {loading ? <p role="status">Loading the catalog…</p>
            : error ? <p role="status">The catalog is unavailable. Refresh the page to try again.</p>
            : <>
              <div className="shopping-filters">
                <label htmlFor="shopping-category">Category</label>
                <select ref={categoryField} id="shopping-category" value={category}
                  onChange={event => setCategory(event.target.value)}>
                  <option value="">All categories</option>
                  {productCategories.map(option => (
                    <option value={option.id} key={option.id}>{option.label}</option>
                  ))}
                </select>
                <label htmlFor="shopping-budget">Max price ($)</label>
                <input id="shopping-budget" type="number" min="0" step="0.01" placeholder="Any price"
                  value={budget} onChange={event => setBudget(event.target.value)} />
                <label htmlFor="shopping-query">Product or feature</label>
                <input id="shopping-query" type="search" placeholder="e.g. wireless or 24-inch"
                  value={query} onChange={event => setQuery(event.target.value)} />
              </div>
              <p className="shopping-summary" role="status">
                {maxPrice < 0 ? 'Enter a price of $0 or more.'
                  : matches.length ? `Showing ${Math.min(matches.length, 3)} of ${matches.length} in-stock matches · lowest price first`
                    : available.length ? `The lowest in-stock match is ${dollars.format(available[0].price)}.`
                      : 'No in-stock matches. Try another category or search term.'}
              </p>
              {matches.length > 0 && (
                <ul className="shopping-results">
                  {matches.slice(0, 3).map(product => (
                    <li key={product.sku}>
                      <Link to={`/products/${product.sku}`}>{product.name}</Link>
                      <strong>{dollars.format(product.price)}</strong>
                    </li>
                  ))}
                </ul>
              )}
              {(category || budget || query) && (
                <button className="shopping-restart" type="button" onClick={() => {
                  setCategory('');
                  setBudget('');
                  setQuery('');
                  categoryField.current?.focus();
                }}>Clear filters</button>
              )}
            </>}
        </section>
      )}
      <button ref={launcher} className="shopping-launcher" type="button"
        aria-expanded={open} aria-controls={open ? 'shopping-panel' : undefined}
        onClick={() => setOpen(!open)}>{open ? 'Hide shopping help' : 'Help me choose'}</button>
    </aside>
  );
}
