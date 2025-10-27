const SearchBar = ({ onSearch, onFilterClick }) => {
  return (
    <div className="search-section">
      <div className="search-container">
        <i className="fas fa-search search-icon" />
        <input
          type="text"
          className="search-bar"
          placeholder="Search users..."
          onChange={(e) => onSearch(e.target.value)}
        />
      </div>
      <button
        className="filter-button"
        onClick={onFilterClick}
      >
        <i className="fas fa-filter"></i> Filter
      </button>
    </div>
  );
};

export default SearchBar;
