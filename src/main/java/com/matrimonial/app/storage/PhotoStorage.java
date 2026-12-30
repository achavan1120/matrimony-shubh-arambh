package com.matrimonial.app.storage;

import java.util.Optional;

public interface PhotoStorage {

    String store(byte[] data, String contentType, String fileName, Long userId);

    Optional<PhotoData> retrieve(Long userId);

    String getUrl(Long userId);

    void delete(Long userId);

    class PhotoData {
        private final byte[] data;
        private final String contentType;

        public PhotoData(byte[] data, String contentType) {
            this.data = data;
            this.contentType = contentType;
        }

        public byte[] getData() {
            return data;
        }

        public String getContentType() {
            return contentType;
        }
    }
}