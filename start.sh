#!/bin/bash

cd "$(dirname "$0")" || exit 1

ROOT="$PWD"

# Stop applications when the script exits
cleanup() {
    echo "Stopping all applications..."
    kill $(jobs -pr) 2>/dev/null || true
}

trap cleanup EXIT
trap 'exit 0' INT TERM

# Start Spring Boot backend
echo "Starting backend on port 8080..."
(
    cd "$ROOT/productapi" || exit 1
    ./mvnw spring-boot:run
) &

# Start employee frontend
echo "Starting employee frontend on port 5173..."
(
    cd "$ROOT/frontend" || exit 1
    npm run dev -- --port 5173 --strictPort
) &

# Start customer frontend
echo "Starting customer frontend on port 5174..."
(
    cd "$ROOT/customer-frontend" || exit 1
    npm run dev -- --port 5174 --strictPort
) &

echo ""
echo "Backend:  http://localhost:8080/products"
echo "Employee: http://localhost:5173"
echo "Customer: http://localhost:5174"
echo ""
echo "Press Ctrl+C to stop all applications."

wait