import '../App.css'; // Pour les styles

const PageTitle = ({ title }) => {
  return (
    <div className="bg-gray-100 border-b border-gray-300 py-6 text-center">
      <h2 className="text-3xl font-semibold text-slate-700">{title}</h2>
    </div>
  );
};


export default PageTitle;
