-- Migration: Tambah kolom learning_objectives (JSONB) pada public.student_observations
-- Aman dijalankan berulang kali (idempotent) di Supabase SQL Editor.

ALTER TABLE public.student_observations
  ADD COLUMN IF NOT EXISTS learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb;
