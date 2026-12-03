import { useState, useEffect, useRef } from 'react';

export default function Navbar({
  modeAdmin,
  setModeAdmin,
  pageActive,
  setPageActive,
  setCategorieActive,
  panierCount,
  totalPanier,
  voirPanier,
  setVoirPanier,
  clientConnecte
}) {
  const [menuOuvert, setMenuOuvert] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const fermerSiClicExterieur = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOuvert(false);
      }
    };
    document.addEventListener('mousedown', fermerSiClicExterieur);
    return () => document.removeEventListener('mousedown', fermerSiClicExterieur);
  }, []);

  const ouvrirCategorie = (cat) => {
    if (setCategorieActive) setCategorieActive(cat);
    setPageActive('boutique');
    setMenuOuvert(false);
  };

  return (
    <header className="navbar">
      <div className="navbar-gauche">
        {!modeAdmin && (
          <div className="menu-burger-zone" ref={menuRef}>
            <button
              className="btn-burger"
              onClick={() => setMenuOuvert(!menuOuvert)}
              aria-label="Menu"
            >
              <span></span>
              <span></span>
              <span></span>
            </button>

            {menuOuvert && (
              <nav className="menu-deroulant">
                <button
                  className={pageActive === 'accueil' ? 'actif' : ''}
                  onClick={() => { setPageActive('accueil'); setMenuOuvert(false); }}
                >
                  Accueil
                </button>
                <button onClick={() => ouvrirCategorie('Bijoux')}>
                  Bijoux
                </button>
                <button onClick={() => ouvrirCategorie('Montres')}>
                  Montres
                </button>
                <button onClick={() => ouvrirCategorie('Accessoires')}>
                  Accessoires
                </button>
                <button
                  className={pageActive === 'compte' ? 'actif' : ''}
                  onClick={() => { setPageActive('compte'); setMenuOuvert(false); }}
                >
                  👤 {clientConnecte ? `Mon Compte (${clientConnecte.nom.split(' ')[0]})` : 'Connexion / Inscription'}
                </button>
                <button
                  className={pageActive === 'suivi' ? 'actif' : ''}
                  onClick={() => { setPageActive('suivi'); setMenuOuvert(false); }}
                >
                  Suivi de commande
                </button>
                <button
                  className={pageActive === 'contact' ? 'actif' : ''}
                  onClick={() => { setPageActive('contact'); setMenuOuvert(false); }}
                >
                  Contact
                </button>
              </nav>
            )}
          </div>
        )}

        <div
          className="logo"
          onClick={() => {
            if (modeAdmin) {
              setModeAdmin(false);
              window.history.pushState({}, '', '/');
            }
            setPageActive('accueil');
          }}
        >
          <img src="/images/AURELIA1.png" alt="Logo AURELIA" className="logo-img" />
          <div className="logo-textes-bloc">
            <span className="logo-texte">AURELIA</span>
            <span className="logo-texte-slogan">Bijoux &amp; Accessoires</span>
          </div>
        </div>
      </div>

      {!modeAdmin && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => setPageActive('compte')}
            style={{
              background: '#fffdf9',
              color: 'var(--bleu-encre)',
              border: '1px solid #b8892c',
              padding: '10px 16px',
              borderRadius: '999px',
              fontSize: '0.9rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            👤 {clientConnecte ? clientConnecte.nom.split(' ')[0] : 'Connexion'}
          </button>

          <button className="panier-status" onClick={() => setVoirPanier(!voirPanier)}>
            🛒 Panier ({panierCount}) - <strong>{totalPanier} €</strong>
          </button>
        </div>
      )}
    </header>
  );
}
