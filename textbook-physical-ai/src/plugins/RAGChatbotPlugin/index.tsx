// This file adds the RAG chatbot to all pages of the Docusaurus site
import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import RAGChatbot from './components/RAGChatbot';

export default function RAGChatbotPlugin() {
  useEffect(() => {
    // Create a container for the chatbot
    let chatbotContainer = document.getElementById('rag-chatbot-root');

    if (!chatbotContainer) {
      chatbotContainer = document.createElement('div');
      chatbotContainer.id = 'rag-chatbot-root';
      document.body.appendChild(chatbotContainer);
    }

    // Render the chatbot component
    const root = createRoot(chatbotContainer);
    root.render(<RAGChatbot />);

    // Cleanup function
    return () => {
      if (chatbotContainer) {
        root.unmount();
        document.body.removeChild(chatbotContainer);
      }
    };
  }, []);

  // This component doesn't render anything itself
  return null;
}