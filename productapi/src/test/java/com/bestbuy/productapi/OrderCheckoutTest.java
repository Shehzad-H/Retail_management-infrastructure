package com.bestbuy.productapi;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static com.bestbuy.productapi.OrderController.*;

@SpringBootTest
class OrderCheckoutTest {
    @Autowired OrderController orders;
    @Autowired ProductService products;

    @Test
    void duplicateCheckoutReturnsSameOrderAndDeductsOnce() {
        Product product = stock(2);
        UUID buyer = UUID.randomUUID();
        Checkout request = checkout(product);
        Order first = orders.checkout(buyer, request);
        assertEquals(first, orders.checkout(buyer, request));
        assertEquals(1, products.getProductBySku(product.getSku()).getQuantity());
        assertEquals(List.of(first), orders.orderHistory(buyer).getBody());
        assertTrue(orders.orderHistory(UUID.randomUUID()).getBody().isEmpty());
    }

    @Test
    void unavailableSecondLineRollsBackEntireCheckout() {
        Product available = stock(1);
        Product unavailable = stock(0);
        UUID buyer = UUID.randomUUID();
        Checkout request = new Checkout(UUID.randomUUID(), "simulated", List.of(
            new CartLine(available.getSku(), 1), new CartLine(unavailable.getSku(), 1)));
        var failure = assertThrows(ResponseStatusException.class, () -> orders.checkout(buyer, request));
        assertEquals(HttpStatus.CONFLICT, failure.getStatusCode());
        assertEquals(1, products.getProductBySku(available.getSku()).getQuantity());
        assertTrue(orders.orderHistory(buyer).getBody().isEmpty());
    }

    @Test
    void concurrentCheckoutCannotOversellLastUnit() throws Exception {
        Product product = stock(1);
        CountDownLatch ready = new CountDownLatch(2);
        Callable<Integer> attempt = () -> {
            ready.countDown();
            assertTrue(ready.await(5, TimeUnit.SECONDS));
            try {
                orders.checkout(UUID.randomUUID(), checkout(product));
                return 200;
            } catch (ResponseStatusException error) {
                return error.getStatusCode().value();
            }
        };
        var pool = Executors.newFixedThreadPool(2);
        try {
            var first = pool.submit(attempt);
            var second = pool.submit(attempt);
            assertEquals(List.of(200, 409), List.of(first.get(10, TimeUnit.SECONDS),
                second.get(10, TimeUnit.SECONDS)).stream().sorted().toList());
            assertEquals(0, products.getProductBySku(product.getSku()).getQuantity());
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void employeeCannotOverwriteStockWithStaleQuantity() {
        Product product = stock(2);
        orders.checkout(UUID.randomUUID(), checkout(product));
        Product edit = new Product("Edited", 10.00);
        edit.setQuantity(3);
        edit.setExpectedQuantity(2);
        var failure = assertThrows(ResponseStatusException.class,
            () -> products.updateProduct(product.getId(), edit));
        assertEquals(HttpStatus.CONFLICT, failure.getStatusCode());
        assertEquals(1, products.getProductBySku(product.getSku()).getQuantity());
    }

    @Test
    void soldOutCheckoutReturnsProblemDetailsOverHttp() throws Exception {
        Product product = stock(0);
        var mvc = MockMvcBuilders.standaloneSetup(orders)
            .setControllerAdvice(new ApiErrors()).build();
        mvc.perform(post("/orders")
            .header("X-Customer-Key", UUID.randomUUID().toString())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"id":"%s","payment":"simulated","items":[{"sku":"%s","quantity":1}]}
                """.formatted(UUID.randomUUID(), product.getSku())))
            .andExpect(status().isConflict())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
            .andExpect(jsonPath("$.detail").value("Insufficient stock for " + product.getName()));
    }

    private Product stock(int quantity) {
        Product product = new Product("Checkout test product", 10.10);
        product.setQuantity(quantity);
        return products.createProduct(product);
    }

    private Checkout checkout(Product product) {
        return new Checkout(UUID.randomUUID(), "simulated", List.of(new CartLine(product.getSku(), 1)));
    }
}
