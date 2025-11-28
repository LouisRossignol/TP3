import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { clientsService } from '../services/supabaseServices';
import { useAuth } from '../contexts/AuthContext';

// États initiaux pour le formulaire d'inscription (en dehors du composant pour éviter les re-renders)
const initialFormState = {
  email: '',
  password: '',
  prenom: '',
  nom: '',
  telephone: '',
  num_civic: '',
  nom_rue: '',
  code_postal: '',
  ville: ''
};

const AuthModal = ({ isOpen, onClose, onAuthSuccess, initialMode = 'login' }) => {
  const [isLogin, setIsLogin] = useState(initialMode === 'login');
  const [isManagerSignup, setIsManagerSignup] = useState(initialMode === 'manager-signup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signIn } = useAuth();
  
  const [formData, setFormData] = useState(initialFormState);

  const resetForm = useCallback(() => {
    setFormData(initialFormState);
    setError('');
  }, []);
  
  // Réinitialiser le mode quand la modal s'ouvre
  useEffect(() => {
    if (isOpen) {
      setIsLogin(initialMode === 'login');
      setIsManagerSignup(initialMode === 'manager-signup');
      resetForm(); // Réinitialiser le formulaire complet
    }
  }, [isOpen, initialMode, resetForm]);

  // Fonctions de formatage
  const formatPhoneNumber = (value) => {
    // Supprimer tous les caractères non numériques
    const phoneNumber = value.replace(/\D/g, '');
    
    // Limiter à 10 chiffres
    const limitedPhoneNumber = phoneNumber.substring(0, 10);
    
    // Appliquer le formatage (XXX)-XXX-XXXX
    if (limitedPhoneNumber.length >= 6) {
      return `(${limitedPhoneNumber.substring(0, 3)})-${limitedPhoneNumber.substring(3, 6)}-${limitedPhoneNumber.substring(6)}`;
    } else if (limitedPhoneNumber.length >= 3) {
      return `(${limitedPhoneNumber.substring(0, 3)})-${limitedPhoneNumber.substring(3)}`;
    } else if (limitedPhoneNumber.length > 0) {
      return `(${limitedPhoneNumber}`;
    }
    return limitedPhoneNumber;
  };

  const formatPostalCode = (value) => {
    // Supprimer tous les espaces et convertir en majuscules
    const postalCode = value.replace(/\s/g, '').toUpperCase();
    
    // Limiter à 6 caractères et appliquer le formatage A1A 1A1
    const limitedPostalCode = postalCode.substring(0, 6);
    
    if (limitedPostalCode.length > 3) {
      return `${limitedPostalCode.substring(0, 3)} ${limitedPostalCode.substring(3)}`;
    }
    return limitedPostalCode;
  };

  // Fonctions de nettoyage pour la base de données
  const cleanPhoneNumber = (value) => {
    // Supprimer tous les caractères non numériques
    return value.replace(/\D/g, '');
  };

  const cleanPostalCode = (value) => {
    // Supprimer les espaces et garder en majuscules
    return value.replace(/\s/g, '').toUpperCase();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let formattedValue = value;

    // Appliquer le formatage selon le champ
    if (name === 'telephone') {
      formattedValue = formatPhoneNumber(value);
    } else if (name === 'code_postal') {
      formattedValue = formatPostalCode(value);
    }

    setFormData({
      ...formData,
      [name]: formattedValue
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Utiliser le système d'authentification manuel
      const result = await signIn(formData.email, formData.password);
      
      if (result.success) {
        resetForm();
        
        // Fermer la modal et notifier le succès
        onClose();
        onAuthSuccess(result.user);
      } else {
        throw result.error;
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 1. Créer l'utilisateur avec Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password
      });

      if (authError) throw authError;

      // 2. Créer l'enregistrement client dans la table
      const clientData = {
        prenom: formData.prenom,
        nom: formData.nom,
        email: formData.email,
        telephone: cleanPhoneNumber(formData.telephone), // Nettoyer le format
        num_civic: formData.num_civic,
        nom_rue: formData.nom_rue,
        code_postal: cleanPostalCode(formData.code_postal), // Nettoyer le format
        ville: formData.ville,
        type: isManagerSignup ? 'gestionnaire' : 'client',
        points_fidelite: isManagerSignup ? null : 0
      };

      await clientsService.create(clientData);

      if (authData.user) {
        resetForm(); // Réinitialiser le formulaire après succès
        onAuthSuccess(authData.user);
        onClose();
      } else {
        resetForm(); // Réinitialiser même en cas de confirmation email nécessaire
        setError('Inscription réussie. Vérifiez votre email pour confirmer votre compte.');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999]">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {isLogin ? 'Connexion' : 
             isManagerSignup ? 'Inscription Gestionnaire' : 'Inscription Client'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl font-bold"
          >
            ×
          </button>
        </div>

        <form onSubmit={isLogin ? handleLogin : handleSignUp} className="space-y-4">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {/* Champs pour inscription ET connexion */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email *
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="votre@email.com"
            />
          </div>

          {!isLogin && (
            <div className={`p-3 rounded-lg text-sm ${
              isManagerSignup 
                ? 'bg-purple-100 border border-purple-300 text-purple-800'
                : 'bg-blue-100 border border-blue-300 text-blue-800'
            }`}>
              <strong>Type de compte :</strong> {isManagerSignup ? 'Gestionnaire' : 'Client'}
              {isManagerSignup && (
                <div className="mt-1 text-xs">
                  Les comptes gestionnaire ont accès aux fonctionnalités d'administration.
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mot de passe *
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              minLength={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Au moins 6 caractères"
            />
          </div>

          {/* Champs supplémentaires pour l'inscription */}
          {!isLogin && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Prénom *
                  </label>
                  <input
                    type="text"
                    name="prenom"
                    value={formData.prenom}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Jean"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom *
                  </label>
                  <input
                    type="text"
                    name="nom"
                    value={formData.nom}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Dupont"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Téléphone
                </label>
                <input
                  type="tel"
                  name="telephone"
                  value={formData.telephone}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="(418)-555-1234"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    No civique
                  </label>
                  <input
                    type="text"
                    name="num_civic"
                    value={formData.num_civic}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="123"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rue
                  </label>
                  <input
                    type="text"
                    name="nom_rue"
                    value={formData.nom_rue}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Rue de la Paix"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Code postal
                  </label>
                  <input
                    type="text"
                    name="code_postal"
                    value={formData.code_postal}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="G0R 1Z0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ville
                  </label>
                  <input
                    type="text"
                    name="ville"
                    value={formData.ville}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Québec"
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {loading ? 'Chargement...' : (isLogin ? 'Se connecter' : 'S\'inscrire')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-600">
            {isLogin ? 'Pas encore de compte ?' : 'Déjà un compte ?'}
          </p>
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setIsManagerSignup(false); // Reset manager mode when switching
              setError('');
              setFormData({
                email: '',
                password: '',
                prenom: '',
                nom: '',
                telephone: '',
                num_civic: '',
                nom_rue: '',
                code_postal: '',
                ville: ''
              });
            }}
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            {isLogin ? 'Créer un compte' : 'Se connecter'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;