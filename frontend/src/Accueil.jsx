export default function Accueil() {
  return (
    <section className="hero-accueil">
      <div className="hero-contenu">
        <img src="/images/AURELIA1.png" alt="AURELIA" className="hero-logo-central" />
        <h1 className="hero-titre">AURELIA</h1>
        <p className="hero-sous-titre">Bijoux &amp; Accessoires</p>

        <div style={{
          width: '60px',
          height: '2px',
          background: 'var(--bleu-clair)',
          margin: '22px auto'
        }} />

        <p style={{
          color: 'var(--texte-secondaire)',
          fontSize: '1.02rem',
          lineHeight: '1.65',
          maxWidth: '480px',
          margin: '0 auto 24px',
          fontFamily: 'var(--police-luxe)',
          fontStyle: 'italic'
        }}>
          « L’alliance du raffinement et de l’éclat intemporel. Une sélection exclusive de montres et de créations délicates pour sublimer chaque instant. »
        </p>

        <div style={{
          display: 'flex',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '18px',
          paddingTop: '18px',
          borderTop: '1px solid var(--bordure-bleue)',
          fontSize: '0.84rem',
          fontWeight: '600',
          color: 'var(--bleu-profond)',
          letterSpacing: '0.5px'
        }}>
          <span>✨ Écrin Cadeau Offert</span>
          <span>💵 Paiement à la Livraison</span>
          <span>🚚 Livraison Rapide</span>
        </div>
      </div>
    </section>
  );
}
