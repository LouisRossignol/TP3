import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { clientsService } from '../services/supabaseServices';

// Créer le contexte
const AuthContext = createContext();

// Provider du contexte
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [clientData, setClientData] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);



  useEffect(() => {
    // Déconnexion forcée au démarrage
    const init = async () => {
      try {
        await supabase.auth.signOut();
      } catch (error) {
      }
      setUser(null);
      setClientData(null);
      setIsAuthenticated(false);
    };
    init();
  }, []);

  // Fonction de connexion simple
  const signIn = async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      // Récupérer les données client
      const clients = await clientsService.getAll();
      const clientInfo = clients.find(client => client.email === email);

      // Mettre à jour l'état du contexte
      setUser(data.user);
      setClientData(clientInfo || null);
      setIsAuthenticated(true);
      
      return { success: true, user: data.user };
    } catch (error) {
      console.error('Erreur connexion:', error);
      return { success: false, error };
    }
  };

  // Fonction de déconnexion simple
  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Erreur deconnexion:', error);
    }
    
    // Nettoyer l'état du contexte
    setUser(null);
    setClientData(null);
    setIsAuthenticated(false);
  };

  const value = {
    user,
    clientData,
    isAuthenticated,
    signOut,
    signIn
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook pour utiliser le contexte
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  
  return context;
};