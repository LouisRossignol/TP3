import React, { useState } from 'react';
import { uploadService } from '../services/uploadService';
import { addChambre } from '../services/supabaseServices';

const FormulaireChambre = ({ isOpen, onClose, onChambreAdded }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    capacite: 1,
    prix: '',
    description: '',
    localisation: '',
    vue: ''
  });
  
  const [images, setImages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [previewImages, setPreviewImages] = useState([]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Pour localisation, accepter seulement les chiffres
    if (name === 'localisation' && value !== '' && !/^\d+$/.test(value)) {
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setImages(files);
    
    // Créer des previews
    const previews = files.map(file => URL.createObjectURL(file));
    setPreviewImages(previews);
  };

  const removeImage = (index) => {
    const newImages = images.filter((_, i) => i !== index);
    const newPreviews = previewImages.filter((_, i) => i !== index);
    
    setImages(newImages);
    setPreviewImages(newPreviews);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      let imageUrls = [];
      
      // Upload images si présentes
      if (images.length > 0) {
        imageUrls = await uploadService.uploadMultipleImages(images, formData.name);
      }

      // Préparer les données de la chambre
      const chambreData = {
        name: formData.name,
        type: formData.type,
        capacite: parseInt(formData.capacite),
        prix: parseFloat(formData.prix),
        description: formData.description,
        localisation: formData.localisation,
        vue: formData.vue,
        images: imageUrls,
        available: true
      };

      // Ajouter la chambre à la base de données
      const result = await addChambre(chambreData);
      
      // Reset du formulaire
      setFormData({
        name: '',
        type: '',
        capacite: 1,
        prix: '',
        description: '',
        localisation: '',
        vue: ''
      });
      setImages([]);
      setPreviewImages([]);
      
      // Fermer le modal et notifier
      onClose();
      if (onChambreAdded) {
        onChambreAdded(result);
      }
      
      alert('Chambre ajoutée avec succès !');
      
    } catch (error) {
      console.error('Erreur ajout chambre:', error);
      alert('Erreur lors de l\'ajout de la chambre: ' + error.message);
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
            <h2 className="text-2xl font-bold text-gray-800">Ajouter une Chambre</h2>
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
                Nom de la chambre *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: Chambre Deluxe 101"
              />
            </div>

            {/* Type et Capacité */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type *
                </label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  required
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choisir un type</option>
                  <option value="standard">Standard</option>
                  <option value="deluxe">Deluxe</option>
                  <option value="suite">Suite</option>
                  <option value="familiale">Familiale</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Capacité *
                </label>
                <input
                  type="number"
                  name="capacite"
                  value={formData.capacite}
                  onChange={handleInputChange}
                  min="1"
                  max="8"
                  required
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Prix */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prix par nuit ($) *
              </label>
              <input
                type="number"
                name="prix"
                value={formData.prix}
                onChange={handleInputChange}
                min="0"
                step="0.01"
                required
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: 89.99"
              />
            </div>

            {/* Localisation */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Étage
              </label>
              <input
                type="text"
                name="localisation"
                value={formData.localisation}
                onChange={handleInputChange}
                pattern="\d*"
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: 1"
              />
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
                rows="3"
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Description de la chambre..."
              />
            </div>

            {/* Vue */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Vue
              </label>
              <input
                type="text"
                name="vue"
                value={formData.vue}
                onChange={handleInputChange}
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: Vue mer, Vue jardin, Vue ville..."
              />
            </div>

            {/* Upload d'images */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Images
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Formats acceptés: JPG, PNG, WebP. Taille max: 5MB par image.
              </p>
              
              {/* Preview des images */}
              {previewImages.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-3">
                  {previewImages.map((preview, index) => (
                    <div key={index} className="relative">
                      <img 
                        src={preview} 
                        alt={`Preview ${index + 1}`}
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-600"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
                {isLoading ? 'Ajout en cours...' : 'Ajouter la Chambre'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default FormulaireChambre;