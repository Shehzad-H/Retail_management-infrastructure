package com.bestbuy.productapi;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    // READ all products
    public List<Product> getProducts() {
        return productRepository.findAll();
    }

    // READ individual product by SKU
    public Product getProductBySku(String sku) {
        return productRepository.findBySku(sku)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Product not found"
            ));
    }

    // CREATE product
    @Transactional
    public Product createProduct(Product product) {

        validateProduct(product);

        // Prevent client-supplied IDs and SKUs
        product.setId(null);
        product.setSku(null);

        // Save product to generate database ID
        Product savedProduct = productRepository.save(product);

        // Generate SKU using database ID
        savedProduct.setSku(generateSku(savedProduct.getId()));

        return productRepository.save(savedProduct);
    }

    // UPDATE product
    @Transactional
    public Product updateProduct(Long id, Product updatedProduct) {

        Product existingProduct = findProductById(id);

        validateProduct(updatedProduct);

        existingProduct.setName(updatedProduct.getName());
        existingProduct.setPrice(updatedProduct.getPrice());

        return productRepository.save(existingProduct);
    }

    // DELETE product
    @Transactional
    public void deleteProduct(Long id) {
        Product product = findProductById(id);

        productRepository.delete(product);
    }

    // INTERNAL: Find product by database ID
    private Product findProductById(Long id) {
        return productRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Product not found"
            ));
    }

    // INTERNAL: Validate and normalize product input
    private void validateProduct(Product product) {

        if (product == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Product data is required"
            );
        }

        if (product.getName() == null ||
            product.getName().isBlank()) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Product name cannot be empty"
            );
        }

        String normalizedName = product.getName().strip();

        if (normalizedName.length() > 255) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Product name cannot exceed 255 characters"
            );
        }

        product.setName(normalizedName);

        if (!Double.isFinite(product.getPrice()) ||
            product.getPrice() <= 0) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Price must be a valid number greater than zero"
            );
        }
    }

    // INTERNAL: Generate unique seven-digit SKU
    private String generateSku(Long id) {

        if (id == null || id < 1 || id > 8999999) {
            throw new IllegalStateException(
                "SKU range exceeded"
            );
        }

        return String.valueOf(1000000L + id);
    }
}