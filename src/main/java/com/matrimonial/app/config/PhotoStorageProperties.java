package com.matrimonial.app.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "matrimonial.photo")
public class PhotoStorageProperties {

    private String storage = "db";
    private String filesystemPath = "matrimonial-photos";
    private String baseUrl = "/api/profile/photo";

    public String getStorage() {
        return storage;
    }

    public void setStorage(String storage) {
        this.storage = storage;
    }

    public String getFilesystemPath() {
        return filesystemPath;
    }

    public void setFilesystemPath(String filesystemPath) {
        this.filesystemPath = filesystemPath;
    }

    public String getBaseUrl() {
        return baseUrl;
    }

    public void setBaseUrl(String baseUrl) {
        this.baseUrl = baseUrl;
    }
}