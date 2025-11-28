import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL
const supabaseKey = process.env.REACT_APP_SUPABASE_ANON_KEY

// Vérification que les variables d'environnement sont présentes
if (!supabaseUrl || !supabaseKey) {
  throw new Error('Les variables d\'environnement REACT_APP_SUPABASE_URL et REACT_APP_SUPABASE_ANON_KEY sont requises')
}

export const supabase = createClient(supabaseUrl, supabaseKey)

export default supabase