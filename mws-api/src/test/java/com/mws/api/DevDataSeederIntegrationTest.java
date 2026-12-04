package com.mws.api;

import com.mws.api.config.DevDataSeeder;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("dev")
class DevDataSeederIntegrationTest {

    private static final String TEST_DEMO_PW = "DevSeedCheck!2026";

    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("mws_dev_seed_it")
            .withUsername("mws_it_user")
            .withPassword("mws_it_pass");

    static {
        POSTGRES.start();
    }

    @DynamicPropertySource
    static void registerProps(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("mws.seed.enabled", () -> "true");
        registry.add("mws.seed.demo-password", () -> TEST_DEMO_PW);
    }

    @Autowired
    private DevDataSeeder devDataSeeder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void devSeederIsIdempotentAcrossMultipleExecutionsAndStoresOnlyBcryptHashes() {
        // ApplicationRunner already ran once during context startup; invoke a second time to verify idempotency
        devDataSeeder.run(new DefaultApplicationArguments());

        List<String> slugs = jdbcTemplate.queryForList("SELECT slug FROM tenants ORDER BY slug", String.class);
        assertThat(slugs).containsExactly("acme", "globex");

        Integer userCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM users", Integer.class);
        Integer membershipCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM tenant_memberships", Integer.class);
        Integer acmeTickets = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM tickets t JOIN tenants tn ON t.tenant_id = tn.id WHERE tn.slug = 'acme'",
                Integer.class);
        Integer globexTickets = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM tickets t JOIN tenants tn ON t.tenant_id = tn.id WHERE tn.slug = 'globex'",
                Integer.class);

        assertThat(userCount).isEqualTo(6);
        assertThat(membershipCount).isEqualTo(6);
        assertThat(acmeTickets).isEqualTo(3);
        assertThat(globexTickets).isEqualTo(3);

        // Verify all stored passwords are BCrypt hashes and never plaintext
        List<String> hashes = jdbcTemplate.queryForList("SELECT password_hash FROM users", String.class);
        assertThat(hashes).hasSize(6);
        for (String hash : hashes) {
            assertThat(hash).startsWith("$2");
            assertThat(hash).doesNotContain(TEST_DEMO_PW);
            assertThat(passwordEncoder.matches(TEST_DEMO_PW, hash)).isTrue();
        }
    }
}
