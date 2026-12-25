
import React, { useState } from 'react';
import './ChatWidget.css';

function PropertyCard({ property }) {
  const title = `${property.bedrooms ?? 'N/A'}-bedroom ${
    property.property_type || 'property'
  }`;

  const price = property.price_amount != null
    ? `${Number(property.price_amount).toLocaleString()} ${property.currency || 'ETB'}`
    : 'Price unavailable';

  return (
    <div className="property-card">
      {(property.photo_url || property.image_url) && (
        <img
          className="property-image"
          src={property.photo_url || property.image_url}
          alt={title}
        />
      )}

      <div className="property-details">
        <h4>{title}</h4>

        <p className="property-area">
          📍 {property.area || 'Area not specified'}
        </p>

        <p className="property-price">
          {price} <span>/ month</span>
        </p>

        {property.size_m2 && (
          <p className="property-size">
            {property.size_m2} m²
          </p>
        )}

        {property.description && (
          <p className="property-description">
            {property.description}
          </p>
        )}

        {property.source_url && (
          <a
            className="property-link"
            href={property.source_url}
            target="_blank"
            rel="noopener noreferrer"
          >
            View original listing ↗
          </a>
        )}
      </div>
    </div>
  );
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [theme, setTheme] = useState('light');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState('en');

  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello! Welcome to Mircha-Bete. I am your AI rental assistant. How can I help you today?'
    }
  ]);

  async function sendMessage() {
    const text = message.trim();

    if (!text || loading) return;

    setMessages(previous => [
      ...previous,
      { sender: 'user', text }
    ]);

    setMessage('');
    setLoading(true);

    try {
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const response = await fetch(
  `${API_BASE_URL}/api/v1/chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ message: text })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Chat request failed');
      }

      setMessages(previous => [
        ...previous,
        {
          sender: 'bot',
          text: data.reply || 'Here are the results.',
          listings: data.listings ?? data.properties ?? null
        }
      ]);

    } catch (error) {
      setMessages(previous => [
        ...previous,
        {
          sender: 'bot',
          text: error.message === 'Failed to fetch'
            ? 'Sorry, I could not connect right now. Please try again.'
            : `Sorry, something went wrong: ${error.message}`
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`chat-widget ${theme}`}>

      {isOpen && (
        <div className="chat-window">

          <div className="chat-header">
            <div>
              <h3>Mircha-Bete AI</h3>
              <span>Rental Assistant</span>
            </div>

            <div className="chat-header-actions">
              <button
                className="theme-button"
                onClick={() =>
                  setTheme(theme === 'light' ? 'dark' : 'light')
                }
                title="Switch theme"
              >
                {theme === 'light' ? '🌙' : '☀️'}
              </button>

              <button
                className="close-button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
              >
                ×
              </button>
            </div>
          </div>

          <div className="chat-language">
            <button
              className={language === 'en' ? 'active' : ''}
              onClick={() => setLanguage('en')}
            >
              English
            </button>

            <button
              className={language === 'am' ? 'active' : ''}
              onClick={() => setLanguage('am')}
            >
              አማርኛ
            </button>
          </div>

          <div className="chat-messages">
            {messages.map((item, index) => (
              <div key={index}>
                <div className={`chat-message ${item.sender}`}>
                  {item.text}
                </div>

                {item.sender === 'bot' &&
                  Array.isArray(item.listings) &&
                  item.listings.length > 0 && (
                    <div className="property-results">
                      <h4 className="results-heading">
                        Recommended properties ({item.listings.length})
                      </h4>

                      {item.listings.map((property, propertyIndex) => (
                        <PropertyCard
                          key={property.id || property.source_url || propertyIndex}
                          property={property}
                        />
                      ))}
                    </div>
                  )}

                {item.sender === 'bot' &&
                  Array.isArray(item.listings) &&
                  item.listings.length === 0 && (
                    <div className="no-properties">
                      No matching properties were found. Try changing your
                      budget or expanding your search area.
                    </div>
                  )}
              </div>
            ))}

            {loading && (
              <div className="chat-message bot">
                Searching... 
              </div>
            )}
          </div>

          <div className="chat-input">
            <input
              type="text"
              value={message}
              placeholder={
                language === 'en'
                  ? 'Ask about rentals...'
                  : 'ስለ ኪራይ ይጠይቁ...'
              }
              onChange={event => setMessage(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') sendMessage();
              }}
            />

            <button onClick={sendMessage} disabled={loading}>
              Send
            </button>
          </div>

        </div>
      )}

      <button
        className="chat-toggle"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close chat' : 'Open chat'}
      >
        {isOpen ? '×' : '💬'}
      </button>

    </div>
  );
}
