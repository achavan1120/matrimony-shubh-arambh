package com.matrimonial.app.config;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

/**
 * Ensures a local self-signed PKCS12 keystore exists before embedded Tomcat starts
 * so HTTPS works out of the box without any manual script.
 * In production, set SSL_KEYSTORE_PATH and SSL_KEYSTORE_PASSWORD to a CA-signed keystore.
 */
public final class DevSslBootstrap {

    private static final String DEFAULT_KEYSTORE = "keystore/matrimonial.p12";
    private static final String DEFAULT_PASSWORD = "changeit";
    private static final String DEFAULT_ALIAS = "matrimonial";

    private DevSslBootstrap() {}

    public static boolean shouldGenerateKeystore(String sslEnabled, String externalPath) {
        if (sslEnabled == null || !sslEnabled.equalsIgnoreCase("true")) {
            return false;
        }
        return externalPath == null || externalPath.isBlank();
    }

    public static void ensureDevKeystore() {
        if (!shouldGenerateKeystore(System.getenv("SSL_ENABLED"), System.getenv("SSL_KEYSTORE_PATH"))) {
            return;
        }
        Path keystorePath = Path.of(DEFAULT_KEYSTORE);
        if (Files.exists(keystorePath)) {
            return;
        }
        try {
            if (keystorePath.getParent() != null) {
                Files.createDirectories(keystorePath.getParent());
            }
            String javaHome = System.getProperty("java.home");
            boolean isWindows = System.getProperty("os.name", "").toLowerCase().contains("win");
            Path keytool = Path.of(javaHome, "bin", isWindows ? "keytool.exe" : "keytool");
            String keytoolCmd = Files.exists(keytool) ? keytool.toString() : "keytool";

            String password = System.getenv().getOrDefault("SSL_KEYSTORE_PASSWORD", DEFAULT_PASSWORD);
            String alias = System.getenv().getOrDefault("SSL_KEY_ALIAS", DEFAULT_ALIAS);

            ProcessBuilder pb = new ProcessBuilder(List.of(
                    keytoolCmd,
                    "-genkeypair",
                    "-alias", alias,
                    "-keyalg", "RSA",
                    "-keysize", "2048",
                    "-storetype", "PKCS12",
                    "-keystore", keystorePath.toString(),
                    "-storepass", password,
                    "-keypass", password,
                    "-validity", "365",
                    "-dname", "CN=localhost, OU=Dev, O=MatrimonialApp, L=Local, ST=MH, C=IN",
                    "-ext", "SAN=dns:localhost,ip:127.0.0.1"
            ));
            pb.inheritIO();
            int exit = pb.start().waitFor();
            if (exit != 0) {
                throw new IllegalStateException("keytool failed with exit code " + exit);
            }
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to auto-generate dev SSL keystore at " + keystorePath, ex);
        }
    }
}
