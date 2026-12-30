package com.matrimonial.app.storage;

import com.matrimonial.app.config.PhotoStorageProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Optional;
import java.util.UUID;

public class FileSystemPhotoStorage implements PhotoStorage {

    private final Path rootLocation;
    private final String baseUrl;

    public FileSystemPhotoStorage(PhotoStorageProperties properties) {
        this.rootLocation = Paths.get(properties.getFilesystemPath()).toAbsolutePath().normalize();
        this.baseUrl = properties.getBaseUrl();
    }

    @Override
    public String store(byte[] data, String contentType, String fileName, Long userId) {
        try {
            Files.createDirectories(rootLocation);
            String storedFileName = userId + "_" + UUID.randomUUID() + "_" + StringUtils.cleanPath(fileName);
            Path target = rootLocation.resolve(storedFileName);
            Files.write(target, data);
            String url = baseUrl + "/" + userId + "/" + storedFileName;
            return url;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store photo for user " + userId, ex);
        }
    }

    @Override
    public Optional<PhotoData> retrieve(Long userId) {
        try {
            if (!Files.isDirectory(rootLocation)) {
                return Optional.empty();
            }
            java.util.stream.Stream<Path> stream = Files.list(rootLocation);
            try (stream) {
                return stream
                        .filter(p -> p.getFileName().toString().startsWith(userId + "_"))
                        .findFirst()
                        .map(p -> {
                            try {
                                byte[] data = Files.readAllBytes(p);
                                String contentType = guessContentType(p.getFileName().toString());
                                return new PhotoData(data, contentType);
                            } catch (IOException ex) {
                                throw new IllegalStateException("Failed to read photo for user " + userId, ex);
                            }
                        });
            }
        } catch (IOException ex) {
            return Optional.empty();
        }
    }

    @Override
    public String getUrl(Long userId) {
        return baseUrl + "/" + userId;
    }

    @Override
    public void delete(Long userId) {
        try {
            if (!Files.isDirectory(rootLocation)) {
                return;
            }
            java.util.stream.Stream<Path> stream = Files.list(rootLocation);
            try (stream) {
                stream.filter(p -> p.getFileName().toString().startsWith(userId + "_"))
                        .forEach(p -> {
                            try {
                                Files.delete(p);
                            } catch (IOException ex) {
                                throw new IllegalStateException("Failed to delete photo for user " + userId, ex);
                            }
                        });
            }
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to delete photo for user " + userId, ex);
        }
    }

    private String guessContentType(String fileName) {
        String lower = fileName.toLowerCase();
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".webp")) return "image/webp";
        return "application/octet-stream";
    }
}