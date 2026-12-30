package com.matrimonial.app.config;

import com.matrimonial.app.repository.UserProfileRepository;
import com.matrimonial.app.storage.DbPhotoStorage;
import com.matrimonial.app.storage.FileSystemPhotoStorage;
import com.matrimonial.app.storage.PhotoStorage;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class PhotoStorageConfig {

    @Bean
    public DbPhotoStorage dbPhotoStorage(UserProfileRepository profileRepository) {
        return new DbPhotoStorage(profileRepository);
    }

    @Bean
    public FileSystemPhotoStorage fileSystemPhotoStorage(PhotoStorageProperties properties) {
        return new FileSystemPhotoStorage(properties);
    }

    @Bean
    public PhotoStorage photoStorage(PhotoStorageProperties properties,
                                     DbPhotoStorage dbPhotoStorage,
                                     FileSystemPhotoStorage fileSystemPhotoStorage) {
        String storage = properties.getStorage();
        if ("filesystem".equalsIgnoreCase(storage)) {
            return fileSystemPhotoStorage;
        }
        return dbPhotoStorage;
    }
}