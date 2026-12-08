import { HeartPulse } from 'lucide-react';

export default function Logo({ grande = false }) {
  return (
    <div className={`logo ${grande ? 'logo-grande' : ''}`}>
      <span className="logo-marca"><HeartPulse size={grande ? 24 : 19} strokeWidth={2.2} /></span>
      <span className="logo-texto">Cuida<strong>Hogar</strong></span>
    </div>
  );
}