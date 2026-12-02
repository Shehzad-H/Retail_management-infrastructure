package com.bestbuy.productapi;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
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
        if (product.getQuantity() == null) product.setQuantity(0);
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

        boolean updateDescription = updatedProduct.getDescription() != null;
        boolean updateImage = updatedProduct.getImageUrl() != null;
        validateProduct(updatedProduct);

        if (updatedProduct.expectedQuantity() != null
                && !updatedProduct.expectedQuantity().equals(existingProduct.getQuantity())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Stock changed. Reload the product and try again.");
        }

        existingProduct.setName(updatedProduct.getName());
        existingProduct.setPrice(updatedProduct.getPrice());
        if (updatedProduct.getQuantity() != null) {
            existingProduct.setQuantity(updatedProduct.getQuantity());
        }
        if (updateDescription) {
            existingProduct.setDescription(updatedProduct.getDescription());
        }
        if (updateImage) {
            existingProduct.setImageUrl(updatedProduct.getImageUrl());
        }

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
        return productRepository.lockById(id)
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

        if (product.getQuantity() != null && product.getQuantity() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity cannot be negative");
        }
        if (product.getImageUrl() != null) {
            String image = product.getImageUrl().strip();
            if (!image.isEmpty()) {
                try {
                    URI uri = URI.create(image);
                    if (image.length() > 2048 || !"https".equalsIgnoreCase(uri.getScheme())
                            || uri.getHost() == null || uri.getUserInfo() != null) {
                        throw new IllegalArgumentException();
                    }
                } catch (IllegalArgumentException ex) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid HTTPS photo URL");
                }
            }
            product.setImageUrl(image.isEmpty() ? null : image);
        }

        if (product.getDescription() != null) {
            String description = product.getDescription().strip();
            if (description.length() > 1000) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Description cannot exceed 1000 characters");
            }
            product.setDescription(description.isEmpty() ? null : description);
        }

        if (!Double.isFinite(product.getPrice()) ||
            product.getPrice() < 0.01 || product.getPrice() > 999999999.99) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Price must be between $0.01 and $999,999,999.99"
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