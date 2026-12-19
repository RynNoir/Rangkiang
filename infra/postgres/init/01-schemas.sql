-- Dijalankan sekali, saat volume database pertama kali dibuat.
CREATE SCHEMA IF NOT EXISTS app;
CREATE SCHEMA IF NOT EXISTS knowledge;
CREATE EXTENSION IF NOT EXISTS vector;

-- Database terpisah untuk test otomatis backend.
CREATE DATABASE pasambahan_test;
\connect pasambahan_test
CREATE SCHEMA IF NOT EXISTS app;
