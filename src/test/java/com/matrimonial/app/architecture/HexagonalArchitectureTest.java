package com.matrimonial.app.architecture;

import com.matrimonial.app.domain.port.in.*;
import com.matrimonial.app.domain.port.out.*;
import com.matrimonial.app.repository.jdbc.ActivityJdbcRepository;
import com.matrimonial.app.repository.jdbc.ChatJdbcRepository;
import com.matrimonial.app.repository.jdbc.ConnectionJdbcRepository;
import com.matrimonial.app.service.*;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifies the Hexagonal Architecture (Ports & Adapters) boundaries:
 *  - Domain ports have zero Spring / JPA / Servlet framework imports
 *  - Application services implement inbound driving ports
 *  - Infrastructure repositories/services implement outbound driven ports
 */
class HexagonalArchitectureTest {

    @Test
    void inboundAndOutboundPortsAreBoundToServicesAndAdapters() {
        // Driving (inbound) ports -> application services
        assertTrue(ChatUseCase.class.isAssignableFrom(ChatService.class));
        assertTrue(ConnectionUseCase.class.isAssignableFrom(ConnectionService.class));
        assertTrue(DiscoveryUseCase.class.isAssignableFrom(DiscoveryService.class));
        assertTrue(CoManagerUseCase.class.isAssignableFrom(CoManagerService.class));
        assertTrue(OtpAuthUseCase.class.isAssignableFrom(OtpService.class));
        assertTrue(AccountUseCase.class.isAssignableFrom(AccountAndMonetizationService.class));

        // Driven (outbound) ports -> infrastructure adapters
        assertTrue(ChatPersistencePort.class.isAssignableFrom(ChatJdbcRepository.class));
        assertTrue(ConnectionPersistencePort.class.isAssignableFrom(ConnectionJdbcRepository.class));
        assertTrue(DiscoveryQueryPort.class.isAssignableFrom(ActivityJdbcRepository.class));
        assertTrue(PresencePort.class.isAssignableFrom(PresenceService.class));
    }

    @Test
    void domainPortsStayFrameworkFree() throws IOException {
        Path portsRoot = Path.of("src/main/java/com/matrimonial/app/domain/port");
        assertTrue(Files.isDirectory(portsRoot), "domain/port directory must exist");

        List<Path> portFiles;
        try (Stream<Path> walk = Files.walk(portsRoot)) {
            portFiles = walk.filter(p -> p.toString().endsWith(".java")).toList();
        }
        assertFalse(portFiles.isEmpty(), "Expected port interfaces under domain/port");

        for (Path file : portFiles) {
            String src = Files.readString(file);
            assertFalse(src.contains("org.springframework."),
                    "Port must not depend on Spring: " + file);
            assertFalse(src.contains("jakarta.persistence."),
                    "Port must not depend on JPA: " + file);
            assertFalse(src.contains("jakarta.servlet."),
                    "Port must not depend on Servlet API: " + file);
        }
    }
}
