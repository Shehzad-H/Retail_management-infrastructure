# Store Inventory Management

I built this project to see how an web interface for businesses would allow employee inventory tool and a customer storefront to share the same product catalog and process customer requests.

## Try it

**[Open the live storefront](https://3.141.57.5/)**. You can browse the catalog, search for a product, and open its detail page.

The [employee dashboard](https://3.141.57.5/employee/) is password-protected. To try adding, editing, or deleting products, run the project locally.

## How it fits together

There are two React apps, one for employees and one for customers. Both call the same Spring Boot REST API. Product data lives in PostgreSQL, and Flyway runs the database migrations at startup. The demo runs on AWS Lightsail.

## Run it locally

You'll need Java 21, Node.js 22.13 or newer on the Node 22 release line, npm, and PostgreSQL. Create an empty PostgreSQL database named `productdb`.

From the repo root:

```bash
npm --prefix frontend ci
npm --prefix customer-frontend ci
export DB_PASSWORD='your-local-password'
bash start.sh
```

The default database connection is `localhost:5432/productdb` with user `postgres`. Set `DB_URL` or `DB_USERNAME` if your setup differs.

- [Employee dashboard](http://localhost:5173) in `frontend/`
- [Customer storefront](http://localhost:5174) in `customer-frontend/`
- [Product API](http://localhost:8080/products) in `productapi/`

Add a product in the employee dashboard, then refresh the storefront to see the shared catalog in action.
