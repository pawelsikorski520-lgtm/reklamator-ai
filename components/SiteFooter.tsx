import Link from 'next/link';
import { Mail } from 'lucide-react';
import Logo from './Logo';
import { getSettings } from '@/lib/db';

export default async function SiteFooter() {
  const settings = await getSettings();
  return (
    <footer className="site-footer app-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Logo href="/" />
            <p className="footer-note">{settings.footer_note}</p>
            {settings.contact_email && (
              <a href={`mailto:${settings.contact_email}`} className="inline-flex items-center gap-2 text-sm font-bold !text-[#dfe8f0] mt-5 hover:!text-[#3ddca8]">
                <Mail size={15} /> {settings.contact_email}
              </a>
            )}
          </div>
          <div>
            <h4>Produkt</h4>
            <Link href="/generator">Generator reklamacji</Link>
            <Link href="/asystent">Asystent praw</Link>
            <Link href="/#dokumenty">Dokumenty</Link>
            <Link href="/cennik">Cennik</Link>
            <Link href="/przyklad-dokumentu">Przykładowe pismo</Link>
          </div>
          <div>
            <h4>Pomoc</h4>
            <Link href="/poradniki">Poradniki</Link>
            <Link href="/faq">FAQ</Link>
            <Link href="/kontakt">Kontakt</Link>
            <Link href="/zglos-blad">Zgłoś błąd</Link>
            <Link href="/panel">Mój panel</Link>
          </div>
          <div>
            <h4>Informacje prawne</h4>
            <Link href="/regulamin">Regulamin</Link>
            <Link href="/polityka-prywatnosci">Polityka prywatności</Link>
            <Link href="/informacja-o-ai">Ograniczenia AI</Link>
            <Link href="/informacja-o-ai#prawa">Prawa i RODO</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {settings.company_name || 'Reklamator AI'}. Wszelkie prawa zastrzeżone.</span>
          <span>Reklamator AI nie jest kancelarią prawną ani radcą prawnym. Nie gwarantujemy wyniku sprawy.</span>
        </div>
      </div>
    </footer>
  );
}
