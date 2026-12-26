-- Blog articles, managed in the admin panel (Blogs) and shown at /blogs.
-- Text columns default to '' so an unfinished draft can be saved; the API
-- requires every field before a blog can be published.
CREATE TABLE IF NOT EXISTS blogs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(191) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT '',
  short_description VARCHAR(500) NOT NULL DEFAULT '',
  image_filename VARCHAR(255) NULL,
  mobile_image_filename VARCHAR(255) NULL, -- optional, phones only
  image_alt VARCHAR(255) NOT NULL DEFAULT '',
  content MEDIUMTEXT NOT NULL,         -- sanitised HTML
  author_name VARCHAR(191) NOT NULL DEFAULT '',
  publish_date DATE NULL,
  seo_title VARCHAR(255) NOT NULL DEFAULT '',
  seo_description VARCHAR(500) NOT NULL DEFAULT '',
  status ENUM('draft','published') NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_blogs_status_date (status, publish_date),
  INDEX idx_blogs_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
