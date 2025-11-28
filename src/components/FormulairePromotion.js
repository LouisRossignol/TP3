import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

const FormulairePromotion = ({ isOpen, onClose, onPromotionAdded }) => {
  const [formData, setFormData] = useState({
    nom: '',
    description: '',
    pourcentage: '',
    date_debut: '',
    date_fin: '',
    type: ''
  });
  
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Pour pourcentage, s'assurer que c'est entre 0 et 100
    if (name === 'pourcentage' && value !== '') {
      const numValue = parseInt(value);
      if (numValue < 0 || numValue > 100) {
        return;
      }
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Validation des dates
      const dateDebut = new Date(formData.date_debut);
      const dateFin = new Date(formData.date_fin);
      
      if (dateFin <= dateDebut) {
        alert('La date de fin doit être postérieure à la date de début');
        setIsLoading(false);
        return;
      }

      // Préparer les données de la promotion
      const promotionData = {
        nom: formData.nom,
        description: formData.description || null,
        pourcentage: formData.pourcentage ? parseInt(formData.pourcentage) : null,
        date_debut: formData.date_debut,
        date_fin: formData.date_fin,
        type: formData.type || null
      };

      // Ajouter la promotion à la base de données
      const { data, error } = await supabase
        .from('promotion')
        .insert([promotionData])
        .select();
      
      if (error) {
        console.error('Erreur Supabase:', error);
        throw error;
      }
      
      // Reset du formulaire
      setFormData({
        nom: '',
        description: '',
        pourcentage: '',
        date_debut: '',
        date_fin: '',
        type: ''
      });
      
      // Fermer le modal et notifier
      onClose();
      if (onPromotionAdded) {
        onPromotionAdded(data[0]);
      }
      
      alert('Promotion ajoutée avec succès !');
      
    } catch (error) {
      console.error('Erreur ajout promotion:', error);
      alert('Erreur lors de l\'ajout de la promotion: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Ajouter une Promotion</h2>
            <button 
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
              disabled={isLoading}
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nom */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nom de la promotion *
              </label>
              <input
                type="text"
                name="nom"
                value={formData.nom}
                onChange={handleInputChange}
                required
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: Promotion été 2025"
              />
            </div>

            {/* Type et Pourcentage */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type
                </label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choisir un type</option>
                  <option value="saison">Saisonnière</option>
                  <option value="flash">Flash</option>
                  <option value="fidelite">Fidélité</option>
                  <option value="groupe">Groupe</option>
                  <option value="derniere_minute">Dernière minute</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pourcentage de réduction (%)
                </label>
                <input
                  type="number"
                  name="pourcentage"
                  value={formData.pourcentage}
                  onChange={handleInputChange}
                  min="0"
                  max="100"
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: 20"
                />
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date de début *
                </label>
                <input
                  type="date"
                  name="date_debut"
                  value={formData.date_debut}
                  onChange={handleInputChange}
                  required
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date de fin *
                </label>
                <input
                  type="date"
                  name="date_fin"
                  value={formData.date_fin}
                  onChange={handleInputChange}
                  required
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows="4"
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Description de la promotion..."
              />
            </div>

            {/* Boutons */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? 'Ajout en cours...' : 'Ajouter la Promotion'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default FormulairePromotion;