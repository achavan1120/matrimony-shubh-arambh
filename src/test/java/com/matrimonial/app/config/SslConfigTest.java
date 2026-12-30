package com.matrimonial.app.config;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.*;

class SslConfigTest {

    @Test
    void defaultApplicationPropertiesDisableSslWithEnvOverrides() throws IOException {
        Properties props = loadProperties("application.properties");

        assertEquals("${SERVER_PORT:8080}", props.getProperty("server.port"));
        assertEquals("${SSL_ENABLED:false}", props.getProperty("server.ssl.enabled"));
        assertEquals("${SSL_KEYSTORE_PATH:file:keystore/matrimonial.p12}", props.getProperty("server.ssl.key-store"));
        assertEquals("${SSL_KEYSTORE_PASSWORD:changeit}", props.getProperty("server.ssl.key-store-password"));
        assertEquals("${SSL_KEYSTORE_TYPE:PKCS12}", props.getProperty("server.ssl.key-store-type"));
        assertEquals("${SSL_KEY_ALIAS:matrimonial}", props.getProperty("server.ssl.key-alias"));
        assertEquals("${SSL_PROTOCOLS:TLSv1.3,TLSv1.2}", props.getProperty("server.ssl.enabled-protocols"));
    }

    @Test
    void testProfileDisablesSsl() throws IOException {
        Properties props = loadProperties("application-test.properties");
        assertEquals("false", props.getProperty("server.ssl.enabled"));
    }

    @Test
    void devSslBootstrapRespectsEnvOverrides() {
        // Default (unset or false): skip generating dev keystore
        assertFalse(DevSslBootstrap.shouldGenerateKeystore(null, null));
        assertFalse(DevSslBootstrap.shouldGenerateKeystore("false", null));
        assertFalse(DevSslBootstrap.shouldGenerateKeystore("FALSE", null));

        // SSL explicitly enabled via env without external path: generate local dev keystore
        assertTrue(DevSslBootstrap.shouldGenerateKeystore("true", null));
        assertTrue(DevSslBootstrap.shouldGenerateKeystore("TRUE", ""));
        assertTrue(DevSslBootstrap.shouldGenerateKeystore("true", "   "));

        // External keystore provided via env: skip
        assertFalse(DevSslBootstrap.shouldGenerateKeystore("true", "file:/etc/ssl/prod.p12"));
        assertFalse(DevSslBootstrap.shouldGenerateKeystore(null, "file:/etc/ssl/prod.p12"));
    }

    private Properties loadProperties(String resourceName) throws IOException {
        Properties props = new Properties();
        try (InputStream is = getClass().getClassLoader().getResourceAsStream(resourceName)) {
            assertNotNull(is, "Missing resource: " + resourceName);
            props.load(is);
        }
        return props;
    }
}
