import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface Doctor {
  id: string;
  email: string;
  name: string;
  phone?: string;
  specialty?: string;
  created_at: string;
}

export interface Patient {
  id: string;
  doctor_id: string;
  name: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  date_of_birth?: string;
  notes?: string;
  created_at: string;
}

export interface Appointment {
  id: string;
  doctor_id: string;
  patient_id: string;
  patient_name: string;
  patient_email?: string;
  patient_phone?: string;
  scheduled_at: string;
  duration_minutes: number;
  title?: string;
  notes?: string;
  status: 'scheduled' | 'confirmed' | 'cancelled' | 'completed';
  created_at: string;
}

export interface ReminderRule {
  id: string;
  doctor_id: string;
  name: string;
  hours_before: number;
  channels: string[];
  message_template?: string;
  is_active: boolean;
  repeat_every?: number;
  repeat_unit?: string;
  created_at: string;
}
