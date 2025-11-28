import '../App.css';

const Footer = () => {
  return (
    <footer className="w-full bg-slate-800 text-white px-6 py-4 border-t border-slate-700 shadow-inner">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
        <div className="text-center md:text-left">
          <p className="font-bold text-white">Vue Sur Mer</p>
          <p className="text-gray-300">&copy; {new Date().getFullYear()} Tous droits réservés.</p>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4">
          <a href="mailto:contact@entreprise.com" className="hover:text-cyan-400">Contactez-nous</a>
        </div>
      </div>
    </footer>
  );
};




export default Footer;
