-- Run this once in Hostinger phpMyAdmin on database u257118784_upk11.
-- Uploaded files are stored in MySQL so they persist across Vercel deployments.
ALTER TABLE media_assets
  ADD COLUMN file_data MEDIUMTEXT NULL;
