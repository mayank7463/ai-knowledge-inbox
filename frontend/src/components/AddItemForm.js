import React, { useState } from 'react';
import { api } from '../services/api';

export default function AddItemForm({ onItemAdded }) {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState({ text: false, url: false });
  const [error, setError] = useState({ text: '', url: '' });
  const [success, setSuccess] = useState({ text: false, url: false });

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!text.trim()) {
      setError(prev => ({ ...prev, text: 'Please enter some text' }));
      return;
    }
    
    if (text.trim().length < 10) {
      setError(prev => ({ ...prev, text: 'Note must be at least 10 characters' }));
      return;
    }

    setLoading(prev => ({ ...prev, text: true }));
    setError(prev => ({ ...prev, text: '' }));
    setSuccess(prev => ({ ...prev, text: false }));
    
    try {
      await api.ingestText(text);
      setText('');
      setSuccess(prev => ({ ...prev, text: true }));
      setTimeout(() => setSuccess(prev => ({ ...prev, text: false })), 3000);
      onItemAdded();
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        text: err.response?.data?.error || 'Failed to save note. Please try again.' 
      }));
    } finally {
      setLoading(prev => ({ ...prev, text: false }));
    }
  };

  const handleUrlSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!url.trim()) {
      setError(prev => ({ ...prev, url: 'Please enter a URL' }));
      return;
    }
    
    // URL format validation
    try {
      const urlObj = new URL(url);
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        setError(prev => ({ ...prev, url: 'URL must start with http:// or https://' }));
        return;
      }
    } catch {
      setError(prev => ({ ...prev, url: 'Please enter a valid URL (e.g., https://example.com)' }));
      return;
    }

    setLoading(prev => ({ ...prev, url: true }));
    setError(prev => ({ ...prev, url: '' }));
    setSuccess(prev => ({ ...prev, url: false }));
    
    try {
      await api.ingestUrl(url);
      setUrl('');
      setSuccess(prev => ({ ...prev, url: true }));
      setTimeout(() => setSuccess(prev => ({ ...prev, url: false })), 3000);
      onItemAdded();
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        url: err.response?.data?.error || 'Failed to fetch URL content. Please check the URL and try again.' 
      }));
    } finally {
      setLoading(prev => ({ ...prev, url: false }));
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center space-x-3 mb-6">
        <div className="bg-blue-100 p-2 rounded-lg">
          <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-gray-800">Add to Knowledge Base</h3>
      </div>
      
      {/* Text Note Section */}
      <form onSubmit={handleTextSubmit} className="mb-8">
        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
          <svg className="w-4 h-4 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          Text Notes
        </label>
        <textarea 
          className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none ${
            error.text ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-gray-50'
          }`}
          rows="4"
          placeholder="Enter your notes, thoughts, or any text content you want to save..."
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error.text) setError(prev => ({ ...prev, text: '' }));
          }}
        />
        
        <div className="flex items-center justify-between mt-3">
          <div className="flex-1">
            {error.text && (
              <div className="flex items-center text-red-600 text-sm">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error.text}
              </div>
            )}
            {success.text && (
              <div className="flex items-center text-green-600 text-sm">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Note saved successfully!
              </div>
            )}
          </div>
          <button 
            type="submit" 
            disabled={loading.text || !text.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center shadow-md hover:shadow-lg"
          >
            {loading.text ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Save Note
              </>
            )}
          </button>
        </div>
      </form>

      {/* Divider */}
      <div className="relative my-8">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-4 bg-white text-gray-500 font-medium">OR</span>
        </div>
      </div>

      {/* URL Section */}
      <form onSubmit={handleUrlSubmit}>
        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
          <svg className="w-4 h-4 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
          Web URLs
        </label>
        <input 
          type="url"
          className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all ${
            error.url ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-gray-50'
          }`}
          placeholder="https://example.com/article"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            if (error.url) setError(prev => ({ ...prev, url: '' }));
          }}
        />
        
        <div className="flex items-center justify-between mt-3">
          <div className="flex-1">
            {error.url && (
              <div className="flex items-center text-red-600 text-sm">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error.url}
              </div>
            )}
            {success.url && (
              <div className="flex items-center text-green-600 text-sm">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                URL content fetched successfully!
              </div>
            )}
          </div>
          <button 
            type="submit" 
            disabled={loading.url || !url.trim()}
            className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-6 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center shadow-md hover:shadow-lg"
          >
            {loading.url ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Fetching...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add URL
              </>
            )}
          </button>
        </div>
      </form>

      {/* Info Note */}
      <div className="mt-6 p-3 bg-blue-50 border border-blue-100 rounded-lg">
        <div className="flex items-start space-x-2">
          <svg className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          <p className="text-xs text-blue-700">
            Your content is automatically processed with AI embeddings for semantic search. Ask questions below!
          </p>
        </div>
      </div>
    </div>
  );
}