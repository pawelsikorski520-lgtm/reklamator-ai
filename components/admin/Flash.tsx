import { CheckCircle2, CircleAlert } from 'lucide-react';

export default function Flash({ msg, blad }: { msg?: string; blad?: string }) {
  if (!msg && !blad) return null;
  return (
    <div className={`alert ${blad ? 'alert-error' : 'alert-success'} mb-5`} role={blad ? 'alert' : 'status'}>
      {blad ? <CircleAlert size={18} /> : <CheckCircle2 size={18} />}
      <span>{blad || msg}</span>
    </div>
  );
}
