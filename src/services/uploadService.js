import { supabase } from '../supabaseClient';

export const uploadService = {
  // Créer le bucket s'il n'existe pas
  async createBucket() {
    try {
      const { error } = await supabase.storage.createBucket('images', {
        public: true,
        fileSizeLimit: 5242880, // 5MB
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/jpg', 'image/webp']
      });
      
      if (error && error.message !== 'The resource already exists') {
        console.error('Erreur création bucket:', error);
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Erreur création bucket:', error);
      return false;
    }
  },

  // Uploader une image
  async uploadImage(file, fileName) {
    try {
      // S'assurer que le bucket existe
      await this.createBucket();
      
      const fileExt = file.name.split('.').pop();
      const uniqueFileName = `${fileName}-${Date.now()}.${fileExt}`;
      const filePath = `img/${uniqueFileName}`; // Changé de 'chambres/' à 'img/'

      const { error } = await supabase.storage
        .from('images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        console.error('Erreur upload:', error);
        throw error;
      }

      // Obtenir l'URL publique
      const { data: urlData } = supabase.storage
        .from('images')
        .getPublicUrl(filePath);

      return urlData.publicUrl;
    } catch (error) {
      console.error('Erreur upload image:', error);
      throw error;
    }
  },

  // Uploader plusieurs images
  async uploadMultipleImages(files, baseName) {
    const uploadPromises = files.map((file, index) => 
      this.uploadImage(file, `${baseName}-${index + 1}`)
    );
    
    try {
      const urls = await Promise.all(uploadPromises);
      return urls;
    } catch (error) {
      console.error('Erreur upload multiple images:', error);
      throw error;
    }
  }
};