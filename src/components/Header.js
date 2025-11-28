import React, { useState } from 'react';
import '../App.css'; // Pour les styles
import logo from '../images/logo.png';
import AuthModal from './AuthModal';
import { useAuth } from '../contexts/AuthContext';

const Header = ({ setActivePage }) => {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' ou 'signup'
  const { user, clientData, signOut, isAuthenticated } = useAuth();



  const handleAuthSuccess = (user) => {
    setShowAuthModal(false);
  };

  const openLoginModal = () => {
    setAuthModalMode('login');
    setShowAuthModal(true);
  };

  const openSignupModal = () => {
    setAuthModalMode('signup');
    setShowAuthModal(true);
  };

  const openManagerSignupModal = () => {
    setAuthModalMode('manager-signup');
    setShowAuthModal(true);
  };

  const handleSignOut = async () => {
    await signOut();
    setActivePage('accueil');
  };

  return (
    <>
      <header className="bg-gradient-to-r from-slate-800 to-slate-600 text-white p-6 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={logo} alt="Logo" className="h-12" />
            <h1 className="text-2xl font-bold">Vue sur mer</h1>
          </div>
          <nav className="flex items-center gap-6">
            <ul className="flex gap-6">
              <li><button onClick={() => setActivePage('accueil')} className="hover:text-cyan-400">Accueil</button></li>
              {isAuthenticated && clientData?.type !== 'gestionnaire' && (
                <li><button onClick={() => setActivePage('reserver')} className="hover:text-cyan-400">Réserver</button></li>
              )}
              {isAuthenticated && clientData?.type !== 'gestionnaire' && (
                <li><button onClick={() => setActivePage('profile')} className="hover:text-cyan-400">Profile</button></li>
              )}
              {isAuthenticated && clientData?.type === 'gestionnaire' && (
                <li><button onClick={() => setActivePage('admin')} className="hover:text-cyan-400">Administration</button></li>
              )}
            </ul>
            
            {/* Section authentification */}
            <div className="flex items-center gap-4 ml-6 border-l border-slate-500 pl-6">
              {isAuthenticated ? (
                <div className="flex items-center gap-4">
                  <span className="text-sm">
                    Bonjour, {clientData ? `${clientData.prenom} ${clientData.nom}` : (user?.email || 'Utilisateur')}
                  </span>
                  <button
                    onClick={handleSignOut}
                    className="bg-red-600 hover:bg-red-700 px-3 py-1 rounded text-sm transition-colors"
                  >
                    Déconnexion
                  </button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <button
                    onClick={openLoginModal}
                    className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded transition-colors"
                  >
                    Connexion
                  </button>
                  <button
                    onClick={openSignupModal}
                    className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded transition-colors"
                  >
                    Inscription
                  </button>
                </div>
              )}
              
              {/* Bouton pour créer un compte gestionnaire - visible uniquement pour les gestionnaires connectés */}
              {isAuthenticated && clientData?.type === 'gestionnaire' && (
                <div className="ml-3">
                  <button
                    onClick={openManagerSignupModal}
                    className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded transition-colors text-sm"
                  >
                    Compte Gestionnaire
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>
      </header>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthSuccess={handleAuthSuccess}
        initialMode={authModalMode}
      />
    </>
  );
};

export default Header;