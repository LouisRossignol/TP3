import { useState, useMemo } from 'react';
import Header from './components/Header';
import TitrePage from './components/TitrePage.js';
// import Sidebar from './components/MenuLateral.js';
import Footer from './components/Footer.js';
import ReservationModule from './components/ReservationModule.js';
import ReservationChambre from './components/ReservationChambre.js';
import ClientDashboard from './components/ProfileClient.js';
import HotelDashboard from './components/Admin.js';
import ChambresListing from './components/ChambresListing.js';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

// Contenu principal de l'application
function AppContent() {
  const [activePage, setActivePage] = useState('accueil');
  
  // Hook pour gérer l'authentification et vérifier le type d'utilisateur
  const { clientData: rawClientData, isAuthenticated } = useAuth();
  
  // Déterminer le type d'utilisateur et ses permissions
  const clientData = useMemo(() => {
    if (rawClientData) {
      return rawClientData;
    }
    return null;
  }, [rawClientData]);

  const isGestionnaire = useMemo(() => {
    return clientData && clientData.type === 'gestionnaire';
  }, [clientData]);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header setActivePage={setActivePage} />
      <main className="flex-1">
        <div className="min-h-full">
          <TitrePage activePage={activePage} />
          <div className="p-6">
            {activePage === 'accueil' && (
              <div>
                <h2 className="text-4xl font-semibold mb-4 text-center">Bienvenue à Vue sur mer</h2>
                <p className="text-lg text-center text-gray-600 mb-8">
                  Découvrez notre hôtel avec une vue imprenable sur l'océan.
                </p>
                
                {/* Affichage des chambres sur la page d'accueil */}
                <div className="mt-8">
                  <h3 className="text-2xl font-semibold mb-6 text-center">Nos chambres disponibles</h3>
                  <ChambresListing />
                </div>
              </div>
            )}
            
            {activePage === 'reservation' && <ReservationModule />}
            
            {activePage === 'profile' && isAuthenticated && <ClientDashboard />}
            
            {activePage === 'admin' && (
              isGestionnaire ? (
                <HotelDashboard />
              ) : (
                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <div className="text-red-800">
                    <h2 className="text-xl font-bold mb-2">Accès refusé</h2>
                    <p>Cette page est réservée aux gestionnaires.</p>
                    {!isAuthenticated && (
                      <p className="mt-2">Veuillez vous connecter avec un compte gestionnaire.</p>
                    )}
                  </div>
                </div>
              )
            )}
            
            {activePage === 'reserver' && <ReservationChambre />}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default App;