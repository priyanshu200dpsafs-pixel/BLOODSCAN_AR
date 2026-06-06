-- 🩸 BloodScan AI Supabase SQL Schema Setup
-- Run this in your Supabase SQL Editor to configure the clinical reports database.

-- 1. Create Patients Table
CREATE TABLE IF NOT EXISTS public.patients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    age INT NOT NULL,
    gender TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for patients
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous read access" ON public.patients
    FOR SELECT USING (true);

CREATE POLICY "Allow anonymous write access" ON public.patients
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous update access" ON public.patients
    FOR UPDATE USING (true);

-- 2. Create Scans Table
CREATE TABLE IF NOT EXISTS public.scans (
    id TEXT PRIMARY KEY,
    patient_id TEXT REFERENCES public.patients(id) ON DELETE CASCADE,
    patient_name TEXT NOT NULL,
    date TIMESTAMP WITH TIME ZONE NOT NULL,
    hemoglobin NUMERIC NOT NULL,
    glucose NUMERIC NOT NULL,
    malaria TEXT NOT NULL,
    confidence NUMERIC NOT NULL,
    risk_level TEXT NOT NULL,
    notes TEXT,
    agent_report TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create index on patient_id for fast history searches
CREATE INDEX IF NOT EXISTS scans_patient_id_idx ON public.scans(patient_id);

-- Enable RLS for scans
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous scans read" ON public.scans
    FOR SELECT USING (true);

CREATE POLICY "Allow anonymous scans write" ON public.scans
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous scans update" ON public.scans
    FOR UPDATE USING (true);
