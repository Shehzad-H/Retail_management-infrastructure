# Store Inventory Management

A full-stack inventory application with an employee dashboard and a customer storefront. Employees can add, edit, delete, and search products. Customers can browse the catalog and open product detail pages. Both interfaces use the same product API and PostgreSQL database.

| Component | Stack | Local address |
| --- | --- | --- |
| Employee dashboard | React, Vite | [localhost:5173](http://localhost:5173) |
| Customer storefront | React, Vite | [localhost:5174](http://localhost:5174) |
| Product API | Java 21, Spring Boot, Flyway | [localhost:8080/products](http://localhost:8080/products) |

## Try the live demo

**[Open the storefront](https://3.141.57.5/)** to browse 100 fictional technology listings, try shopping help, and place a simulated order. The [employee dashboard](https://3.141.57.5/employee/) requires authentication. Run the project locally to try the employee workflow.

## Version 1.1

Employees can set stock quantities and add, replace, or remove an HTTPS product photo URL. Existing products start with zero stock after migration. Update their quantities in the dashboard before selling them.

The storefront includes original category illustrations, mobile catalog and cart layouts, typo-tolerant search, and in-stock suggestions filtered by category, price, and product keywords. The cart supports a simulated checkout. The API calculates order totals, checks stock transactionally, and stores orders in PostgreSQL. Order history is scoped to a random browser key, so it is available in the same browser profile. Checkout never asks for card details.

## Run locally

Install Java 21, Node.js 22.13 or later on the Node 22 release line, npm, and PostgreSQL. Create an empty PostgreSQL database named `productdb`. Flyway creates the product table when the API starts.

Install the frontend dependencies from the repository root.

```sh
npm --prefix frontend ci
npm --prefix customer-frontend ci
```

Set `DB_PASSWORD` to your local database password. The API defaults to the `postgres` user at `localhost:5432/productdb`. Set `DB_USERNAME` or `DB_URL` if your database uses different settings.

Start all three applications with `bash start.sh`. Open the employee dashboard to add a product, then open the storefront to see it. To populate 50 fictional sample items after the API starts, run `psql -h localhost -U postgres -d productdb -f deploy/lightsail/add-demo-products.sql` with your local database settings. Press Ctrl+C in the terminal to stop the applications.

## Build and test

```sh
npm --prefix frontend run build
npm --prefix customer-frontend run build
(cd productapi && ./mvnw test)
```

The Spring Boot integration test requires the configured PostgreSQL database.

## Repository layout

- [`frontend/`](frontend/) contains the employee dashboard.
- [`customer-frontend/`](customer-frontend/) contains the storefront.
- [`productapi/`](productapi/) contains the REST API, database migration, and backend tests.
