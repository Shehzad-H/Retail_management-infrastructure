package com.bestbuy.productapi;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    // Retrieve a product using its SKU
    Optional<Product> findBySku(String sku);

    // Check whether a generated SKU already exists
    boolean existsBySku(String sku);
}