import React, { useState } from 'react';
import { api } from '../services/api';

function ItemList({ items, onItemsChanged, loading }) {
  const [deleting, setDeleting] = useState(false);

  const handleClearAll = async () => {
    if (!window.confirm('⚠️ Are you sure you want to delete all items?\n\nThis action cannot be undone and will remove all your saved notes and URLs from the knowledge base.')) {
      return;
    }
    
    setDeleting(true);
    try {
      await api.deleteAllItems();
      await onItemsChanged();
    } catch (err) {
      console.error('Failed to clear items:', err);
      alert('Failed to delete items. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

const formatDate = (timestamp) => {
  if (!timestamp) return '';
  let formattedTimestamp = timestamp;
  if (typeof timestamp === 'string' && !timestamp.includes('T') && !timestamp.endsWith('Z')) {
    formattedTimestamp = timestamp.replace(' ', 'T') + 'Z';
  }

  const date = new Date(formattedTimestamp);
  const now = new Date();
  const diffMs = now - date;

  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMs < 60000) return 'Just now'; 
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    year: 'numeric' 
  });
};

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-indigo-50 to-purple-50">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <h3 className="text-lg font-bold text-gray-800">Knowledge Library</h3>
          </div>
          {items.length > 0 && (
            <button
              onClick={handleClearAll}
              disabled={deleting}
              className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-md text-xs font-medium transition-colors disabled:opacity-50 flex items-center shadow-sm"
            >
              {deleting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Deleting...
                </>
              ) : (
                <>
                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Clear All
                </>
              )}
            </button>
          )}
        </div>
        <p className="text-xs text-gray-600">
          {items.length === 0 ? 'No items yet' : `${items.length} item${items.length !== 1 ? 's' : ''} stored`}
        </p>
      </div>
      
      {/* Items List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ maxHeight: '600px' }}>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-3">
            <svg className="animate-spin h-10 w-10 text-indigo-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-sm text-gray-500">Loading your library...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
            <div className="bg-gray-100 p-4 rounded-full">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <p className="text-gray-600 font-medium mb-1">Your library is empty</p>
              <p className="text-sm text-gray-500">Start by adding notes or URLs above</p>
            </div>
          </div>
        ) : (
          items.map(item => (
            <div 
              key={item.id} 
              className="group bg-white hover:bg-gray-50 border border-gray-200 rounded-lg p-3 transition-all hover:shadow-md"
            >
              {/* Header with bade and timestamp */}
              <div className="flex items-center justify-between mb-2">
                <span className={`inline-flex items-center text-xs font-bold uppercase px-2 py-1 rounded ${
                  item.source_type === 'url' 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {item.source_type === 'url' ? (
                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                    </svg>
                  ) : (
                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  )}
                  {item.source_type}
                </span>
                <span className="text-xs text-gray-500">
                  {formatDate(item.timestamp)}
                </span>
              </div>

              {/* Content */}
              <p className="text-sm text-gray-700 leading-relaxed line-clamp-3 mb-2">
                {item.content.substring(0, 200)}
                {item.content.length > 200 && '...'}
              </p>

              {/* Source URL if available */}
              {item.source_url && (
                <a 
                  href={item.source_url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="inline-flex items-center text-xs text-indigo-600 hover:text-indigo-800 font-medium group-hover:underline"
                >
                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  <span className="truncate max-w-[180px]">{new URL(item.source_url).hostname}</span>
                </a>
              )}
            </div>
          ))
        )}
      </div>

      {/* Footer Stats */}
      {items.length > 0 && !loading && (
        <div className="p-3 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between text-xs text-gray-600">
            <div className="flex items-center space-x-4">
              <span className="flex items-center">
                <span className="w-2 h-2 bg-blue-500 rounded-full mr-1"></span>
                {items.filter(i => i.source_type === 'text').length} notes
              </span>
              <span className="flex items-center">
                <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                {items.filter(i => i.source_type === 'url').length} URLs
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ItemList;