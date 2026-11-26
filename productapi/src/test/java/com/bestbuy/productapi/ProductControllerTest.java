package com.bestbuy.productapi;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;
import java.util.Optional;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ProductControllerTest {

    private MockMvc mockMvc;
    private ProductRepository repository;
    private Product existingProduct;

    @BeforeEach
    void setUp() {

        repository = mock(ProductRepository.class);

        ProductService service =
            new ProductService(repository);

        ProductController controller =
            new ProductController(service);

        mockMvc = MockMvcBuilders
            .standaloneSetup(controller)
            .build();

        existingProduct = new Product(
            "Gaming Laptop", 999.99
        );

        existingProduct.setId(1L);
        existingProduct.setSku("1000001");

        when(repository.findById(1L))
            .thenReturn(Optional.of(existingProduct));

        when(repository.findBySku("1000001"))
            .thenReturn(Optional.of(existingProduct));

        when(repository.findAll())
            .thenReturn(List.of(existingProduct));

        when(repository.save(any(Product.class)))
            .thenAnswer(invocation -> {

                Product product = invocation.getArgument(0);

                if (product.getId() == null) {
                    product.setId(2L);
                }

                return product;
            });
    }

    // TEST 1: Retrieve all products
    @Test
    void shouldRetrieveAllProducts() throws Exception {

        mockMvc.perform(get("/products"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name")
                .value("Gaming Laptop"))
            .andExpect(jsonPath("$[0].sku")
                .value("1000001"));
    }

    // TEST 2: Retrieve product by SKU
    @Test
    void shouldRetrieveProductBySku() throws Exception {

        mockMvc.perform(get("/products/sku/1000001"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(1))
            .andExpect(jsonPath("$.name")
                .value("Gaming Laptop"));
    }

    // TEST 3: Invalid SKU
    @Test
    void shouldRejectUnknownSku() throws Exception {

        mockMvc.perform(get("/products/sku/9999999"))
            .andExpect(status().isNotFound());
    }

    // TEST 4: Create valid product
    @Test
    void shouldCreateProduct() throws Exception {

        mockMvc.perform(post("/products")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "name": "Gaming Monitor",
                        "price": 299.99
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name")
                .value("Gaming Monitor"))
            .andExpect(jsonPath("$.price")
                .value(299.99))
            .andExpect(jsonPath("$.sku")
                .value("1000002"));
    }

    // TEST 5-10: Invalid product input
    @ParameterizedTest
    @ValueSource(strings = {
        "{\"name\":\"\",\"price\":100}",
        "{\"name\":\"   \",\"price\":100}",
        "{\"name\":\"Monitor\",\"price\":-100}",
        "{\"name\":\"Monitor\",\"price\":0}",
        "{\"name\":\"Monitor\"}",
        "{\"price\":100}"
    })
    void shouldRejectInvalidProducts(String body)
            throws Exception {

        mockMvc.perform(post("/products")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isBadRequest());

        verify(repository, never())
            .save(any(Product.class));
    }

    // TEST 11: Excessively long product name
    @Test
    void shouldRejectLongProductName() throws Exception {

        String longName = "A".repeat(256);

        String body = """
            {
                "name": "%s",
                "price": 100
            }
            """.formatted(longName);

        mockMvc.perform(post("/products")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isBadRequest());

        verify(repository, never())
            .save(any(Product.class));
    }

    // TEST 12: Normalize product name
    @Test
    void shouldTrimProductName() throws Exception {

        mockMvc.perform(post("/products")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "name": "   Monitor   ",
                        "price": 100
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name")
                .value("Monitor"));
    }

    // TEST 13: Protect generated ID and SKU
    @Test
    void shouldIgnoreClientSuppliedIdAndSku()
            throws Exception {

        mockMvc.perform(post("/products")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "id": 999,
                        "sku": "9999999",
                        "name": "Keyboard",
                        "price": 100
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(2))
            .andExpect(jsonPath("$.sku")
                .value("1000002"));
    }

    // TEST 14: Update existing product
    @Test
    void shouldUpdateProduct() throws Exception {

        mockMvc.perform(put("/products/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "name": "Updated Laptop",
                        "price": 899.99
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name")
                .value("Updated Laptop"))
            .andExpect(jsonPath("$.price")
                .value(899.99))
            .andExpect(jsonPath("$.sku")
                .value("1000001"));
    }

    // TEST 15: Update nonexistent product
    @Test
    void shouldRejectUpdateOfMissingProduct()
            throws Exception {

        mockMvc.perform(put("/products/999")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "name": "Monitor",
                        "price": 100
                    }
                    """))
            .andExpect(status().isNotFound());
    }

    // TEST 16: Reject invalid update
    @Test
    void shouldRejectInvalidUpdate() throws Exception {

        mockMvc.perform(put("/products/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "name": "Laptop",
                        "price": -500
                    }
                    """))
            .andExpect(status().isBadRequest());

        verify(repository, never())
            .save(any(Product.class));
    }

    // TEST 17: Prevent SKU modification
    @Test
    void shouldPreserveSkuDuringUpdate()
            throws Exception {

        mockMvc.perform(put("/products/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "id": 999,
                        "sku": "9999999",
                        "name": "Laptop",
                        "price": 500
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(1))
            .andExpect(jsonPath("$.sku")
                .value("1000001"));
    }

    // TEST 18: Delete existing product
    @Test
    void shouldDeleteProduct() throws Exception {

        mockMvc.perform(delete("/products/1"))
            .andExpect(status().isOk());

        verify(repository).delete(existingProduct);
    }

    // TEST 19: Delete nonexistent product
    @Test
    void shouldRejectDeleteOfMissingProduct()
            throws Exception {

        mockMvc.perform(delete("/products/999"))
            .andExpect(status().isNotFound());

        verify(repository, never())
            .delete(any(Product.class));
    }
}