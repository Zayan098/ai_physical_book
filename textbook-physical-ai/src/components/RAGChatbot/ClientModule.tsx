// Client module to add the RAG chatbot to all pages
import { useEffect } from 'react';
import RAGChatbot from './index';

export default function ClientModule(): null {
  useEffect(() => {
    // Create a container for the chatbot
    let chatbotContainer = document.getElementById('rag-chatbot-root');

    if (!chatbotContainer) {
      chatbotContainer = document.createElement('div');
      chatbotContainer.id = 'rag-chatbot-root';
      document.body.appendChild(chatbotContainer);
    }

    // Dynamically import React and ReactDOM to render the chatbot component
    const renderChatbot = async () => {
      const ReactDOM = await import('react-dom/client');
      const root = ReactDOM.createRoot(chatbotContainer!);
      root.render(<RAGChatbot />);
    };

    renderChatbot();

    // Cleanup function
    return () => {
      if (chatbotContainer && chatbotContainer.parentNode) {
        chatbotContainer.parentNode.removeChild(chatbotContainer);
      }
    };
  }, []);

  return null;
}