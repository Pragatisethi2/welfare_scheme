const SchemeCard = ({ scheme }) => {
    return (
      <div className="border p-5 rounded-lg shadow-md">
        <h2 className="text-xl font-bold">{scheme.title}</h2>
        <p className="text-gray-700">{scheme.description}</p>
        <a href={scheme.applyUrl} target="_blank" className="mt-3 block bg-blue-600 text-white text-center py-2 rounded">
          Apply Now
        </a>
      </div>
    );
  };
  
  export default SchemeCard;
  