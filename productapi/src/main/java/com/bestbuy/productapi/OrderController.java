package com.bestbuy.productapi;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.TreeMap;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/orders")
@CrossOrigin(origins = "${app.cors.customer-origin:http://localhost:5174}")
public class OrderController {
    private static final Pattern SKU = Pattern.compile("[0-9]{7}");
    private final JdbcTemplate database;
    private final ProductRepository products;

    public OrderController(JdbcTemplate database, ProductRepository products) {
        this.database = database;
        this.products = products;
    }

    public record CartLine(String sku, int quantity) {}
    public record Checkout(UUID id, String payment, List<CartLine> items) {}
    public record Item(String sku, String name, int quantity, BigDecimal unitPrice) {}
    public record Order(UUID id, OffsetDateTime createdAt, BigDecimal total, String status, List<Item> items) {}
    private record Header(UUID id, OffsetDateTime createdAt, BigDecimal total) {}

    @PostMapping
    @Transactional
    public Order checkout(@RequestHeader("X-Customer-Key") UUID customer, @RequestBody Checkout checkout) {
        if (checkout.id() == null || !"simulated".equals(checkout.payment())
                || checkout.items() == null || checkout.items().isEmpty() || checkout.items().size() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid simulated checkout");
        }

        // A stable lock order prevents deadlocks between carts with shared products.
        var cart = new TreeMap<String, Integer>();
        for (CartLine line : checkout.items()) {
            if (line == null || line.sku() == null || !SKU.matcher(line.sku()).matches()
                    || line.quantity() < 1 || line.quantity() > 999
                    || cart.putIfAbsent(line.sku(), line.quantity()) != null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid cart item");
            }
        }

        String signature = cart.toString();
        int inserted = database.update("""
            INSERT INTO store_order (id, customer_key, request_signature) VALUES (?, ?, ?)
            ON CONFLICT (id) DO NOTHING
            """, checkout.id(), customer, signature);
        if (inserted == 0) {
            boolean matches = Boolean.TRUE.equals(database.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM store_order
                    WHERE id = ? AND customer_key = ? AND request_signature = ?)
                """, Boolean.class, checkout.id(), customer, signature));
            if (!matches) throw new ResponseStatusException(HttpStatus.CONFLICT, "Order request already used");
            return load(customer, checkout.id());
        }

        BigDecimal total = BigDecimal.ZERO;
        for (var entry : cart.entrySet()) {
            String sku = entry.getKey();
            int quantity = entry.getValue();
            Product product = products.lockBySku(sku).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.CONFLICT, "SKU " + sku + " is no longer available"));
            if (product.getQuantity() < quantity) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Insufficient stock for " + product.getName());
            }
            BigDecimal price = BigDecimal.valueOf(product.getPrice()).setScale(2, RoundingMode.HALF_UP);
            database.update("""
                INSERT INTO store_order_item (order_id, sku, name, quantity, unit_price)
                VALUES (?, ?, ?, ?, ?)
                """, checkout.id(), sku, product.getName(), quantity, price);
            total = total.add(price.multiply(BigDecimal.valueOf(quantity)));
            product.setQuantity(product.getQuantity() - quantity);
        }
        database.update("UPDATE store_order SET total = ? WHERE id = ?", total, checkout.id());
        return load(customer, checkout.id());
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<Order>> orderHistory(@RequestHeader("X-Customer-Key") UUID customer) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(history(customer));
    }

    private List<Order> history(UUID customer) {
        return database.query("""
            SELECT id, created_at, total FROM store_order
            WHERE customer_key = ? ORDER BY created_at DESC, id DESC LIMIT 50
            """, (row, index) -> header(row), customer).stream().map(this::withItems).toList();
    }

    private Order load(UUID customer, UUID id) {
        Header header = database.queryForObject("""
            SELECT id, created_at, total FROM store_order WHERE customer_key = ? AND id = ?
            """, (row, index) -> header(row), customer, id);
        return withItems(header);
    }

    private static Header header(java.sql.ResultSet row) throws java.sql.SQLException {
        return new Header(row.getObject("id", UUID.class),
            row.getObject("created_at", OffsetDateTime.class), row.getBigDecimal("total"));
    }

    private Order withItems(Header header) {
        List<Item> items = database.query("""
            SELECT sku, name, quantity, unit_price FROM store_order_item WHERE order_id = ? ORDER BY sku
            """, (row, index) -> new Item(row.getString("sku"), row.getString("name"),
                row.getInt("quantity"), row.getBigDecimal("unit_price")), header.id());
        return new Order(header.id(), header.createdAt(), header.total(), "SIMULATED_PAID", items);
    }
}
