import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layout/DashboardLayout';
import Toast from '../Toast';
import TipsList from './TipsList';
import AddTipModal from './modals/AddTipModal';
import TipDetailsModal from './modals/TipDetailsModal';
import DraftsModal from './modals/DraftsModal';
import FilterModal from './modals/FilterModal';
import DeleteConfirmModal from './modals/DeleteConfirmModal';
import { FaSearch, FaFilter } from 'react-icons/fa';
import './Tips.css';

const TipsPage = () => {
  const [tips, setTips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeBarFilter, setActiveBarFilter] = useState('All');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState([]);
  const [modals, setModals] = useState({
    add: false,
    details: false,
    drafts: false,
    confirmDelete: false,
    filter: false
  });
  const [currentTip, setCurrentTip] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [editTipData, setEditTipData] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Available categories
  const categories = [
    'Banana', 'Mango', 'Papaya', 'Ripe', 'Unripe', 'Rotten',
    'Overripe', 'Nurture', 'Tree', 'Fertilizer', 'Insecticide',
    'Propagation', 'Soil', 'Watering', 'Pest Control', 'Pruning',
    'Pollination', 'Climate', 'Harvesting', 'Storage', 'Planting'
  ];

  useEffect(() => {
    fetchTips();
  }, []);

  const fetchTips = async () => {
    console.log('🔄 Fetching tips from server...');
    setLoading(true);
    try {
      // Add timestamp to prevent caching
      const timestamp = new Date().getTime();
      const response = await fetch(`https://harvesttogo.is-great.org/back/get/get_tips.php?_=${timestamp}`);
      const result = await response.json();
      console.log('🔄 Fetched tips:', result.tips?.length || 0, 'tips');
      if (result.status === 'success' && Array.isArray(result.tips)) {
        setTips(result.tips);
      }
    } catch (error) {
      console.error('Error fetching tips:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBarFilterClick = (filter) => {
    setActiveBarFilter(filter);
  };

  const renderBarsFilterBar = () => {
    const bars = ['All', 'Drafts', 'Published'];

    return (
      <div className="category-filter-bar">
        <div>
          {bars.map(bar => (
            <span
              key={bar}
              className={`category-tag filter-tag ${activeBarFilter === bar ? 'selected' : ''}`}
              onClick={() => handleBarFilterClick(bar)}
            >
              {bar}
            </span>
          ))}
        </div>
        {activeCategoryFilter.length > 0 && (
          <div style={{ marginTop: '8px' }}>
            {activeCategoryFilter.map(cat => (
              <span 
                key={cat}
                className="category-tag selected"
                style={{ background: '#347928', color: '#fff' }}
              >
                {cat}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  };

  const filteredTips = tips.filter(tip => {
    // Filter by search term
    const matchesSearch = tip.title.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Filter by bar (All/Drafts/Published)
    const matchesBar = activeBarFilter === 'All' ? true :
      activeBarFilter === 'Drafts' ? (tip.is_draft === '1' || tip.is_draft === 1 || tip.status === 'draft') :
      (tip.is_draft === '0' || tip.is_draft === 0 || tip.status === 'published');
    
    // Filter by categories
    const matchesCategory = activeCategoryFilter.length === 0 ? true :
      activeCategoryFilter.some(cat => {
        const tipCategories = Array.isArray(tip.categories) 
          ? tip.categories 
          : (tip.category || '').split(',').map(c => c.trim());
        return tipCategories.includes(cat);
      });

    return matchesSearch && matchesBar && matchesCategory;
  });

  // Handle edit tip
  const handleEditTip = (tip) => {
    setEditTipData(tip);
    setModals({ ...modals, details: false, add: true });
  };

  const initiateDelete = () => {
    setModals(prev => ({ ...prev, details: false, confirmDelete: true }));
  };

  // Handle delete tip
  const handleDeleteTip = async () => {
    try {
      const url = 'https://harvesttogo.is-great.org/back/delete/delete_tips.php';
      const body = new URLSearchParams();
      body.append('tip_id', currentTip.id);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const text = await response.text();
      // Try to parse JSON, but if the server returned HTML (404 or error page), log it for debugging
      let result = null;
      try {
        result = JSON.parse(text);
      } catch (e) {
        console.error('Non-JSON response from delete endpoint:', text);
        showToast('Server returned an unexpected response when deleting tip. Check console for details.', 'error');
        return;
      }

      if (result && result.status === 'success') {
        showToast('Tip successfully deleted');
        fetchTips();
        setModals(prev => ({ ...prev, details: false, confirmDelete: false }));
        setCurrentTip(null);
      } else {
        showToast(result.message || 'Failed to delete tip', 'error');
      }
    } catch (error) {
      console.error('Error deleting tip:', error);
      showToast('Error deleting tip. Please try again.', 'error');
    }
  };

  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 3300); // 3000ms display + 300ms animation
  };

  return (
    <DashboardLayout>
        <div className="toast-container">
          {toasts.map(toast => (
            <Toast
              key={toast.id}
              message={toast.message}
              type={toast.type}
              onClose={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
            />
          ))}
        </div>
        <div className="tips-card">
          <div className="search-filter-container">
            <div className="search-container">
              <input
                type="text"
                className="search-input"
                placeholder="Search tips..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button
              className="filter-button"
              onClick={() => setModals(prev => ({ ...prev, filter: true }))}
              title="Open filter options"
            >
              <FaFilter /> Filter
            </button>
          </div>

          {renderBarsFilterBar()}          <TipsList 
            tips={filteredTips} 
            loading={loading}
            onTipClick={(tip) => {
              setCurrentTip(tip);
              setModals(prev => ({ ...prev, details: true }));
            }}
            onEdit={handleEditTip}
            onDelete={initiateDelete}
          />

          <button 
            className="fab-button" 
            title="Add Tip"
            onClick={() => setModals(prev => ({ ...prev, add: true }))}
          >
            +
          </button>
        </div>

        <AddTipModal
          show={modals.add}
          onClose={() => {
            setModals(prev => ({ ...prev, add: false }));
            setEditTipData(null);
          }}
          categories={categories}
          onSuccess={(message) => {
            console.log('✅ Tip saved successfully, refreshing tips list...');
            fetchTips();
            setModals(prev => ({ ...prev, add: false }));
            setEditTipData(null);
            showToast(message);
          }}
          editTipData={editTipData}
        />        <TipDetailsModal
          show={modals.details}
          tip={currentTip}
          onClose={() => {
            setModals(prev => ({ ...prev, details: false }));
            setCurrentTip(null);
          }}
          onEdit={handleEditTip}
          onDelete={initiateDelete}
        />

        <DraftsModal
          show={modals.drafts}
          tips={tips.filter(tip => tip.is_draft === '1' || tip.is_draft === 1 || tip.status === 'draft')}
          onClose={() => setModals(prev => ({ ...prev, drafts: false }))}
          onEdit={(tip) => {
            setEditTipData(tip);
            setModals(prev => ({ ...prev, drafts: false, add: true }));
          }}
          onSave={(tip) => {
            setEditTipData(tip);
            setModals(prev => ({ ...prev, drafts: false, add: true }));
          }}
          onPublish={async (tip) => {
            try {
              const formData = new FormData();
              formData.append('tip_id', tip.id);
              
              const response = await fetch('https://harvesttogo.is-great.org/back/tips/publish_draft.php', {
                method: 'POST',
                body: formData,
                credentials: 'include'
              });

              const result = await response.json();

              if (result.status === 'success') {
                showToast('Draft published successfully');
                fetchTips();
                setModals(prev => ({ ...prev, drafts: false }));
              } else {
                showToast(result.message || 'Failed to publish draft', 'error');
              }
            } catch (error) {
              console.error('Error publishing draft:', error);
              showToast('Failed to publish draft', 'error');
            }
          }}
        />

        <FilterModal
          show={modals.filter}
          categories={categories}
          selectedCategories={activeCategoryFilter}
          onApply={(selected) => {
            setActiveCategoryFilter(selected);
            setModals(prev => ({ ...prev, filter: false }));
          }}
          onClear={() => {
            setActiveCategoryFilter([]);
            setModals(prev => ({ ...prev, filter: false }));
          }}
          onClose={() => setModals(prev => ({ ...prev, filter: false }))}
        />

        <DeleteConfirmModal
          isOpen={modals.confirmDelete && currentTip !== null}
          onClose={() => setModals(prev => ({ ...prev, confirmDelete: false }))}
          onConfirm={handleDeleteTip}
        />
    </DashboardLayout>
  );
};

export default TipsPage;
