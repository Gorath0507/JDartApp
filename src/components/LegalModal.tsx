import { X } from 'lucide-react';
import { LEGAL_INFO } from '../config/legal';

export type LegalTab = 'impressum' | 'datenschutz';

interface LegalModalProps {
  activeTab: LegalTab;
  onTabChange: (tab: LegalTab) => void;
  onClose: () => void;
}

export function LegalModal({ activeTab, onTabChange, onClose }: LegalModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div className="modal-card legal-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="legal-modal-title" className="modal-title">
            {activeTab === 'impressum' ? 'Impressum' : 'Datenschutz'}
          </h2>
          <button
            type="button"
            id="btn-close-legal"
            className="icon-pill"
            onClick={onClose}
            aria-label="Schließen"
          >
            <X size={18} />
          </button>
        </div>

        <div className="segmented" role="tablist" aria-label="Rechtliche Hinweise">
          <button
            type="button"
            role="tab"
            id="tab-impressum"
            aria-selected={activeTab === 'impressum'}
            className={`segmented-btn ${activeTab === 'impressum' ? 'active' : ''}`}
            onClick={() => onTabChange('impressum')}
          >
            Impressum
          </button>
          <button
            type="button"
            role="tab"
            id="tab-datenschutz"
            aria-selected={activeTab === 'datenschutz'}
            className={`segmented-btn ${activeTab === 'datenschutz' ? 'active' : ''}`}
            onClick={() => onTabChange('datenschutz')}
          >
            Datenschutz
          </button>
        </div>

        {activeTab === 'impressum' ? (
          <div className="legal-body" id="legal-content-impressum">
            <section className="legal-section">
              <h3>Angaben gemäß § 5 DDG &amp; § 18 Abs. 1 MStV</h3>
              <p>
                {LEGAL_INFO.name}
                <br />
                {LEGAL_INFO.street}
                <br />
                {LEGAL_INFO.city}
                <br />
                {LEGAL_INFO.country}
              </p>
            </section>

            <section className="legal-section">
              <h3>Kontakt</h3>
              <p>
                E-Mail: {LEGAL_INFO.email}
                {LEGAL_INFO.phone && (
                  <>
                    <br />
                    Telefon: {LEGAL_INFO.phone}
                  </>
                )}
              </p>
            </section>

            <section className="legal-section">
              <h3>Hinweis zum Angebot</h3>
              <p>
                JDartApp ist ein rein privates, nicht-kommerzielles Hobby-Projekt ohne Werbung,
                Affiliate-Links oder kostenpflichtige Angebote.
              </p>
            </section>
          </div>
        ) : (
          <div className="legal-body" id="legal-content-datenschutz">
            <section className="legal-section">
              <h3>1. Überblick &amp; Grundsatz</h3>
              <p>
                Der Schutz deiner Daten ist wichtig. JDartApp funktioniert vollständig lokal in
                deinem Browser – es werden <strong>keine Cookies</strong>,{' '}
                <strong>keine Analyse- oder Tracking-Tools</strong> und{' '}
                <strong>keine externen Schriftarten (wie Google Fonts)</strong> geladen.
              </p>
            </section>

            <section className="legal-section">
              <h3>2. Verantwortliche Stelle</h3>
              <p>
                Verantwortlich für diese Webseite ist die im Reiter „Impressum“ genannte Person.
              </p>
            </section>

            <section className="legal-section">
              <h3>3. Hosting über GitHub Pages</h3>
              <p>
                Diese Webseite wird über <strong>GitHub Pages</strong> (GitHub Inc., 88 Colin P
                Kelly Jr St, San Francisco, CA 94107, USA) bereitgestellt. Beim Aufruf der Seite
                verarbeitet GitHub technisch notwendige Verbindungsdaten (u. a. IP-Adresse,
                Zeitpunkt des Zugriffs, Browsertyp), um die Webseite sicher auszuliefern
                (Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO). Weitere Informationen findest du in
                der{' '}
                <a
                  href="https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Datenschutzerklärung von GitHub
                </a>
                .
              </p>
            </section>

            <section className="legal-section">
              <h3>4. Lokale Speicherung im Browser (localStorage)</h3>
              <p>
                Spielernamen, Spielstände und App-Einstellungen (z. B. Sound/Ansage, Eingabemodus)
                werden ausschließlich lokal im <code>localStorage</code> deines Endgeräts
                gespeichert, damit das Spiel bei einem Neuladen erhalten bleibt. Diese Daten werden
                nicht an einen Server übermittelt und können jederzeit über die Browser-Einstellungen
                gelöscht werden.
              </p>
            </section>

            <section className="legal-section">
              <h3>5. Audio &amp; Sprachausgabe</h3>
              <p>
                Optionale Sound-Effekte und Sprachansagen werden lokal über die Web Audio API bzw.
                Web Speech API deines Browsers erzeugt und können jederzeit ausgeschaltet werden.
              </p>
            </section>

            <section className="legal-section">
              <h3>6. Deine Rechte</h3>
              <p>
                Du hast im Rahmen der DSGVO das Recht auf Auskunft, Berichtigung, Löschung oder
                Einschränkung der Verarbeitung deiner personenbezogenen Daten sowie ein
                Beschwerderecht bei einer zuständigen Datenschutzaufsichtsbehörde.
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
